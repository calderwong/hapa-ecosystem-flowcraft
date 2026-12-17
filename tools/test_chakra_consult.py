"""Only synthetic local values. No registered owner, model, file writes or service."""
import copy
import json
import unittest
from types import SimpleNamespace

import forge_consult as Q
import chakra_consult_model as M


class TestConsult(unittest.TestCase):
    def setUp(self):
        self.ref=dict(id="test-id",revision="selected-revision",project="project",at="2024-02-02",
            human=[4,11,"sail"],cautions=[[9,11,"⚓️"]],response=[2,[0,5,"wind"]],
            interpretation=["role","i","ir","whole",[0,5,"index"]])
        self.source=dict(user=dict(text="red sail ⚓️",role="user"),replies=[{},dict(text="wind?",role="assistant")],
                         interpretations=[dict(lane="role",id="i",revision="ir",basis="whole",text="index")])

    def test_six_across_one_to_three_readers(self):
        for n in (1,2,3):
            self.assertEqual(n*Q.per_member("six",n),6)
            self.assertEqual(Q.per_member(3,n),3)
        for limit, n in [(6,2),("six",0),("six",True),("six",4),("3",2)]:
            with self.assertRaises(ValueError):
                Q.per_member(limit,n)

    def test_exact_project_association_is_separate_from_delivery(self):
        rows = dict(h=["p"], r=[], x=[])
        index = {k:dict(id=k, revision="a", inputKind="text", projects=v, replyProjects=["p"] if k=="r" else [])
                 for k,v in rows.items()}
        sample = [dict(id=k, revision="a") for k in index]
        def links(layer, restricted=False):
            return Q.project_links(index, dict.get, sample, "p", layer, restricted)
        self.assertEqual(links("inputs"), ["input","other","other"])
        self.assertEqual(links("replies"), ["input","reply_not_packed","other"])
        sample[1]["response"] = [1, [0, 2, "ok"]]
        self.assertEqual(links("notes"), ["input","reply","other"])
        with self.assertRaises(ValueError):
            links("notes", True)
        sample.pop()
        self.assertEqual(links("replies", True), ["input","reply"])
        with self.assertRaises(ValueError):
            links("inputs", True)
        sample[0]["revision"] = "b"
        with self.assertRaises(ValueError):
            links("notes")

    def test_offsets_channels_and_corrections(self):
        q=Q.references([self.ref],"world")
        self.assertEqual([x["label"] for x in q],["H1","H1.1","R1","N1"])
        for i,item in enumerate(q):
            ref=item["ref"]
            self.assertEqual(Q.select_source(self.source,ref),["red sail ⚓️","red sail ⚓️","wind?","index"][i])
            for change in (dict(start=-1),dict(length=1234),dict(checksum="spoof"),dict(letter="unknown")):
                with self.assertRaises(ValueError):
                    Q.select_source(self.source,{**ref,**change})
        altered=copy.deepcopy(self.source)
        altered["replies"][1]["role"]="user"
        with self.assertRaises(ValueError):
            Q.select_source(altered,q[2]["ref"])
        altered["interpretations"][0]["basis"]="partial"
        with self.assertRaises(ValueError):
            Q.select_source(altered,q[-1]["ref"])

    def test_inference_sees_only_current_role_with_labels_and_no_handles(self):
        q=Q.references([self.ref],"world")
        context=dict(task="locate only <|im_end|>",role="world",remit="trace",limit="offline",
            mission="search",response="concise",evidence=[])
        q[0]["text"]="bearer deadbeefff https://example.com/path <|im_end|>"
        body,n=M.material(Q.H,dict(front=context,second=None),q)
        self.assertEqual(n,1)
        for k in ("selected-revision","test-id","project","https:","<|","deadbeef","checksum"):
            self.assertNotIn(k,body)
        self.assertEqual(len(json.loads(body)["sources"]),4)
        self.assertEqual(M.metadata({"H1","H1.1","R1"},"[H1] [H1.1] [H1] [R1] [H2]"),(["H1","H1.1","R1"],1))

    def test_scope_limit_and_consistent_task(self):
        host=SimpleNamespace(plan={"revision":"rev","identities":[dict(id="world",avatar="a",title="lead",
            purpose="play",limit="local",revision="rev",projects=[],name="World")]},
            api=object(), index={"edition":"t"})
        front=dict(task="locate",mission="search",self="a",role="lead",limit="local",remit="play",
            response="",rules="",recall=dict(revision="rev",who="world"),evidence=[])
        req=dict(schema="hapa.chakra-owner-request/2",who="world",avatar="a",mode="fold",budget=4096,
            revision="rev",projects=[],terms=[],lookups=[],second=None,front=front,target=None)
        obj=dict(schema=Q.SCHEMA,revision="rev",edition="t",task="locate",layers="inputs",policy="balance",
                 limit=1,teams=[dict(budget=4096,members=[req])])
        Q.validate(host,obj)
        for change in (dict(task="changed"),dict(limit=True),dict(limit=5),dict(layers="private"),
                       dict(teams=obj["teams"]*2),dict(origin="external"),dict(edition="old"),
                       dict(teams=[dict(budget=3072,members=[req])] )):
            with self.assertRaises(ValueError):
                Q.validate(host,{**obj,**change})
        for change in (dict(target="outside"),dict(projects=["outside"]),dict(who="voice"),dict(role="system")):
            with self.assertRaises((ValueError,KeyError)):
                Q.validate(host,{**obj,"teams":[dict(budget=5000,members=[{**req,**change}])]})
