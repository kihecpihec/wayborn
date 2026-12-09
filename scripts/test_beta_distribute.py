import unittest
from beta_distribute import PLATFORMS, beta_env, has_usable_build


class BetaDistribute(unittest.TestCase):
    def test_reuses_a_build_that_exists_or_is_underway(self):
        for status in ('FINISHED', 'IN_PROGRESS', 'IN_QUEUE', 'NEW'):
            self.assertTrue(has_usable_build([{'status': status}]), status)

    def test_builds_when_none_is_usable(self):
        self.assertFalse(has_usable_build([]))
        self.assertFalse(has_usable_build([{'status': 'ERRORED'}, {'status': 'CANCELED'}]))

    def test_only_ios_is_distributed_automatically(self):
        self.assertEqual(list(PLATFORMS), ['ios'])

    def test_updates_use_the_beta_profile_environment(self):
        env = beta_env()
        self.assertEqual(env['APP_VARIANT'], 'beta')
        self.assertTrue(env['EXPO_PUBLIC_SUPABASE_URL'].startswith('https://'))


if __name__ == '__main__':
    unittest.main()
