"""Synthetic checks for identity masking, counterfactuals and cost accounting."""
from pathlib import Path
import tempfile
import unittest
import json

import forge_decisions as F


class Decisions(unittest.TestCase):
    def setUp(self):
        self.s = dict(id="soul",avatar="test",name="Soul",title="Witness",namespace="test:soul",projects=[])

    def test_counterfactuals_have_distinct_truths_identical_first_reads(self):
        for i in range(7):
            for n in (2,4,6,8):
                q,a,expected,_ = F.sheet(i,n)
                q2,b,other,_ = F.sheet(i,n+1)
                self.assertEqual(q,q2)
                self.assertEqual(len(a),len(b))
                self.assertNotEqual(expected,other)
                for strategy in F.READS:
                    ra,rb = [F.context(self.s,q,text,strategy) for text in (a,b)]
                    identical = (strategy=="excerpt" or strategy=="cues" and n in (4,8)
                                 or strategy=="tail" and n==8)
                    self.assertEqual(ra[0]==rb[0],identical)
                    for text,(view,obs) in zip((a,b),(ra,rb)):
                        self.assertEqual(set(view)-{"task","role","spans","evidence","extraFrame"},set())
                        self.assertEqual(bool(obs["extra"]),"extraFrame" in view)
                        self.assertLessEqual(obs["packed"],4096 if strategy=="full" else 1536)
                        self.assertLessEqual(obs["extra"],1024)
                        spans=view["spans"]+([view["extraFrame"]] if "extraFrame" in view else [])
                        for start,length,shown in spans:
                            self.assertEqual(length,len(text))
                            self.assertEqual(text[start:start+len(shown)],shown)

    def test_all_costs_and_impossible_case_ceiling(self):
        def row(truth,call):
            return {"truth":truth,"attempts":{"p":dict(call=call,extra=1024)}}
        rows=[row("a",0),row("b",0),row(None,0),row("b",1),row(None,1)]
        calls=[dict(answer=a,input=1,output=2,bytes=10) for a in ("a",None)]
        self.assertEqual(F.summarize(rows,calls,"p"),dict(right=2,held=1,missed=1,wrong=1,excess=1,distinct=2,
           policy="p",cases=5,input=5,output=10,body=50,lookups=5,lookupBytes=5120,ceiling=2,holdCases=2))

    def test_receipts_cannot_disappear_or_be_changed(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/"fixture"
            row=dict(runtime=F.RUNTIME,key="id")
            serialized=json.dumps(dict(row,seal=F.M.key(row)))+"\n"
            path.write_text(serialized)
            self.assertEqual(F.observations(path),{"id":row})
            for broken in (serialized*2,serialized.rstrip(),serialized.replace("id","changed")):
                path.write_text(broken)
                with self.assertRaises(ValueError):F.observations(path)

    def test_recorded_answers_bind_to_visible_text_and_count_each_use(self):
        source=Path(__file__).parent/"journeys/chakra-decisions.json"
        data=json.loads(source.read_bytes())
        self.assertEqual((data["cases"],data["requests"]),(70,229))
        self.assertEqual(data["totals"],[F.summarize(data["rows"],data["calls"],p) for p in F.READS])
        seen=set()
        for row in data["rows"]:
            text="\n".join(data["lines"][i] for i in row["lines"])
            self.assertEqual(F.R.digest(text),row["source"])
            for i,item in enumerate(F.THINGS):
                if row["task"]==F.sheet(i,F.KINDS.index(row["kind"]))[0]:
                    break
            else:
                self.fail("Unknown source")
            q,original,expected,_=F.sheet(i,F.KINDS.index(row["kind"]))
            self.assertEqual((text,row["truth"]),(original,expected))
            for policy in F.READS:
                call=row["attempts"][policy]["call"]
                seen.add(call)
                entry=data["calls"][call]
                view=dict(task=q,role=row["role"],evidence=[[str(n+1),p] for n,p in enumerate(F.PALETTE)],spans=[])
                spans=[[a,len(text),text[a:a+b]] for a,b in entry["spans"]]
                if row["attempts"][policy]["extra"]:
                    extra=spans.pop()
                    view["spans"]=spans
                    view["extraFrame"]=extra
                else:
                    view["spans"]=spans
                body=F.R.wire(view)
                req = dict(method=F.M.METHOD,model=F.M.MODEL,edition=data["edition"],temperature=0,
                           tokenCeiling=10240,outputLimit=112,cap=4096,system=F.SYSTEM,
                           parts=[dict(who=row["who"],bytes=len(body.encode()),body=body)])
                self.assertEqual(entry["key"],F.M.key(req))
        self.assertEqual(len(seen),len(data["calls"]))


if __name__=="__main__":
    unittest.main()
