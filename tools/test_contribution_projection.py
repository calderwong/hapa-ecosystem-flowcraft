"""No network, owner database or personal inputs. Run with python3 -B tools/test_contribution_projection.py."""
from pathlib import Path
import tempfile
import unittest
import contribution_projection as cp


class Projection(unittest.TestCase):
    def test_renamed_project_keeps_its_position(self):
        old=[dict(id='old',repoId=24),dict(id='two',repoId=7)]
        new=[dict(id='new',repoId=31),dict(id='two',repoId=7),dict(id='renamed',repoId=24)]
        rows=cp.stable_rows(new,old,'id')
        self.assertEqual([r['id'] for r in rows],['renamed','two','new'])
        self.assertEqual(cp.stable_rows(list(reversed(rows)),rows,'id'),rows)

    def test_story_and_repo_positions_are_independent(self):
        story=dict(app='Scene notes',repoId=None)
        tool=dict(app='A tool',repoId=11)
        prior=[story,tool]
        self.assertEqual(cp.stable_rows([tool,story],prior,'app'),prior)
        with self.assertRaisesRegex(ValueError,'removal'):
            cp.stable_rows([tool],prior,'app')

    def test_no_double_count_or_identity_reuse(self):
        old=[dict(id='first',repoId=77)]
        for changed in [[dict(id='first',repoId=4)],
                        old+[dict(id='again',repoId='77')]]:
            with self.assertRaises(ValueError):
                cp.stable_rows(changed,old,'id')

    def test_cross_project_intersections(self):
        groups={'one':dict(person=['a','b'],reply=['c'],context=['d']),
                'two':dict(person=['b','c'],reply=['a','e'],context=['f','d'])}
        self.assertEqual(cp.cohort_mentions(groups,groups),[{'a','b','c'},{'e'},{'d','f'}])

    def test_word_coverage_and_independent_sources(self):
        rows={k:dict(when=year,thread='same',platform=p,sent=2,returned=7)
              for k,year,p in [('a','2024-03','A'),('b','undated','A'),('c','2025-07','B')]}
        totals=cp.joined_totals(set(rows),rows,{}, {},lambda x:x)
        self.assertEqual(totals['totals'],dict(exchanges=3,sentWords=6,replyWords=21,threads=2))
        self.assertEqual(totals['years']['undated']['sentWords'],2)
        self.assertEqual(totals['patterns']['n'],3)

    def test_frequency_first_and_stable_ties(self):
        rows={k:dict(when='2026-01',thread='a',platform='A',sent=1,returned=1) for k in 'xy'}
        patterns={k:dict(label=k.upper()) for k in 'abc'}
        samples={'x':{'a','b','c'},'y':{'c'}}
        previous=[['B',900],['A',12],['Expired',600]]
        summary=cp.joined_totals(set(rows),rows,samples,patterns,lambda x:x,previous)
        self.assertEqual(summary['patterns']['top'],[['C',2],['B',1],['A',1]])
        self.assertEqual(summary['patterns']['examples'],4)

    def test_private_reference_is_rejected_before_writing(self):
        for value in ['file://test','Sentinel_'+'fiction','http://localhost/fixture']:
            with self.assertRaisesRegex(ValueError,'private locator'):
                cp.encoded(dict(value=value))

    def test_replay_leaves_identical_output_untouched(self):
        with tempfile.TemporaryDirectory() as folder:
            file=Path(folder)/'test.json'
            data=cp.encoded(dict(count=1))
            cp.write(file,data)
            before=file.stat()
            cp.write(file,data)
            self.assertEqual(file.stat().st_ino,before.st_ino)
            self.assertEqual(file.stat().st_mtime_ns,before.st_mtime_ns)
            self.assertEqual(file.stat().st_mode & 0o077,0)


if __name__=='__main__':
    unittest.main()
