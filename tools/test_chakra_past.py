"""Synthetic controls for temporal selection and query compression."""
from datetime import datetime,timezone,timedelta
from types import SimpleNamespace
import unittest

import chakra_past as past
import chakra_shelf as shelf


class Postings:
    def __init__(self,values):
        self.values=values

    def find(self,t):
        return iter(self.values.get(t,()))


class PastTest(unittest.TestCase):
    def test_only_earlier_human_postings_affect_weights_and_selection(self):
        history=[0,1,2,3]
        base=Postings({"a":[(0,1),(1,1)],"b":[(1,1),(3,1)]})
        mixed=Postings({"a":[(0,1),(1,13),(2,14),(404,1)],"b":[(1,3),(3,1)],
                        "future":[(4,1),(5,1),(6,1)]})
        result=list(past.search(["a","b","future"],history,mixed))
        self.assertEqual(result,list(past.search(["a","b"],history,base)))
        self.assertEqual(result[1][1],[1,3,0])
        self.assertEqual(result[0][1],[3,2,1,0])
        self.assertTrue(all(not found for _,found,_ in list(
                past.search(["absent"],history,base))[1:]))
        for limit in past.LIMITS:
            terms={"é"*i:2 for i in range(1,80)}
            keys,cost=past.quantize(terms,limit)
            self.assertLessEqual(cost,limit)
            self.assertEqual(len(" ".join(keys).encode()),cost)

    def test_reject_future_near_time_or_repeated_question_as_answer(self):
        stamp=datetime(2025,2,1,tzinfo=timezone.utc)
        f=SimpleNamespace(find=SimpleNamespace(tokens=str.split))
        q=dict(id="q",occurrence="query",revision="v",conversation="thread",bodyKey="a")
        p=dict(id="q",revision="v",user={"role":"user","text":"PINE PINNED"})
        prev=dict(q,occurrence="query2",at=(stamp-past.GAP).isoformat(),
                  bodyKey="b",timeBasis="source")
        def check(changes):
            a=[(stamp,{"row":q},[(1,dict(prev,**changes))],True)]
            return past.evaluate(f,a,[p],Postings({"PINE":[(1,1)]}),shelf)
        self.assertEqual(check({})[0][3]["full"][:2],(1,True))
        for bad in (dict(bodyKey="a"),dict(occurrence="query"),dict(timeBasis="interval"),
                    dict(at=(stamp-past.GAP+timedelta(seconds=1)).isoformat())):
            with self.assertRaisesRegex(ValueError,"history_leak"):
                check(bad)

    def test_paired_losses_are_retained_even_when_totals_tie(self):
        dt=datetime(2024,1,1,tzinfo=timezone.utc)
        scores=lambda a,b:{k:(a if k=="full" else b,True,9) for k in past.FORMATS}
        a=past.summary([(dt,12,True,scores(3,None)),(dt,18,True,scores(None,2)),
                        (dt,20,False,scores(None,None))])
        self.assertEqual(a["methods"]["16"]["top3"],a["methods"]["full"]["top3"])
        self.assertEqual(a["methods"]["16"]["lost"],1)
        self.assertEqual(a["methods"]["16"]["gained"],1)
        self.assertEqual(a["controls"],1)
        self.assertEqual(a["methods"]["16"]["quiet"],0)

    def test_deterministic_assignment_time_split_and_first_inputs(self):
        def make(n,day,body,thread,pos,clock="source"):
            return dict(id=str(n),occurrence=str(n),timeBasis=clock,position=pos,words=13,
                        at=(datetime(2025,2,1,tzinfo=timezone.utc)+timedelta(days=day)).isoformat(),
                        inputKind="text",bodyKey=body,conversation=thread)
        def partition(held):
            return [str(i) for i in range(250)
                    if (int(shelf.digest(["partition",str(i)])[:8],16)%3==0)==held]
        archive,asked=partition(False),partition(True)
        rows=[make(i,i,x,"t"+str(i),0) for i,x in enumerate(archive[:13])]
        rows.extend([make(20,13,asked[0],"t0",1),make(21,14,asked[1],"c",0),
                     make(22,15,asked[0],"other",0),make(23,16,asked[2],"late",0,"interval"),
                     make(24,17,asked[3],"undated",0,"undated")])
        api=SimpleNamespace(find=SimpleNamespace(rules=SimpleNamespace(practice=bool),
                            select_tags=lambda r,area:area=="Mind"))
        links=[dict(row=r,via="practice") for r in rows]
        chosen,counts=past.deck(api,{"rows":rows},{"inputs":len(rows),"name":"Mind"},shelf,links)
        self.assertEqual([v[1]["row"]["id"] for v in chosen],["20","21"])
        self.assertEqual(counts["queryPool"],2)
        self.assertEqual(len(chosen[0][2]),13)
        self.assertTrue(chosen[0][-1])
        self.assertFalse(chosen[1][-1])


if __name__=="__main__":
    unittest.main()
