import unittest
from beta_paths import distribute


class BetaPaths(unittest.TestCase):
    def test_skips_changes_that_cannot_alter_the_app(self):
        for paths in (['docs/x.md'], ['README.md', 'design/a.png'], ['supabase/migrations/1.sql'],
                      ['.github/workflows/checks.yml'], ['scripts/a.py'],
                      ['prototype/map/ui/entry.spec.ts'], ['prototype/map/m8/Frontier.tsx'], ['prototype/map/README.md'], ['prototype/map/src/a.test.ts'],
                      ['prototype/map/acceptance/a.test.ts'], ['prototype/map/benchmarks/gpsField.ts'], ['docs/y.md', 'prototype/map/src/b.test.ts']):
            self.assertFalse(distribute(paths), paths)

    def test_distributes_anything_that_can_change_the_bundle_or_runtime(self):
        for paths in (['prototype/map/src/MapHome.tsx'], ['prototype/map/package-lock.json'],
                      ['prototype/map/app.json'], ['prototype/map/assets/a.png'],
                      ['docs/x.md', 'prototype/map/eas.json'], ['prototype/map/.eas/workflows/beta-distribution.yml']):
            self.assertTrue(distribute(paths), paths)


if __name__ == '__main__':
    unittest.main()
