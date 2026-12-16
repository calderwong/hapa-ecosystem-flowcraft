"""Test the compact, offline reading contract across exact node and role IDs."""
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parent))
import journeys
import origins

sky=json.loads((origins.ROOT/'Hapa-Constellations/ecosystem.json').read_text(encoding='utf-8'))
book=journeys.primer()
mapped=sky['nodes']+sky['annotations']
ids=[n['id'] for n in mapped]


def packets():
    packet,_=origins.packet_at(origins.ROOT/'Hapa-Constellations'/origins.FILE)
    current=origins.current_activity(dict(root=origins.ROOT),packet)
    def brief(chosen):
        return origins.reading_brief(sky,book,chosen,current,packet)
    for sid in ids:
        yield brief([sid])
    for _,*steps in sky['readingPaths']:
        selected=[s[0] for s in steps if s[0] in ids]
        if len(selected)<=7 and all(s in ids for s in selected) and len(set(selected))==len(selected):
            yield brief(selected)
    for index in range(0,len(ids),7):
        yield brief(ids[index:index+7])


class TestBrief(unittest.TestCase):
    def test_reject(self):
        for bad in ([],{},None,[None],ids[0],ids[:1]*2,ids[:8],[sky['inventory'][0]['id']],['__proto__']):
            with self.assertRaises(ValueError):
                origins.reading_brief(sky,book,bad)

    def test_complete(self):
        seen=set()
        for brief in packets():
            self.assertEqual(len(brief['principles']),7)
            self.assertEqual(brief['edition']['resumeSHA256'],sky['origins']['digest'])
            members=brief['members']
            keys={m['id'] for m in members}
            self.assertEqual(brief['connections'],[e for e in sky['edges']
                                                 if e['source'] in keys and e['target'] in keys])
            for m in members:
                seen.add(m['id'])
                _,kind,ix=m['source']['pointer'].split('/')
                node=sky[kind][int(ix)]
                self.assertEqual((node['id'],node['layer']),(m['id'],m['layer']))
                if node.get('visibility')!='public':
                    self.assertIsNone(m['source']['repository'])
                for demo in m['demo']['recordings']:
                    rid=sky['clips'][demo['id']]['appId']
                    self.assertEqual(rid,demo['recordedFor'])
                    if rid!=m['id']:
                        role=next(x for x in mapped if x['id']==rid)
                        self.assertEqual(role['actionOwner'],m['id'])
                        self.assertEqual(node['actionFrom'],rid)
                        self.assertEqual(node['primaryAction'],demo['id'])
                        self.assertFalse(origins.reading_brief(sky,book,[rid])['members'][0]['demo']['recordings'])
                self.assertEqual(m['evidence']['total'],len(sky['origins']['byStar'].get(m['id'],[])))
                self.assertLessEqual(len(m['evidence']['items']),3)
                self.assertLessEqual(len(m['otherConnections']['items']),2)
        self.assertEqual(seen,set(ids))

    def test_glosses_and_source_change(self):
        notes=json.loads(origins.RULES.with_name('connections.json').read_text())
        self.assertEqual(len(notes),len(sky['edges']))
        originals=[{k:v for k,v in e.items() if k!='meaning'} for e in notes]
        for edge in sky['edges']:
            self.assertEqual(originals.count(edge),1)
        src=next(e for e in sky['edges'] if e['source'] in ids and e['target'] in ids)
        pair=[src['source'],src['target']]
        for k in ('status','reference','layer','label','what'):
            d=dict(sky,edges=[{**src,k:'changed in the new edition'}])
            brief=origins.reading_brief(d,book,pair)
            self.assertIsNone(brief['connectionNotes'][0]['meaning'])
            self.assertEqual(brief['connections'],d['edges'])

    def test_refresh_subject_review(self):
        guide=origins.parse(origins.RULES.with_name('disciplines.json').read_text())
        packet,_=origins.packet_at(origins.ROOT/'Hapa-Constellations'/origins.FILE)
        rows=packet['records'][origins.CODEX]['skills']
        validate=lambda skills: origins.check_disciplines(sky['centers'], skills, guide)
        validate(rows)
        with self.assertRaisesRegex(ValueError,'New subject'):
            validate(rows+[dict(rows[0], topic='New subject')])
        with self.assertRaisesRegex(ValueError,'review skill ID'):
            validate(rows+[rows[0]])
        with self.assertRaisesRegex(ValueError,'retired'):
            validate([r for r in rows if r['topic']!=rows[0]['topic']])
        guide['Mind']['subjects'].append(guide['Soul']['subjects'][0])
        with self.assertRaisesRegex(ValueError,'repeated or incomplete'):
            validate(rows)

    def test_goal_briefs_match_their_evidence(self):
        guide=json.loads(origins.RULES.with_name('brief.json').read_text(encoding='utf-8'))
        selections={','.join(k for k,_ in steps if k in ids) for _,*steps in sky['readingPaths']}
        self.assertEqual(set(guide['goals']),selections)
        self.assertEqual(len(selections),len(sky['readingPaths']))
        for chosen in selections:
            keys=chosen.split(',')
            brief=origins.reading_brief(sky,book,keys)
            handoff=brief['handoff']
            self.assertIn(handoff['lead'],keys)
            if handoff['owner'] is not None:
                self.assertIn(handoff['owner'],keys)
            self.assertTrue(handoff['question'].endswith('?'))
            self.assertTrue(handoff['check'] and handoff['takeaway'])
            states=[x['status'] for x in brief['connections']]
            self.assertEqual(handoff['counts'],{s:states.count(s) for s in set(states)})
            self.assertEqual(handoff['meaning'],{s:guide['status'][s] for s in set(states)})
        custom=origins.reading_brief(sky,book,['role-cards'])
        self.assertIsNone(custom['handoff']['owner'])
        self.assertEqual(custom['handoff']['counts'],{})

    def test_paths_include_references_without_new_stars(self):
        for name,*steps in sky['readingPaths']:
            chosen=[k for k,_ in steps if k in ids]
            references=[k for k,_ in steps if k not in ids]
            brief=origins.reading_brief(sky,book,chosen)
            self.assertEqual(name,brief['readingPath'])
            self.assertEqual(chosen,[r['id'] for r in brief['members']])
            self.assertEqual(references,[r['id'] for r in brief['readingReferences']])
            for r in brief['readingReferences']:
                self.assertEqual(r['layer'],'reference')
                self.assertEqual(r['id'],sky['inventory'][int(r['pointer'].split('/')[-1])]['id'])
            self.assertEqual(len(brief['connections']),len(brief['connectionNotes']))
            for e,note in zip(brief['connections'],brief['connectionNotes']):
                self.assertTrue(note['meaning'])
                self.assertEqual(e,sky['edges'][int(note['pointer'].split('/')[-1])])

    def test_unknown_stays_unknown(self):
        m=origins.reading_brief(sky,book,['role-cards'])['members'][0]
        self.assertEqual(m['layer'],'role')
        self.assertIsNone(m['activity'])


if __name__=='__main__':
    if sys.argv[1:]==['--contracts']:
        print(json.dumps(list(packets()),ensure_ascii=False,separators=(',',':')))
    else:
        unittest.main()
