"""Ship the current commit to Wayborn Beta testers, spending native builds only when needed.

For each distributed platform (iOS only): compute the native fingerprint, look for a beta build with that fingerprint
(finished or still being built), then either publish an over-the-air update to the `beta` channel
(a compatible build exists) or start one native build (iOS also submits to TestFlight).
EXPO_TOKEN must be in the environment. The beta environment values come from the `beta-base`
profile in prototype/map/eas.json, the single source of truth shared with the builds, so build
fingerprints and published updates always agree. Nothing secret is read or printed here.

Usage: beta_distribute.py [--dry-run]"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

MAP = Path(__file__).resolve().parents[1] / 'prototype/map'
# iOS only for now: Android beta builds are intentionally not distributed automatically. Add
# 'android': 'beta-android' here to turn them back on (the profile still exists in eas.json).
PLATFORMS = {'ios': 'beta'}
USABLE = {'NEW', 'IN_QUEUE', 'IN_PROGRESS', 'FINISHED'}  # a build exists or will exist: no new build
FINGERPRINT = re.compile(r'Fingerprint generated: ([0-9a-f]{40})')


def beta_env():
    return json.loads((MAP / 'eas.json').read_text())['build']['beta-base']['env']


def has_usable_build(builds):
    return any(build.get('status') in USABLE for build in builds)


def eas(*args, env, capture=False):
    command = ['npx', '--yes', 'eas-cli@latest', *args, '--non-interactive']
    result = subprocess.run(command, cwd=MAP, env=env, text=True, capture_output=capture)
    if result.returncode:
        sys.stderr.write((result.stdout or '') + (result.stderr or ''))
        raise SystemExit(f'eas {args[0]} failed')
    return result.stdout if capture else ''


def main(dry_run):
    env = {**os.environ, **beta_env(), 'CI': '1'}
    for platform, profile in PLATFORMS.items():
        out = eas('fingerprint:generate', '--platform', platform, '--environment', 'preview', env=env, capture=True)
        match = FINGERPRINT.search(out)
        if not match:
            raise SystemExit(f'{platform}: could not read the fingerprint')
        fingerprint = match.group(1)
        listing = eas('build:list', '--platform', platform, '--build-profile', profile,
                      '--fingerprint-hash', fingerprint, '--limit', '20', '--json', env=env, capture=True)
        builds = json.loads(listing or '[]')
        if has_usable_build(builds):
            action = 'update'
        else:
            action = 'build'
        print(f'{platform}: fingerprint {fingerprint[:12]}, {len(builds)} matching build(s) -> {action}')
        if dry_run:
            continue
        if action == 'update':
            eas('update', '--channel', 'beta', '--platform', platform, '--environment', 'preview',
                '--message', f'beta {os.environ.get("GITHUB_SHA", "local")[:12]}', env=env)
        else:
            extra = ['--auto-submit-with-profile', 'beta'] if platform == 'ios' else []
            eas('build', '--platform', platform, '--profile', profile, '--no-wait', *extra, env=env)


if __name__ == '__main__':
    main('--dry-run' in sys.argv)
