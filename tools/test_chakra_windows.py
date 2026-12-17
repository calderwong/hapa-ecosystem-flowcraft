"""Owner-bound source traversal without actual transcripts or permissions."""
from types import SimpleNamespace as NS
import json
from pathlib import Path
import unittest
from unittest.mock import patch
import chakra_owner as owner


class Windows(unittest.TestCase):
    def setUp(self):
        self.s = dict(id="soul", avatar="test", name="Soul", projects=["test-project"])
        self.args = NS(turn="original", turn_revision="1", project=None, window=0, bytes=1024, prove=False,
                       private_output=True, replies=False, notes=False, action="turn", who="soul", watermark="owner",
                       db=Path(__file__), config=None, reader=None, owner=None, bindings=None, plan=None)
        self.source = "⚓ 🦋👩‍💻 e\u0301\n\"\\\r\t  \x00文字!"*153
        self.row = dict(id="original", revision="1", at="01", conversation="c", occurrence="o",
                        inputKind="text", projects=[], replyProjects=[])
        self.index = dict(report=dict(sources=[]), edition="E")
        self.raw = dict(self.row, edition="E", user=dict(role="user",text=self.source))
        self.api = NS(ready=lambda cfg:None,
            inv=NS(approved=lambda *x:True,current=lambda cfg:(None,1)),
            find=NS(get=lambda idx, k:self.row, select_tags=lambda *a,**k:True),
            resolve_many=lambda *a,**kw:self.raw)

    def read(self, **kw):
        return owner.turn(self.api,None,self.index,self.s,NS(**{**vars(self.args),**kw}))

    def test_exact_unicode_with_independent_serialized_cost(self):
        cursor = total = count = 0
        text = []
        while cursor is not None:
            item = self.read(window=cursor)
            frame = item["frame"]
            raw = json.dumps(frame,ensure_ascii=False,separators=(",",":")).encode()
            self.assertEqual(len(raw),item["bytes"])
            self.assertLessEqual(len(raw),1024)
            self.assertEqual(item["frameSHA256"],owner.sha(raw))
            self.assertEqual(frame["start"],cursor)
            self.assertEqual(frame["length"],len(self.source))
            self.assertTrue(frame["text"])
            text.append(frame["text"])
            count += 1
            total += len(raw)
            cursor = frame["next"]
            if cursor is not None:
                self.assertEqual(cursor,sum(map(len,text)))
        self.assertEqual("".join(text),self.source)
        report = self.read(prove=True,private_output=False)
        self.assertEqual(report["windows"],count)
        self.assertEqual(report["serializedBytes"],total)
        self.assertTrue(report["reassembled"])
        self.assertNotIn("frame",report)
        self.assertNotIn("⚓",str(report))
        self.assertNotIn("original'",str(report))

    def test_refuse_stale_owner_abstention_and_bad_frame(self):
        for opts in [dict(turn_revision="old"),dict(turn_revision=""),dict(window=len(self.source)),dict(window=True),
                     dict(bytes=1023),dict(bytes=131073),dict(prove=True),dict(window=-1),dict(notes=True),
                     dict(replies=True),dict(prove=True,private_output=False,window=12),dict(project="unrelated")]:
            with self.subTest(opts=opts), self.assertRaises(ValueError):
                self.read(**opts)
        self.raw["user"]["role"]="assistant"
        with self.assertRaisesRegex(ValueError,"changed_record"):self.read()
        self.raw["user"]["role"]="user"
        self.api.find.select_tags=lambda *a,**kw:False
        self.row["replyProjects"]=["test-project"]
        with self.assertRaisesRegex(ValueError,"outside_area"):self.read()
        self.assertEqual(self.read(project="test-project")["frame"]["project"],"test-project")
        self.row["replyProjects"]=[]
        with self.assertRaisesRegex(ValueError,"outside_area"):self.read(project="test-project")

    def test_no_delivery_on_late_generation_or_policy_change(self):
        v=dict(revision="atlas",identities=[self.s],edition=dict(activity="E"))
        with patch.object(owner,"plan",return_value=(v,"plan")), patch.object(owner,"load_owner"), \
             patch.object(owner,"activity_reader",return_value=(self.api,dict(database=self.args.db),self.index,1)), \
             patch.object(owner,"read_index",return_value=({"binding":1},{"digest":"owner"})), \
             patch.object(owner,"binding",side_effect=["a","a","a","b","a"]):
            self.assertEqual(owner.run(self.args)["frame"]["start"],0)
            with self.assertRaisesRegex(ValueError,"authorization_or_revision_changed"):owner.run(self.args)
            self.api.inv.current=lambda cfg:(None,2)
            with self.assertRaisesRegex(ValueError,"activity_generation_changed"):owner.run(self.args)

    def test_locate_a_later_literal_without_an_extra_corpus(self):
        self.raw["user"]["text"] = ("x"*600 + "Map [2] v1.\n" + "🐦"*770 + "MAP [2] v2.\n" + "z"*5000)
        self.source = self.raw["user"]["text"]
        focus = self.read(near="map [2]",before=None,window=None)
        self.assertEqual(focus["found"],self.source.index("MAP"))
        self.assertIn("MAP [2] v2.",focus["frame"]["text"])
        self.assertLessEqual(focus["bytes"],1024)
        first = self.read(near="map [2]",before=focus["found"],window=None)
        self.assertEqual(first["found"],600)
        self.assertIn("Map [2] v1.",first["frame"]["text"])
        for q in ("map .*", "", "x"*129):
            with self.assertRaises(ValueError):
                self.read(near=q,window=None,before=None)

    def test_cannot_fill_window_and_stop_signal(self):
        self.s["avatar"]="x"*1100
        with self.assertRaisesRegex(ValueError,"cannot_fit_source_frame"):self.read()
        self.s["avatar"]="test"
        calls=[]
        def stop(cfg):
            calls.append(True)
            if len(calls)>1:
                raise ValueError("owner_hold")
        self.api.ready=stop
        with self.assertRaisesRegex(ValueError,"owner_hold"):self.read(prove=True,private_output=False)


if __name__=="__main__":
    unittest.main()
