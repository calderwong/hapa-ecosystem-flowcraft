"""No owner, private inputs or model required."""
from copy import deepcopy
import json
import re
import unittest
from types import SimpleNamespace
import chakra_recall as R


class RecallTest(unittest.TestCase):
    def setUp(self):
        self.s=dict(name="Soul", id="soul", namespace="test:soul", avatar="sample", purpose="find", limit="keep",
                    title="Witness", revision="MAP", projects=["inside"], subjects=["books"], inputs=1, cues="remember")
        self.front=dict(self="sample", role="Witness", remit="find", limit="keep", mission="look", task="compass",
                        response="", rules="", recall=dict(revision="MAP", who="soul"), evidence=[])
        self.request=dict(schema="hapa.chakra-owner-request/1", revision="MAP", who="soul", avatar="sample",
                          mode="fold",budget=4096,front=self.front, second=None, projects=["inside"], terms=[],
                          lookups=["hpt1:study:all:all:books:all:1:ACT"])
        def row(n, tags, user, reply, conv=None):
            return dict(at="2026-01", id=f"T-{n}",revision=f"rev-{n}",occurrence=n,conversation=conv or n,
                        tags=tags,projects=user,replyProjects=reply,inputKind="text")
        self.rows=[row(0,[],["outside"],[]),row(1,[],[],["inside"]),row(2,["study"],[],[]),
                   row(3,[],["inside"],[]),row(4,[],[],["inside"],conv=1)]
        self.index=dict(rows=self.rows,catalog=["inside"],edition="ACT")
        def resolve(cfg,index,labels,replies=False,notes=False):
            result=[]
            for label in labels:
                r=next(r for r in self.rows if r["id"]==label)
                self.assertNotEqual(r["occurrence"],0,"unrelated original opened")
                result.append(dict(edition="ACT",id=r["id"],at=r["at"],revision=r["revision"],
                    occurrence=r["occurrence"],conversation=r["conversation"],
                    user=dict(role="user",text="Compass ⚓ source "+label+"."),
                    replies=[dict(text="Map and compass.")] if replies else None,
                    interpretations=[dict(lane="synthetic",id="a",revision="1",basis="partial",text="skip me"),
                                     dict(lane="synthetic",id="b",revision="2",basis="linked",text="Use a compass.")] if notes else None))
            return result[0] if len(labels)==1 else dict(turns=result,edition="ACT")
        self.terms=SimpleNamespace(rank=lambda q,match:{0:(200,{}),1:(100,{"response":1}),2:(1,{}),3:(3,{}),4:(70,{})})
        self.api=SimpleNamespace(ready=lambda cfg:None,resolve_many=resolve,
            find=SimpleNamespace(term_file=lambda *_:self.terms,from_selection=lambda *a,**k:{},
                get=lambda idx,i:next(r for r in self.rows if r["id"]==i),
                select_tags=lambda r,area:r["tags"],rules=SimpleNamespace(practice=lambda tags:tags,
                    parsed=lambda t:(t,"a","q","books")),TOKEN=re.compile(r"\w+"),tokens=lambda q:set(q.split())))
    def pack(self,**options):
        return R.pack(self.api,None,self.index,None,self.s,self.request,"TEST",3,**options)

    def test_boundaries_and_no_ambient_export(self):
        report=self.pack(notes=True,replies=True,prove=True)
        self.assertEqual(report["reopened"],dict(human=3,response=3,interpretation=3))
        self.assertEqual(report["selectedFilters"],1)
        self.assertEqual(report["selectedInputProjects"],1)
        self.assertNotIn("compass",json.dumps(report).lower())
        self.assertNotIn("T-2",json.dumps(report))
        self.assertEqual(report,self.pack(notes=True,replies=True,prove=True))
        v=self.pack(notes=True,replies=True,private_output=True)
        self.assertEqual(v["bytes"],R.size(v["packet"]))
        self.assertLessEqual(v["bytes"],v["budget"])
        rows=v["packet"]["memory"]["records"]
        self.assertEqual(rows[0]["via"],"reply-project")
        self.assertEqual(rows[0]["interpretation"][1],"b")
        self.assertEqual({r["id"] for r in rows},{"T-1","T-2","T-3"})

    def test_lost_access_and_revision(self):
        rows=self.pack(private_output=True,notes=True)["packet"]["memory"]["records"]
        def reopen(): R.reopen(self.api,None,self.index,self.s,rows)
        rows[0]["human"][0]=2
        with self.assertRaisesRegex(ValueError,"excerpt_mismatch"):reopen()
        rows[0]["human"][0]=0
        rows[0]["interpretation"][2]="other"
        with self.assertRaisesRegex(ValueError,"changed_note"):reopen()
        self.rows[1]["revision"]="NEW"
        with self.assertRaisesRegex(ValueError,"changed_link"):reopen()
        self.api.ready=lambda cfg: R.need(False,"owner_hold")
        with self.assertRaisesRegex(ValueError,"owner_hold"):self.pack()

    def test_reject_wrong_scope_and_hidden_control(self):
        original=deepcopy(self.request)
        for change in ({"who":"world"},{"projects":["elsewhere"]},{"grant":True},{"revision":"OLD"},
                       {"budget":12},{"budget":True},{"lookups":["hpt1:study:all:all:ships:all:9:ACT"]},
                       {"mode":"bare"},{"second":{"who":"world"}}):
            self.request=dict(original,**change)
            with self.assertRaises(ValueError):self.pack()

    def test_excerpts_preserve_exact_offsets(self):
        text="⚓ Here. My compass points north. " + "x"*200
        start,n,excerpt=R.extract(text,{"compass"},75)
        self.assertEqual(text[start:start+len(excerpt)],excerpt)
        self.assertEqual(n,len(text))
        self.assertEqual(excerpt,"My compass points north.")
        self.assertIsNone(R.extract("unbroken"*100,{"unbroken"},130))

    def test_empty_matches_and_non_text(self):
        self.terms.rank=lambda *args,**kwargs:{}
        self.request.update(lookups=[],projects=[])
        result=self.pack()
        self.assertEqual(result["status"],"no_match")
        self.assertEqual(result["scope"]["eligible"],4)
        self.assertIsNone(result["notesChecked"])

    def test_reply_evidence_does_not_create_input(self):
        self.rows[3]["projects"]=[]
        report=self.pack(replies=True)
        self.assertEqual(report["selectedReplyOnlyProjects"],1)
        self.assertEqual(report["selectedInputProjects"],0)
        self.assertEqual(report["projectBasis"][0]["replyOnlyMatches"],2)


if __name__=="__main__":
    unittest.main()
