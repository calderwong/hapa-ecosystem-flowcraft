import base64
import json
from pathlib import Path
import sqlite3
import unittest
from publish_resume_metrics import validate, publish, REPO, BRANCH, PUBLIC, METRICS, PAGE, SOURCES, ID
from resume_metrics import youtube

ROOT=Path(__file__).resolve().parent.parent

class MetricsTests(unittest.TestCase):
    def test_youtube_join(self):
        c=sqlite3.connect(":memory:")
        c.executescript("""
            CREATE TABLE content_items(item_id,source_system,external_id);
            CREATE TABLE exposures(item_id,source_system,action,created_at);
            CREATE TABLE content_texts(item_id,text_type,text);
            INSERT INTO content_items VALUES
              (1,'youtube','a'),(2,'youtube','b'),(3,'youtube','c'),(4,'youtube_music','a');
            INSERT INTO exposures VALUES
              (1,'youtube','watched','2026-12-15'),(1,'youtube','watched','2026-12-15'),
              (2,'youtube','watched','2026-12-15'),(4,'youtube','watched','2026-12-15');
            INSERT INTO content_texts VALUES
              (1,'transcript','one two'),(1,'transcript','one'),
              (2,'transcript',' '),(2,'summary','not a transcript'),
              (3,'transcript','not watched');
        """)
        self.assertEqual(youtube(c,lambda t:len(t.split())),
            dict(watched=2, watchEvents=4, transcribed=1, transcriptWords=2,
                 historyImportedThrough='2026-12-15'))

    def test_aggregate_and_publish(self):
        incoming=json.loads((ROOT/'Hapa-Constellations/Resume-Metrics.json').read_text())
        older={**incoming,'asOf':'2026-12-15'}
        oldsha,newsha,blobsha='a'*40,'b'*40,'c'*40
        encode=lambda data: base64.b64encode(data).decode()
        render=lambda root: b'<html>'+ (root/METRICS).read_bytes()+b'</html>'
        fixtures={name:b'{}' for name in SOURCES}
        fixtures.update({METRICS:validate(older),PAGE:b'<html>prior</html>'})
        heads=[oldsha]; objects={oldsha:fixtures}; edits=[]; race=[False]
        def fake(endpoint, body=None):
            if endpoint==REPO: return dict(id=ID,visibility='public',default_branch='main')
            if endpoint==BRANCH: return dict(ref='refs/heads/main',object=dict(type='commit',sha=heads[0]))
            if endpoint==REPO+'/git/commits/'+newsha: return dict(parents=[dict(sha=oldsha)])
            if endpoint==REPO+'/git/blobs/'+blobsha:
                return dict(sha=blobsha,encoding='base64',content=encode(b'{}'))
            if endpoint=='graphql':
                edit=body['variables']['input']; self.assertEqual(edit['expectedHeadOid'],heads[0])
                updates=edit['fileChanges']['additions']
                self.assertEqual([x['path'] for x in updates],[PUBLIC+METRICS,PUBLIC+PAGE])
                if race[0]: return {'errors':[{'message':'Head changed'}]}
                edits.append(edit)
                objects[newsha]={**objects[heads[0]],**{x['path'][len(PUBLIC):]:base64.b64decode(x['contents']) for x in updates}}
                heads[0]=newsha
                return dict(data=dict(createCommitOnBranch=dict(commit=dict(oid=newsha))))
            path,rev=endpoint.split('/contents/')[1].split('?ref=')
            name=path[len(PUBLIC):]
            if name=='ecosystem.json': return dict(path=path,sha=blobsha,encoding='none')
            return dict(path=path,encoding='base64',content=encode(objects[rev][name]))
        now=validate(incoming)
        self.assertEqual(publish(now,False,fake,render),'verified destination; not written')
        race[0]=True
        with self.assertRaisesRegex(ValueError,"atomic main update refused"):
            publish(now,True,fake,render)
        self.assertEqual(heads,[oldsha]); self.assertEqual(edits,[])
        race[0]=False
        self.assertEqual(publish(now,True,fake,render),'published '+newsha)
        self.assertEqual(publish(now,True,fake,render),'unchanged')
        self.assertEqual(len(edits),1)
        with self.assertRaises(ValueError): validate({**incoming, 'owner_content':'not allowed'})
        with self.assertRaises(ValueError): publish(validate(older),True,fake,render)

if __name__=='__main__':
    unittest.main()
