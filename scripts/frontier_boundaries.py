"""Reproduce the SI candidate or emit test-only SQL. Never connects to a database."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path

import shapely
from shapely.geometry import shape, mapping, box, Point

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / 'data/si/municipalities.json.gz'
PHONE = ROOT / 'prototype/map/src/scoreboard/areas.json'
SOURCE = 'https://download.geofabrik.de/europe/slovenia-latest.osm.pbf'
VERSION = 'osm-si-20261217'
CREDIT = '© OpenStreetMap contributors · https://www.openstreetmap.org/copyright'


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode()


def build(pbf, countries):
    import osmium
    if hashlib.sha256(pbf.read_bytes()).hexdigest() != '05fe66be2f8cb51eaa7f58e7cff4384521711ce2ad6e5a735d9c435b4f68d487':
        raise ValueError('Unexpected PBF. Review and version the next release separately.')
    if hashlib.sha256(countries.read_bytes()).hexdigest() != '239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255':
        raise ValueError('Unrecognized Natural Earth release')
    factory = osmium.geom.WKBFactory()
    areas = (osmium.FileProcessor(str(pbf)).with_locations().with_areas()
             .with_filter(osmium.filter.EntityFilter(osmium.osm.AREA))
             .with_filter(osmium.filter.TagFilter(('boundary', 'administrative'))))
    mask = None
    entries = {}
    for area in areas:
        tags = dict(area.tags)
        iso = tags.get('ISO3166-2', '')
        if tags.get('ISO3166-1') == 'SI' and tags.get('admin_level') == '2':
            mask = shapely.from_wkb(factory.create_multipolygon(area))
        if tags.get('admin_level') == '8' and iso.startswith('SI-'):
            code = iso[3:]
            if not (code.isdigit() and len(code) == 3 and code not in entries):
                raise ValueError(iso)
            if tags.get('ref', code).zfill(3) != code:
                raise ValueError('Code mismatch')
            entries[code] = (tags['name'], shapely.from_wkb(factory.create_multipolygon(area)))
    geoms = [g for _, g in entries.values()]
    if len(entries) != 212 or not all(g.is_valid for g in geoms) or not mask or not mask.is_valid:
        raise ValueError('Incomplete or invalid municipal coverage')
    if not mask.equals(shapely.union_all(geoms)) or abs(sum(g.area for g in geoms)-mask.area) > 1e-10:
        raise ValueError('Gap, overlap or spill outside Slovenia')
    raw = {'version': VERSION, 'country': 'SI', 'attribution': CREDIT, 'license': 'ODbL-1.0',
           'mask': mapping(mask)['coordinates'], 'municipalities': []}
    phone = []

    def compact(country, code, name, geometry, tolerance):
        for poly in shapely.get_parts(geometry.simplify(tolerance)):
            if poly.geom_type != 'Polygon' or poly.is_empty:
                continue
            rings = [[[round(x, 6), round(y, 6)] for x, y in ring.coords] for ring in [poly.exterior, *poly.interiors]]
            phone.append([country, code, name, list(poly.bounds), rings])

    for code, (name, geometry) in sorted(entries.items()):
        raw['municipalities'].append(dict(code=code, label=name, polygons=mapping(geometry)['coordinates']))
        compact('SI', code, name, geometry, 0.00015)
    for feature in json.loads(countries.read_text())['features']:
        country = feature['properties']['ISO_A2']
        if country in ('IT','AT','HR','HU'):
            compact(country, None, None, shape(feature['geometry']).intersection(box(11,43,19,49)), 0.001)
    ARCHIVE.write_bytes(gzip.compress(encode(raw), mtime=0))
    PHONE.write_bytes(encode(phone)+b'\n')


def rehearsal(cells):
    import h3
    raw = gzip.decompress(ARCHIVE.read_bytes())
    data = json.loads(raw)
    digest = hashlib.sha256(raw).hexdigest()
    regions = data['municipalities']
    mask = shape(dict(type='MultiPolygon',coordinates=data['mask']))
    shapes = [(m['code'], shape(dict(type='MultiPolygon',coordinates=m['polygons']))) for m in regions]
    shapely.prepare(mask)
    for _, geom in shapes:
        shapely.prepare(geom)
    print("""begin;
do $$ begin
  if not exists (select 1 from competition_settings where key='test_controls' and value='on')
    then raise exception 'test controls required'; end if;
end $$;""")
    print(f"""insert into boundary_releases(version,country,digest,source,licence,attribution,algorithm,fixture)
        values ('{VERSION}','SI','{digest}','{SOURCE}','ODbL-1.0','{CREDIT}','h3-r11-centre-inclusive-lower-code-v1',true)
        on conflict(version) do nothing;
        do $$ begin if not exists(select 1 from boundary_releases where version='{VERSION}' and fixture and digest='{digest}')
        then raise exception 'wrong release'; end if; end $$;""")
    for item in regions:
        name = item['label'].replace("'", "''")
        print(f"""insert into municipalities select '{VERSION}','{item['code']}','{name}'
          where not exists(select 1 from municipalities where version='{VERSION}' and code='{item['code']}');""")
    print(f"update boundary_releases set sealed_at=now() where version='{VERSION}' and sealed_at is null;")
    for cell in sorted(set(cells)):
        if not h3.is_valid_cell(cell) or h3.get_resolution(cell)!=11 or cell!=h3.int_to_str(h3.str_to_int(cell)):
            raise ValueError('Expected canonical resolution-11 cell')
        point = Point(*reversed(h3.cell_to_latlng(cell)))
        hits = [code for code, geom in shapes if geom.covers(point)]
        if bool(hits) != mask.covers(point):
            raise ValueError('Missing coverage')
        code = "'"+min(hits)+"'" if hits else 'null'
        print(f"insert into cell_regions values ('{VERSION}','{cell}',{code},{not hits}) on conflict do nothing;")
    print('commit;')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build', type=Path, nargs=2, metavar=('PBF','COUNTRIES'))
    parser.add_argument('--cells', type=Path, help='One H3 string per line. Emit local rehearsal SQL to stdout.')
    options = parser.parse_args()
    if options.build:
        build(*options.build)
    if options.cells:
        rehearsal(options.cells.read_text().splitlines())
