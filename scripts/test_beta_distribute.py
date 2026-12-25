import json
import subprocess
import tempfile
import unittest
from unittest import mock

import beta_distribute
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


class NewerStays(unittest.TestCase):
    """Runs of merges close together finish in any order; the newest commit must stay with testers."""
    RUNTIME = 'a' * 40

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.git = lambda *args: subprocess.run(
            ['git', '-c', 'user.name=t', '-c', 'user.email=t@example.com', *args],
            cwd=folder.name, check=True, text=True, capture_output=True).stdout.strip()
        self.git('init', '-q')
        self.first, self.second = self.commit('first'), self.commit('second')
        patch = mock.patch.object(beta_distribute, 'MAP', folder.name)
        patch.start()
        self.addCleanup(patch.stop)

    def commit(self, name):
        self.git('commit', '-q', '--allow-empty', '-m', name)
        return self.git('rev-parse', 'HEAD')

    def run_for(self, commit, updates=(), builds=None):
        """The eas commands that change something when `commit` is shipped."""
        builds = [{'status': 'FINISHED', 'gitCommitHash': self.first}] if builds is None else builds
        page = [{'message': f'"beta {sha[:12]}" (2 minutes ago by Wayborn CI (robot))', 'runtimeVersion': runtime}
                for sha, runtime in updates]
        answers = {'fingerprint:generate': f'Fingerprint generated: {self.RUNTIME}',
                   'build:list': json.dumps(builds), 'update:list': json.dumps({'currentPage': page})}
        calls = []

        def eas(name, *args, env, capture=False):
            if name in answers:
                return answers[name]
            calls.append((name, *args))
            return ''
        with (mock.patch.object(beta_distribute, 'eas', eas), mock.patch.object(beta_distribute, 'beta_env', dict),
              mock.patch.dict('os.environ', {'GITHUB_SHA': commit}), mock.patch('builtins.print')):
            beta_distribute.main(False)
        return [call[0] for call in calls]

    def test_an_older_commit_never_replaces_a_newer_update(self):
        self.assertEqual(self.run_for(self.first, [(self.second, self.RUNTIME)]), [])

    def test_an_older_commit_never_replaces_the_code_of_a_newer_build(self):
        for status in ('FINISHED', 'IN_PROGRESS'):
            self.assertEqual(self.run_for(self.first, builds=[{'status': status, 'gitCommitHash': self.second}]), [], status)

    def test_a_newer_commit_and_the_same_one_again_are_published(self):
        self.assertEqual(self.run_for(self.second, [(self.first, self.RUNTIME)]), ['update'])
        self.assertEqual(self.run_for(self.second, [(self.second, self.RUNTIME)]), ['update'])

    def test_a_merge_that_shipped_nothing_does_not_hold_back_the_one_before(self):
        self.commit('only documents')
        self.assertEqual(self.run_for(self.second, [(self.first, self.RUNTIME)]), ['update'])

    def test_only_what_the_same_testers_can_get_counts(self):
        self.assertEqual(self.run_for(self.first, [(self.second, 'b' * 40)]), ['update'])
        failed = [{'status': 'ERRORED', 'gitCommitHash': self.second}, {'status': 'FINISHED', 'gitCommitHash': self.first}]
        self.assertEqual(self.run_for(self.first, builds=failed), ['update'])

    def test_a_revert_is_a_newer_commit(self):
        self.assertEqual(self.run_for(self.commit('revert second'), [(self.second, self.RUNTIME)]), ['update'])

    def test_an_unknown_commit_does_not_block(self):
        self.assertEqual(self.run_for(self.first, [('c' * 40, self.RUNTIME)]), ['update'])

    def test_a_new_native_version_still_gets_its_build(self):
        self.assertEqual(self.run_for(self.second, [(self.first, 'b' * 40)], builds=[]), ['build'])


if __name__ == '__main__':
    unittest.main()
