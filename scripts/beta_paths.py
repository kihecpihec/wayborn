"""Decide whether a push can change the beta app, so docs/design/backend/CI-only pushes skip distribution.

Usage: beta_paths.py <base-sha> <head-sha>   (prints distribute=true|false)
Allow-list: only files that can alter the shipped bundle or native runtime count.
Tests, markdown and Playwright/acceptance suites and benchmarks inside prototype/map do not."""
import re
import subprocess
import sys

SHIPPED = re.compile(r'^prototype/map/')
IGNORED = re.compile(
    r'^prototype/map/(acceptance/|benchmarks/|ui/|m8/|e2e/|tests?/|\.eas/workflows/.*\.md$)'
    r'|\.test\.tsx?$|\.md$|^prototype/map/playwright\.config\.')


def affects_beta(path):
    return bool(SHIPPED.match(path)) and not IGNORED.search(path)


def distribute(paths):
    return any(affects_beta(p) for p in paths)


def main(base, head):
    zero = set(base) == {'0'}
    cmd = ['git', 'diff', '--name-only', head + '~1' if zero else base, head]
    out = subprocess.run(cmd, capture_output=True, text=True)
    # Unknown history (force push, shallow clone): distribute rather than silently skip.
    paths = out.stdout.split() if out.returncode == 0 else ['prototype/map/unknown']
    print('distribute=' + ('true' if distribute(paths) else 'false'))


if __name__ == '__main__':
    main(*sys.argv[1:3])
