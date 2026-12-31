"""Offline tests. No SSH, Git pushes, database or real systemd calls."""
import runpy
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, call, patch

sys.modules.setdefault('fcntl', Mock()) if sys.platform == 'win32' else None
api = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'scripts/deploy-vps.py'))
env = api['activate'].__globals__


class Deployment(unittest.TestCase):
    def test_invalid_revision(self):
        with self.assertRaises(RuntimeError):
            api['deploy']('main')

    def test_previous_override_restored(self):
        for previous in [None, b'[Service]\nWorkingDirectory=/last\n']:
            with TemporaryDirectory() as tmp:
                cfg = Path(tmp) / 'release.conf'
                if previous:
                    cfg.write_bytes(previous)
                run = Mock()
                health = Mock(side_effect=[RuntimeError('bad API'), None])
                with patch.dict(env, override=cfg, run=run, health=health, working_dir=lambda: 'new'):
                    with self.assertRaisesRegex(RuntimeError, 'bad API'):
                        api['activate']('new')
                self.assertEqual(cfg.read_bytes() if cfg.exists() else None, previous)
                self.assertEqual(run.call_args_list.count(call('systemctl','restart','sim-spk-next')),2)
                self.assertEqual(health.call_count,2)

    def test_switch(self):
        with TemporaryDirectory() as tmp:
            cfg = Path(tmp) / 'release.conf'
            health = Mock()
            with patch.dict(env, override=cfg, run=Mock(), health=health, working_dir=lambda: 'new'):
                api['activate']('new')
            self.assertEqual(cfg.read_bytes(),b'[Service]\nWorkingDirectory=new\n')
            health.assert_called_once_with(3301)


if __name__ == '__main__':
    unittest.main()
