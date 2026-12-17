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

    def test_widen_uses_only_this_pool_and_keeps_first_hit_equipment_and_weak_alternatives(self):
        def hit(i, score, count=2):
            return dict(row=dict(id=str(i),conversation=str(i)),score=score,lanes=dict(human=count),
                        skills=[],inputProjects=[],replyProjects=[])
        pool=[hit(1,120),hit(2,100),hit(3,98),hit(4,90,1),hit(5,80),hit(6,72)]
        original=pool[:3]
        ids=lambda rows:[x["row"]["id"] for x in rows]
        covered={"1","2","3","7"}
        self.assertEqual(ids(R.widen(pool,original,covered)),["1","5","3"])
        self.assertEqual(ids(R.widen(pool,original,covered|{"5"})),ids(original))
        for choice in [dict(target="p"),dict(mode="recent")]:
            self.assertEqual(R.widen(pool,original,covered,**choice),original)
        for slot in ["skills","inputProjects","replyProjects"]:
            protected=[{**row,slot:["keep"]} for row in original]
            self.assertEqual(R.widen(pool,protected,covered),protected)
        self.assertEqual(R.widen(pool,original,{"another"}),original)
        self.assertEqual(ids(original),["1","2","3"])

    def test_focused_search_retains_long_evidence_and_respects_exact_projects(self):
        for i,r in enumerate(self.rows):
            r.update(words=24833 if i==2 else 70,replyWords=103)
        self.terms.rows=len(self.rows)
        self.terms.find=lambda token:enumerate([1,2,1,1,2]) if token=="compass" else ()
        self.request.update(schema="hapa.chakra-owner-request/2",target="inside")
        result=self.pack(private_output=True,prove=True)
        self.assertEqual([r["id"] for r in result["packet"]["memory"]["records"]],["T-3"])
        result=self.pack(private_output=True,replies=True,prove=True)
        self.assertEqual([r["id"] for r in result["packet"]["memory"]["records"]],["T-3","T-4","T-1"])
        self.request.update(target="outside")
        with self.assertRaises(ValueError):
            self.pack()
        self.request.update(target=None,lookups=[],projects=[])
        self.terms.find=lambda token:enumerate([1,1,1,1,2]) if token=="compass" else ()
        self.terms.rank=lambda q,match:{2:(200,{}),1:(10,{}),3:(1,{})}
        pool=R.profile(self.api,self.index,self.s,self.request,self.terms)[0]
        self.assertEqual(pool[0]["row"]["id"],"T-3")
        self.assertIn("T-2",[v["row"]["id"] for v in R.choose(pool,3)])
        self.assertNotIn("T-2",[v["row"]["id"] for v in R.choose(pool,2)])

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


    def series(self):
        return dict(schema="hapa.chakra-owner-budgets/1",who="soul",anchor=4096,
            plans=[dict(budget=n,request=dict(self.request,budget=n))
                    for n in (3072,4096,6144,8192,12288,16384,32768,65536,131072)])

    def measure(self,bundle=None):
        return R.sweep(self.api,None,self.index,None,self.s,bundle or self.series(),"TEST",3,
                       notes=True,replies=True)

    def test_frozen_sweep_recovers_a_displaced_correction(self):
        calls=[]
        resolver=self.api.resolve_many
        def read(*a,**k):
            batch=resolver(*a,**k)
            calls.append(tuple(a[2]))
            for item in batch["turns"]:
                item["user"]["text"]+="\n"+"ordinary words. "*1000+"Correction. Do not sail before noon. ⚓"
            return batch
        self.api.resolve_many=read
        receipt=self.measure()
        self.assertEqual(len(calls),2)
        self.assertEqual(calls[0],calls[1])
        self.assertEqual(receipt["cueSentences"],6)
        self.assertNotIn("sail",R.wire(receipt))
        self.assertNotIn("T-",R.wire(receipt))
        ordinary,balanced,protected=[r for r in receipt["trials"] if r["budget"]==4096]
        self.assertEqual(ordinary["retainedCues"],0)
        self.assertEqual(protected["retainedCues"],6)
        self.assertGreater(balanced["retainedCues"],ordinary["retainedCues"])
        plain=self.pack(replies=True,notes=True,private_output=True)
        plus=self.pack(replies=True,notes=True,private_output=True,balance=True)
        for base,pres in zip(plain["packet"]["memory"]["records"],plus["packet"]["memory"]["records"]):
            self.assertEqual(base["response"],pres["response"])
            self.assertEqual(base["interpretation"],pres["interpretation"])
            self.assertIn(base["human"][2],pres["human"][2])
        self.assertEqual(balanced["packetSHA256"],plus["packetSHA256"])
        for t in receipt["trials"]:
            self.assertLessEqual(t["bytes"],t["budget"])
        v=self.pack(replies=True,notes=True,protect=True,prove=True,private_output=True)
        self.assertEqual(v["reopened"]["cautions"],6)
        self.assertEqual(v["packetSHA256"],protected["packetSHA256"])
        self.assertEqual(v["bytes"],R.size(v["packet"]))
        self.assertIn("Do not sail",R.wire(v["packet"]))
        self.assertEqual(receipt["trials"][-1]["wholeInputs"],3)
        tampered=v["packet"]["memory"]["records"]
        tampered[0]["cautions"][1][0]+=1
        with self.assertRaisesRegex(ValueError,"excerpt_mismatch"):R.reopen(self.api,None,self.index,self.s,tampered)

    def test_no_claim_on_omitted_sentences_and_missing_inputs(self):
        self.terms.rank=lambda *args,**kwargs:{}
        self.request.update(lookups=[],projects=[])
        self.assertEqual(self.measure()["status"],"no_match")
        self.assertEqual(R.cautions("Never. No. Only if safe!\nThis sentence is neutral."),[(0,6),(7,10),(11,24)])

    def test_fail_closed_on_mixed_variants_and_drift(self):
        for patch in (dict(projects=[]),dict(terms=["new"]),dict(budget=1234),dict(who="self"),
                      dict(front=dict(self.front,task="alternate"))):
            b=self.series()
            b["plans"][0]["request"].update(patch)
            with self.assertRaises(ValueError):self.measure(b)
        b=self.series()
        b["plans"][0]["request"]=None
        abbreviated=self.measure(b)
        self.assertEqual(abbreviated["trials"][0]["status"],"map_does_not_fit")
        self.assertNotIn("bytes",abbreviated["trials"][0])
        calls=[]
        resolver=self.api.resolve_many
        def drift(*a,**k):
            value=resolver(*a,**k)
            if calls:value["turns"][0]["user"]["text"]+=" extra"
            calls.append(True)
            return value
        self.api.resolve_many=drift
        with self.assertRaisesRegex(ValueError,"changed_original"):self.measure()

if __name__=="__main__":
    unittest.main()
