"""Offline agent entry points agree with the installed activity edition."""
from pathlib import Path
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch
import json
import os
import unittest

import origins
import skill_activity as view


class Reader(TestCase):
    @classmethod
    def setUpClass(cls):
        directory=origins.ROOT/'Hapa-Constellations'
        cls.packet,_=origins.packet_at(directory/origins.FILE)
        cls.sky=json.loads((directory/'ecosystem.json').read_bytes())
        cls.s=dict(root=origins.ROOT,data=cls.sky,meta=dict(contracts=[],charts=[]))
        keys=[r['projectKey'] for r in cls.packet['records'][origins.PORT]['projects']]
        source=Path(os.environ.get('SKILL_ACTIVITY_FIXTURE',directory/view.NAME))
        if not source.exists() and 'SKILL_ACTIVITY_FIXTURE' not in os.environ:
            raise unittest.SkipTest('No activity edition installed')
        cls.a=view.load(source,keys,origins.RULES.parent)
        cls.keys=keys

    def run_edition(self,**extra):
        opts=dict(pointer='',offset=0,limit=None,document=None,star=None,topic=None,query=None,full=False)
        opts.update(extra)
        with patch.object(origins,'packet_at',return_value=(self.packet,None)), \
             patch.object(origins,'current_activity',return_value=self.a):
            return origins.result(SimpleNamespace(**opts),self.s,dict(chapters=[]))

    def test_live_counts_and_archived_source(self):
        overview=self.run_edition()
        m=self.a['measurements']
        self.assertEqual(overview['contribution']['personal']['inputs'],m['textInputs'])
        self.assertEqual(overview['contribution']['personal']['withoutReply'],m['textInputs']-m['textPairs'])
        self.assertEqual(overview['archivedContribution']['asOf'],self.packet['records']['contributions.json']['asOf'])
        self.assertEqual(self.run_edition(full=True)['activity'],self.a)
        r=self.run_edition(document=view.NAME,pointer='/actions/research')
        self.assertEqual(r['record'],self.a['actions']['research'])
        self.assertEqual(r['source']['edition'],self.a['edition'])
        self.assertEqual(self.run_edition(document='contributions.json')['record'],self.packet['records']['contributions.json'])

    def test_browse_and_reopen_activity(self):
        hits=self.run_edition(query='Skill-Activity.json Research',limit=500)
        self.assertTrue(any(r['route']=='#origins/tree?activity=research' for r in hits['records']))
        page=list(origins.activity_search(self.a))
        self.assertEqual(len(page),len(self.a['skills'])+len(self.a['actions']))
        for doc,ptr,title,route,x in page:
            self.assertEqual(origins.select({'records':{doc:self.a}},doc,ptr),x)

    def test_project_key_drives_joins(self):
        by_star=self.sky['origins']['byStar']
        projects=set()
        for star in self.sky['nodes']:
            if star.get('staged') or star.get('layer')!='capability':
                continue
            sid=star['id']
            if not any(r['document']==origins.APPS for r in by_star.get(sid,())):
                continue
            entry=self.run_edition(star=sid)['activity']
            self.assertEqual(entry['edition'],self.a['edition'])
            k=entry['pointer'].split('/')[-1]
            self.assertNotIn(k,projects)
            projects.add(k)
            expected=self.a['projects'][k]
            self.assertEqual(entry['requests'],expected['inputs'])
            self.assertEqual({v['id']:v['turns'] for v in entry['leading']},expected['links'])
        self.assertTrue(projects)

    def test_mismatched_browser_or_dropped_sidecar(self):
        page='const activityEdition='+json.dumps(self.a,ensure_ascii=False,separators=(',',':'))+';'
        with patch.object(origins,'current_activity',return_value=self.a):
            self.assertEqual(origins.checked_activity(page,None,None),self.a)
            with self.assertRaises(ValueError):
                origins.checked_activity('const activityEdition=null;',None,None)
        with patch.object(origins,'current_activity',return_value=None):
            with self.assertRaises(ValueError):
                origins.checked_activity(page,None,None)

    def test_invalid_month_stops_a_chart(self):
        from copy import deepcopy
        modified=deepcopy(self.a)
        first=next(row for row in modified['actions'].values() if row['months'])
        key=next(iter(first['months']))
        first['months']['1901-01']=first['months'].pop(key)
        with self.assertRaises(ValueError):
            view.validate(modified,self.keys,origins.RULES.parent)


if __name__=='__main__':
    unittest.main()
