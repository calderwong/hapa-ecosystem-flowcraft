"""Run against a reviewed Second Brain checkout, using a disposable SQLite fixture only."""
import argparse
import copy
from pathlib import Path
import json
import sqlite3
import tempfile
import unittest

import chakra_owner as bridge

# Explicit integration tests are skipped on machines without the two owner inputs.
OWNER = None
PLAN = None


class OwnerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not OWNER or not PLAN:
            raise unittest.SkipTest('supply --owner and --plan for the native adapter fixture')
        cls.m = bridge.load_owner(OWNER)
        cls.v, cls.pin = bridge.plan(PLAN)

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        here = Path(self.tmp.name)
        self.write = here / "author"
        self.read = here / "reader"
        self.db = here / "disposable.db"
        c = sqlite3.connect(self.db)
        c.execute("CREATE TABLE agent_notes(note_id TEXT PRIMARY KEY,target_type TEXT,target_id TEXT,"
                  "agent_name TEXT,note_type TEXT,body_md TEXT,confidence REAL,provenance_json TEXT,created_at TEXT)")
        c.commit()
        c.close()
        self.s = self.v["identities"][0]
        for folder in (self.read, self.write):
            folder.mkdir(mode=0o700)
            for s in self.v["identities"]:
                unknown = {"status": "not_applicable", "reason": "test"}
                b = dict(contract=self.m.ACCESS, epoch="v1", trust_domain_id="fixture",
                         principal_id="test",human_principal_id="fixture-owner",
                         acting_avatar_id=s["avatar"],actor_instance_id="fixture",
                         write_avatar_ids=[s["avatar"]] if folder == self.write else [],
                         canon_write_avatar_ids=[], private_read_avatar_ids=[],excluded_namespace_ids=[],
                         excluded_record_ids=[],view=dict(mode="author",project_id=None,match_id=None,role=None),
                         producer=dict(origin="imported",model_profile=unknown,worker=unknown,tool=unknown,
                                       harness=unknown,executor_node=unknown),max_namespace_bytes=32*1024**2)
                path = folder / (s["id"]+".json")
                path.write_text(json.dumps(b))
                path.chmod(0o600)

    def perform(self, action, value=None):
        return bridge.operate(self.m,self.db,self.read if action=="verify" else self.write,value or self.v,action)

    def test_register_read_replay(self):
        self.assertTrue(all(x["status"]=="new" for x in self.perform("preview")))
        self.assertTrue(all(x["status"]=="new" for x in self.perform("preview")))
        done = self.perform("register")
        self.assertEqual(len(done),7)
        self.assertEqual({r["avatar"] for r in done},{s["avatar"] for s in self.v["identities"]})
        self.assertEqual(len({x["watermark"]["digest"] for x in done}),7)
        self.assertTrue(all(x["status"]=="registered" and not x["shared"] for x in done))
        self.assertEqual(self.perform("verify"),self.perform("register"))
        self.assertTrue(all(x["watermark"]["sequence"]==1 for x in self.perform("verify")))

    def test_resume_after_one_provision(self):
        b=bridge.binding(self.m,self.write,self.s,True)
        self.m.run("provision",bridge.namespace_request(self.s),b,self.db,apply=True)
        self.assertEqual("empty",self.perform("preview")[0]["status"])
        self.assertEqual(7,len(self.perform("register")))
        self.assertTrue(all(x["status"]=="verified" for x in self.perform("verify")))

    def test_tamper_or_mismatched_edition(self):
        self.perform("register")
        v=copy.deepcopy(self.v)
        v["identities"][-1]["title"]="New"
        with self.assertRaisesRegex(ValueError,"owner_record_mismatch"):
            self.perform("register",v)
        v["identities"][-1]["revision"]="0"*64
        with self.assertRaisesRegex(ValueError,"owner_revision_requires_review"):
            self.perform("register",v)
        self.assertEqual(7,len(self.perform("verify")))

    def test_wrong_identity_and_host_permissions(self):
        s=self.v["identities"][-1]
        path=self.write/(s["id"]+".json")
        path.chmod(0o644)
        with self.assertRaises(Exception):
            self.perform("register")
        path.chmod(0o600)
        b=json.loads(path.read_text())
        b["write_avatar_ids"]=sorted([s["avatar"],self.s["avatar"]])
        path.write_text(json.dumps(b))
        with self.assertRaisesRegex(ValueError,"incorrect_self_binding"):
            self.perform("register")
        b["write_avatar_ids"]=[s["avatar"]]
        path.write_text(json.dumps(b))
        self.assertTrue(all(x["status"]=="new" for x in self.perform("preview")))

    def test_cross_self_revocation_and_ungranted_write(self):
        self.perform("register")
        b=bridge.binding(self.m,self.read,self.s)
        other=self.v["identities"][-1]
        r=self.m.run("mount",dict(namespace_id=other["namespace"],after_sequence=0,limit=1),b,self.db)
        self.assertEqual(r["records"],[])
        self.assertEqual(r["omitted_candidates"],1)
        with self.assertRaises(self.m.CharacterError):
            self.m.run("provision",bridge.namespace_request(other),b,self.db,apply=True)
        with self.assertRaises(self.m.CharacterError):
            self.m.run("lookup",dict(namespace_id=other["namespace"],operation_id="hapa.chakra.source.v1."+other["revision"]),b,self.db)
        b["excluded_namespace_ids"] = [self.s["namespace"]]
        with self.assertRaises(self.m.CharacterError):
            bridge.read_index(self.m,self.db,b,self.s,self.v["edition"])

    def test_later_head_does_not_validate_a_stale_receipt(self):
        self.perform("register")
        b=bridge.binding(self.m,self.write,self.s,True)
        _,head=bridge.read_index(self.m,self.db,b,self.s,self.v["edition"])
        seed=bridge.seed(self.s,self.v["edition"],head)
        seed.update(record_id="change",operation_id="test-change",content={"instruction":"fixture is data"})
        self.m.run("append",seed,b,self.db,apply=True)
        with self.assertRaisesRegex(ValueError,"newer_owner_head"):
            self.perform("verify")

    def test_dry_run_does_not_create_missing_owner(self):
        self.db=self.db.parent/"absent.db"
        with self.assertRaises(self.m.CharacterError):
            self.perform("preview")
        self.assertFalse(self.db.exists())


if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--owner",type=Path,required=True)
    p.add_argument("--plan",type=Path,required=True)
    args=p.parse_args()
    OWNER,PLAN=args.owner,args.plan
    unittest.main(argv=["test_chakra_owner"],verbosity=2)
