"""Exact, local search handoff. These tests have no account, real bindings or transcript."""
import json
import unittest
from types import SimpleNamespace as NS
from unittest.mock import patch
import chakra_owner as owner
import forge_owner as runner


class Lookups(unittest.TestCase):
    def setUp(self):
        self.s = dict(id="soul", name="Soul", projects=["alpha"], subjects=["knowledge"])
        self.hit = dict(id="fiction", at="2026-01-02", matches=["one"], words=22,
                        replyCount=1, replyWords=7)
        self.row = dict(self.hit, revision="rev1", inputKind="text", projects=[],
                        replyProjects=["alpha"])
        self.idx = dict(rows=[self.row], edition="e1", report=dict(sources=[]))
        self.results = dict(total=1, next=None, hits=[self.hit])
        self.api = NS(ready=lambda cfg:None,inv=NS(approved=lambda *a:True),
                      find=NS(from_selection=lambda *a,**kw:self.results,lookup=lambda *a,**kw:self.results,
                              get=lambda idx,k:self.row, rules=NS(practice=bool),
                              summary=lambda row:self.hit, select_tags=lambda *a,**kw:["one"]))
        self.args = dict(project=None,query=None,selection=None,offset=0,limit=2,
                         private_output=False,watermark="pinned",who="soul")

    def find(self, **opts):
        return owner.find_turns(self.api,None,self.idx,{},self.s,NS(**{**self.args,**opts}))

    def test_metadata_only_then_exact_locator(self):
        self.assertNotIn("fiction",json.dumps(self.find()))
        self.assertNotIn("matches",self.find())
        out=self.find(private_output=True,selection="hpt1:review:all:all:knowledge:all:1:e1")
        self.assertEqual(out["total"],1)
        item=out["matches"][0]
        self.assertEqual(item["id"],"fiction")
        self.assertEqual(item["revision"],"rev1")
        ref=item["locator"]
        args=NS(**self.args)
        owner.lookup_locator(ref,args)
        self.assertEqual((args.turn,args.turn_revision,args.locator_edition),("fiction","rev1","e1"))
        for k in ("self","ownerHead"):
            with self.assertRaises(ValueError):
                owner.lookup_locator({**ref,k:"changed"},args)
        for obj in [None,dict(ref,extra="body"),{"id":"only"},dict(id="a",revision=" ") ]:
            with self.assertRaises(ValueError):
                owner.lookup_locator(obj,args)
        owner.lookup_locator(dict(id="key",revision="v2"),args)
        self.assertEqual(args.turn_revision,"v2")

    def test_reply_is_not_a_human_mention(self):
        self.api.find.select_tags=lambda *a,**kw:[]
        out=self.find(project="alpha",private_output=True)
        self.assertEqual((out["replyOnly"],out["namedByHuman"],out["activityInputs"]),(1,0,0))
        self.assertEqual(out["matches"][0]["locator"]["project"],"alpha")
        self.row["projects"]=["alpha"]
        self.assertEqual(self.find(project="alpha")["namedByHuman"],1)
        self.assertEqual(self.find(project="alpha",offset=1)["returned"],0)
        with self.assertRaises(ValueError):
            self.find()

    def test_no_other_scope_or_mixed_search(self):
        for opts in [dict(offset=-1),dict(limit=101),dict(project="beta"),dict(project="alpha",query="why"),
                     dict(selection="hpt1:review:all:Mind:all:all:1:e1"),
                     dict(selection="hpt1:apply:all:all:alien:all:1:e1")]:
            with self.assertRaises(ValueError):
                self.find(**opts)
        self.row["revision"]=""
        with self.assertRaises(ValueError):
            self.find()

    def test_project_counts_separate_text_from_other_inputs(self):
        self.idx["rows"].append({**self.row,"id":"media","inputKind":"file"})
        self.api.find.get=lambda idx,k:next(r for r in idx["rows"] if r["id"]==k)
        self.api.find.summary=lambda r:r
        all_rows=self.find(project="alpha")
        public=self.find(project="alpha",project_totals=[0,1])
        self.assertEqual(all_rows["total"],2)
        self.assertEqual(public["total"],1)
        self.assertEqual(public["projectTotals"],dict(named=0,replyOnly=1,nonText=1))
        with self.assertRaisesRegex(ValueError,"project_count_changed"):
            self.find(project="alpha",project_totals=[0,2])
        s=dict(self.s,namespace="n",revision="ed",find=["one"])
        self.api.find.rules=NS(practice=lambda tags:tags,parsed=lambda tag:("review","r","q","knowledge"))
        self.api.find.select_tags=lambda *a,**k:["code","same-action"]
        base=dict(namespace="n",revision="ed")
        table=[dict(base,record="activity:soul.review",selection="hpt1:review:all:Soul:all:all:1:e1"),
               dict(base,record="skill:knowledge.review",selection="hpt1:review:all:all:knowledge:all:1:e1"),
               dict(base,record="project:alpha",project="alpha",inputs=0,responses=1)]
        self.assertEqual(owner.check_filters(self.api,self.idx,s,table)["verified"],3)
        with self.assertRaisesRegex(ValueError,"incomplete_filter_set"):
            owner.check_filters(self.api,self.idx,s,table[:-1])
        with self.assertRaisesRegex(ValueError,"repeated_filter"):
            owner.check_filters(self.api,self.idx,s,table+table)
        table[1]["selection"]=table[1]["selection"].replace(":1:",":2:")
        with self.assertRaisesRegex(ValueError,"skill_count_changed"):
            owner.check_filters(self.api,self.idx,s,table)

    def test_export_rebuilt_before_dispatch(self):
        record=dict(namespace="avatar:x",revision="p1",record="project:alpha",project="alpha",inputs=0,responses=1)
        raw=json.dumps(record).encode()
        with patch.object(runner,"pipe",return_value=raw):
            self.assertEqual(runner.public_filter(dict(node="node"),"soul",raw),["--project","alpha","--project-totals","0","1"])
            for k in list(record)+["outside"]:
                with self.assertRaises(ValueError):
                    runner.public_filter(dict(node="node"),"soul",json.dumps({**record,k:"other"}).encode())


if __name__=="__main__":
    unittest.main()
