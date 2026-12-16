"""Public agent page has no independently maintained counts."""
import json
from pathlib import Path
import re
import shutil
import tempfile
import unittest

import public_state as p

class PublicState(unittest.TestCase):
    def test_atomic_candidate_projection(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            for name in ('agent-data.html','ecosystem.json','Skill-Activity.json','Resume-Metrics.json'):
                shutil.copyfile(p.BASE / name, root / name)
            old = (root/'agent-data.html').read_bytes()
            self.assertEqual(old,p.render_agent_page(root))
            base = p.current(root)

            def update(file, change):
                item = json.loads((root/file).read_bytes())
                change(item)
                return json.dumps(item).encode()

            metrics = update('Resume-Metrics.json', lambda m: (
                m.update(asOf='2030-01-02'), m['youtube'].update(watched=29111)))
            daily = p.render_agent_page(root, {'Resume-Metrics.json':metrics})
            one = self.snapshot(daily)
            self.assertEqual(one['activity'], base['activity'])
            self.assertEqual(one['map'], base['map'])
            self.assertNotEqual(one['sources']['Resume-Metrics.json'],base['sources']['Resume-Metrics.json'])
            self.assertIn(b'29,111',daily)
            self.assertIn(b'2030-01-02',daily)

            activity = update('Skill-Activity.json', lambda a: (
                a.update(through='2030-01-01', snapshot='2030-01-01', edition='abc'),
                a['measurements'].update(textInputs=12701)))
            maps = update('ecosystem.json', lambda m: (
                m.update(asOf='2030-01-03'),m['inventory'].pop()))
            patched = p.render_agent_page(root, {'Resume-Metrics.json':metrics,
                'Skill-Activity.json':activity,'ecosystem.json':maps})
            two = self.snapshot(patched)
            self.assertEqual(two['daily'],one['daily'])
            self.assertEqual(two['map']['inventory'],base['map']['inventory']-1)
            self.assertIn(b'12,701',patched)
            self.assertIn(b'2030-01-01',patched)
            self.assertIn(b'2030-01-03',patched)

            (root/'Skill-Activity.json').unlink()
            with self.assertRaises(FileNotFoundError):
                p.render_agent_page(root)
            self.assertEqual((root/'agent-data.html').read_bytes(),old)

    @staticmethod
    def snapshot(body):
        return json.loads(re.search(br'<script type="application/json" id="hapa-public-state">([^<]+)</script>',body)[1])

if __name__ == '__main__':
    unittest.main()

