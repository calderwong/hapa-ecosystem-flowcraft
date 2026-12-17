import json
import unittest
from types import SimpleNamespace as NS

import chakra_attribution as words
import chakra_owner
import forge_credit as credit


class SpeakerLookup(unittest.TestCase):
    def setUp(self):
        self.ref = dict(id="case", self="soul", ownerHead="head", edition="v", project="p", revision="r")
        self.row = dict(self.ref, projects=[], replyProjects=["p"], inputKind="text", occurrence="o", paired=True, replyCount=1)
        self.source = dict(self.row,user=dict(role="user",text="Test this."),
                           replies=[dict(role="assistant",text="South Island")])
        self.calls=0
        self.host = NS(A=words,owner=NS(lookup_locator=chakra_owner.lookup_locator,turn=chakra_owner.turn,
                                        exact_file=lambda *a:json.dumps(["p"])))
        matcher = NS(match=lambda text: {"p"} if "south island" in text.lower() else set())
        inv=NS(cm=NS(Names=lambda _:matcher),sa=NS(clean=lambda t:t),approved=lambda *_:None)
        api=NS(resolve_many=lambda *a,**kw:self.source,find=NS(get=lambda *a:self.row),
               sc=NS(source=NS(key=words.key)),inv=inv,ready=lambda *_:None)
        def verify(*args):
            self.calls+=1
            if self.calls>1 and getattr(self,"revoked",False):
                raise ValueError("revoked")
        self.access=NS(v=dict(watermarks={"soul":"head"}),guard=verify,boundary=NS(decoder=None),
                 plan=dict(identities=[dict(id="soul",projects=["p"],revision="profile")]),
                 names={"south island":"p","new shore":"p"},sources=dict(projects=words.key(["p"])),
                 cfg=dict(projects="names",decoder="locked"),api=api,index=dict(edition="v",report=dict(sources={})))

    def check(self):
        return credit.checked(self.host,self.access,self.ref,"soul","p","South Island")

    def test_reply_only_both_and_unavailable(self):
        result=self.check()
        self.assertEqual(result["registered"],"reply")
        self.assertEqual(result["spelling"]["literal"],"reply")
        self.assertFalse(set(result)&{"id","record","locator","text","alias","ownerHead"})
        self.assertNotIn("Island",json.dumps(result))
        self.row.update(projects=["p"],replyProjects=[])
        self.source["user"]["text"]="Find South Island"
        self.assertEqual(self.check()["registered"],"both")
        self.row.update(paired=False,replyCount=0)
        self.source.update(replies=[])
        self.assertIsNone(self.check()["reply"])
        self.assertEqual(self.check()["spelling"]["literal"],"reply_unavailable")

    def test_scope_and_revision_and_alias(self):
        for change in [dict(project="q"),dict(ownerHead="old"),dict(revision="changed"),dict(unknown=True),
                       dict(id="wrong"),dict(edition="old"),{"self":"voice"}]:
            with self.assertRaises(ValueError):
                credit.checked(self.host,self.access,{**self.ref,**change},"soul","p")
        with self.assertRaises(ValueError):
            credit.checked(self.host,self.access,self.ref,"soul","p","Outside")
        self.row["projects"]=["p"]
        with self.assertRaises(ValueError):
            self.check()

    def test_changed_authorization(self):
        self.revoked=True
        with self.assertRaisesRegex(ValueError,"revoked"):
            self.check()
        self.assertIsNone(self.access.boundary.decoder)


if __name__=="__main__":
    unittest.main()
