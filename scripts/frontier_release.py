"""Write the SQL that loads the reviewed SI boundary release (data/si) as a real, sealed Frontier release.

Never connects to a database. The output directory gets ordered files: the release row and municipality names, polygon
chunks small enough for the Management API, the country mask, and the seal. Apply them in order with
`supabase db query --linked -f <file>` (or `--local`). Every file is idempotent until the seal: rerunning skips rows that
exist, and the seal refuses a release whose polygons or mask are incomplete.

    python3 scripts/frontier_release.py /tmp/frontier-release
"""
import gzip
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / 'data/si/municipalities.json.gz'
DIGEST = 'eec1c8af138b448727c02f0321da101eba12405ffab0470655b01f6ed92604a8'
SOURCE = 'https://download.geofabrik.de/europe/slovenia.html (OSM replication 2026-12-17T21:20:51Z)'
CHUNK = 1_200_000


def literal(text):
    return "'" + text.replace("'", "''") + "'"


def geometry(polygons):
    return f"extensions.st_multi(extensions.st_setsrid(extensions.st_geomfromgeojson({literal(json.dumps({'type': 'MultiPolygon', 'coordinates': polygons}, separators=(',', ':')))}), 4326))"


def main(out):
    raw = gzip.decompress(ARCHIVE.read_bytes())
    if hashlib.sha256(raw).hexdigest() != DIGEST:
        raise SystemExit('Unexpected archive. Review and version the next release separately.')
    data = json.loads(raw)
    version, country = data['version'], data['country']
    out.mkdir(parents=True, exist_ok=True)
    files = []

    def write(name, body):
        path = out / name
        path.write_text(body, encoding='utf-8')
        files.append(path)

    names = ','.join(f"({literal(version)},{literal(m['code'])},{literal(m['label'])})" for m in data['municipalities'])
    write('00_release.sql', f"""insert into public.boundary_releases (version, country, digest, source, licence, attribution, algorithm, fixture)
values ({literal(version)}, {literal(country)}, {literal(DIGEST)}, {literal(SOURCE)}, 'ODbL-1.0', {literal(data['attribution'])},
        'h3-r11-centre-inclusive-lower-code-v1', false)
on conflict (version) do nothing;
insert into public.municipalities (version, code, label) values {names} on conflict do nothing;
""")
    chunk, size, index = [], 0, 1
    for m in data['municipalities']:
        row = f"({literal(version)},{literal(m['code'])},{geometry(m['polygons'])})"
        if chunk and size + len(row) > CHUNK:
            write(f'{index:02d}_shapes.sql', 'insert into public.boundary_shapes (version, code, geom) values\n'
                  + ',\n'.join(chunk) + '\non conflict do nothing;\n')
            chunk, size, index = [], 0, index + 1
        chunk.append(row)
        size += len(row)
    write(f'{index:02d}_shapes.sql', 'insert into public.boundary_shapes (version, code, geom) values\n'
          + ',\n'.join(chunk) + '\non conflict do nothing;\n')
    write('80_mask.sql', f"insert into public.boundary_masks (version, geom) values ({literal(version)}, {geometry(data['mask'])})"
          ' on conflict do nothing;\n')
    count = len(data['municipalities'])
    write('90_seal.sql', f"""do $$ begin
  if (select count(*) from public.boundary_shapes where version = {literal(version)}) <> {count}
     or (select count(*) from public.municipalities where version = {literal(version)}) <> {count}
     or not exists (select 1 from public.boundary_masks where version = {literal(version)})
     or exists (select 1 from public.boundary_shapes where version = {literal(version)} and not extensions.st_isvalid(geom)) then
    raise exception 'boundary release incomplete or invalid';
  end if;
end $$;
update public.boundary_releases set sealed_at = now() where version = {literal(version)} and sealed_at is null;
""")
    for path in files:
        print(path)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
