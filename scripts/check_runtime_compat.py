"""Enforce the Deno compatibility rules for code the Edge Functions import.

See docs/m2-work-plan.md, "Requirements for shared rules code". Checks:
1. every deno.json under supabase/ pins h3-js to exactly the version in package-lock.json;
2. shared modules (src/contracts, src/rules; .ts and .tsx) use explicit .ts extensions on relative
   imports, static or dynamic, and import no react-native, expo or Node built-in modules, with or
   without the node: prefix. Comments are ignored."""
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
MAP = ROOT / 'prototype/map'
SHARED = [MAP / 'src/contracts', MAP / 'src/rules']
# Static imports and re-exports, side-effect imports, dynamic import() and require().
IMPORT = re.compile(
    r'''(?:import|export)\s[^'"`;]*?from\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]|(?:import|require)\s*\(\s*['"]([^'"]+)['"]\s*\)''')
NODE_BUILTINS = (
    'assert async_hooks buffer child_process cluster console constants crypto dgram diagnostics_channel dns '
    'domain events fs http http2 https inspector module net os path perf_hooks process punycode querystring '
    'readline repl stream string_decoder sys timers tls trace_events tty url util v8 vm wasi worker_threads zlib'
).split()
FORBIDDEN = re.compile(
    r'^(react-native|react($|/)|expo($|-|/)|@expo/|node:|(' + '|'.join(NODE_BUILTINS) + r')($|/))')
BLOCK_COMMENT = re.compile(r'/\*.*?\*/', re.S)
LINE_COMMENT = re.compile(r'(^|\s)//.*$', re.M)


def locked_version(package):
    lock = json.loads((MAP / 'package-lock.json').read_text())
    return lock['packages'][f'node_modules/{package}']['version']


def check_deno_pins(problems):
    wanted = locked_version('h3-js')
    for config in sorted((ROOT / 'supabase').rglob('deno.json')):
        spec = json.loads(config.read_text()).get('imports', {}).get('h3-js')
        if spec is None:
            continue
        if spec != f'npm:h3-js@{wanted}':
            problems.append(f'{config.relative_to(ROOT)}: h3-js is "{spec}", expected "npm:h3-js@{wanted}" (package-lock.json)')


def check_shared_imports(problems):
    for directory in SHARED:
        files = sorted([*directory.rglob('*.ts'), *directory.rglob('*.tsx')]) if directory.exists() else []
        for file in files:
            if file.name.endswith(('.test.ts', '.test.tsx')):
                continue
            code = LINE_COMMENT.sub('', BLOCK_COMMENT.sub('', file.read_text()))
            for match in IMPORT.finditer(code):
                target = match.group(1) or match.group(2) or match.group(3)
                where = f'{file.relative_to(ROOT)}: import "{target}"'
                if target.startswith('.') and not target.endswith('.ts'):
                    problems.append(f'{where} needs an explicit .ts extension (Deno cannot resolve it)')
                elif not target.startswith('.') and FORBIDDEN.match(target):
                    problems.append(f'{where} is not available to Edge Functions')


def main():
    problems = []
    check_deno_pins(problems)
    check_shared_imports(problems)
    if problems:
        sys.exit('Runtime compatibility problems:\n  ' + '\n  '.join(problems))
    print('Runtime compatibility OK (h3-js pins and shared imports).')


if __name__ == '__main__':
    main()
