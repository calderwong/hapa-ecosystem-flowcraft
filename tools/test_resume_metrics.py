import base64
import json
from pathlib import Path
import sqlite3
import unittest
from publish_resume_metrics import validate, publish, REPO, FILE, ID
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
        now=validate(incoming)
        prior=json.loads(now)
        prior['asOf']='2026-12-15'
        remote=[base64.b64encode(validate(prior)).decode()]
        edits=[]
        def fake(endpoint, body=None):
            if endpoint==REPO: return dict(id=ID,visibility='public',default_branch='main')
            if body is None:
                self.assertEqual(endpoint, FILE+'?ref=main')
                return dict(content=remote[0],sha='previous')
            self.assertEqual(endpoint, FILE)
            self.assertEqual(body['branch'],'main')
            self.assertEqual(body['sha'],'previous')
            edits.append(body)
            remote[0]=body['content']
            return {'commit':{'sha':'synthetic'}}
        self.assertEqual(publish(now,True,fake),'published synthetic')
        self.assertEqual(publish(now,True,fake),'unchanged')
        self.assertEqual(len(edits),1)
        with self.assertRaises(ValueError): validate({**incoming, 'owner_content':'not allowed'})
        with self.assertRaises(ValueError): publish(validate(prior),True,fake)

if __name__=='__main__':
    unittest.main()
