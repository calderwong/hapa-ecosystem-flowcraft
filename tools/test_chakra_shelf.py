import copy
from types import SimpleNamespace
import unittest

import chakra_shelf as shelf


def fixture():
    def row(h, at, tags=(), direct=(), indirect=(), text=True):
        return dict(occurrence="event-"+h, id=h, revision="r1",
                    at=("2024-01-%02dT12:00:00+00:00" % at) if at else None,
                    timeBasis="source" if at else "undated", conversation="thread",
                    inputKind="text" if text else "other", projects=direct, replyProjects=indirect,
                    paired=True, replyCount=1, tags=tags)
    rows = [row("replied", 7, (), (), ["aa"], False),
            row("later", 5, ["practice"], ["aa"], ["aa", "bb"]),
            row("unknown", None, ["context"]),
            row("other", 1, ["other"], ["unrelated"]),
            row("earliest", 2, (), ["aa", "bb"]), row("tied", 7, ["practice"])]
    index = dict(edition="a1", catalog=["aa","bb"], rows=rows)
    def resolve(cfg,idx,ids,**options):
        assert options == dict(replies=False,notes=False)
        packets = [dict(next(r for r in rows if r["id"]==key),edition=idx["edition"],
                        user=dict(role="user",text="private")) for key in ids]
        return dict(turns=packets) if len(packets)>1 else packets[0]
    api = SimpleNamespace(find=SimpleNamespace(
        rules=SimpleNamespace(practice=lambda tags: "practice" in tags),
        select_tags=lambda r,area: [t for t in r["tags"] if t!="other" and area=="Soul"]),
        resolve_many=resolve)
    return [api, {}, index, {"hash":"example"}, dict(id="soul",name="Soul",
            inputs=2,projects=["aa","bb"]), "watermark"]


class ShelfTest(unittest.TestCase):
    def test_disjoint_membership_order_and_public_counts(self):
        f = fixture()
        first = shelf.shelf(*f,limit=2,prove=True)
        self.assertEqual(first["paths"],dict(practice=2,context=1,inputProject=1,replyProject=1))
        self.assertEqual((first["total"],first["nonText"],first["undated"]),(5,1,1))
        self.assertEqual((first["humanProjectLinks"],first["replyProjectLinks"]),(3,2))
        self.assertNotIn("matches",first)
        self.assertNotIn("private",str(first))
        self.assertEqual(first["verifiedOriginals"],2)
        items=[]
        cursor=None
        for size in [1,3,3]:
            page=shelf.shelf(*f,limit=size,cursor=cursor,private=True)
            self.assertNotIn("private",str(page))
            self.assertEqual(page["offset"],len(items))
            items.extend(page["matches"])
            cursor=page["next"]
        self.assertIsNone(cursor)
        self.assertEqual([x["locator"]["id"] for x in items],
                         ["earliest","later","replied","tied","unknown"])
        self.assertNotIn("project",items[1]["locator"])
        self.assertEqual(items[1]["replyOnly"],["bb"])
        self.assertEqual(items[2]["locator"]["project"],"aa")
        a,b=[shelf.shelf(*f,limit=k,walk=True) for k in (1,24)]
        self.assertEqual((a["checked"],b["pages"]),(5,1))
        self.assertEqual(a["ordered"],b["ordered"])

    def test_reject_stale_owner_activity_membership_self_and_position(self):
        f=fixture()
        cursor=shelf.shelf(*f,limit=2)["next"]
        for change in ("identity","owner","generation","edition","routing","revision","dangling"):
            v=copy.deepcopy(f)
            if change=="identity":
                v[4]["id"]="world"
            elif change=="owner":
                v[5]="unknown"
            elif change=="generation":
                v[3]["hash"]="new"
            elif change=="edition":
                v[2]["edition"]="b"
            elif change=="routing":
                v[2]["rows"][0]["replyProjects"]=["bb"]
            elif change=="revision":
                v[2]["rows"][0]["revision"]="r2"
            else:
                v[2]["rows"][3]["aliases"]=["earliest"]
            with self.assertRaises(ValueError):
                shelf.shelf(*v,limit=1,cursor=cursor)
        for args in (dict(limit=0), dict(limit=25,prove=True), dict(limit=100,walk=True,private=True),
                     dict(limit=1,cursor=cursor.replace(".2.",".3.")),dict(limit=1,cursor="")):
            with self.assertRaises(ValueError):
                shelf.shelf(*f,**args)

    def test_exact_prior_is_closed_to_other_threads_ties_future_and_changed_locators(self):
        f=fixture()
        rows=f[2]["rows"]
        f[0].find.get=lambda index,label:next(r for r in index["rows"] if r["id"]==label)
        for i,r in enumerate(rows):
            r["position"]=i
        first=shelf.shelf(*f,limit=10,private=True)["matches"]
        a=first[-2]["locator"]
        call=lambda ref:shelf.prior(f[0],f[1],f[2],f[4],f[5],ref=ref,limit=4,prove=True)
        self.assertEqual(call(a)["verifiedOriginals"],1)
        self.assertEqual(call(first[0]["locator"])["status"],"no-earlier-activity")
        for bad in (dict(a,revision="new"),dict(a,self="other"),dict(a,project="wrong"),
                    dict(a,ownerHead="v2"),dict(a,edition="v3"),first[-1]["locator"],
                    dict(id=a["id"],revision=a["revision"])):
            with self.assertRaises(ValueError):
                call(bad)
        for field,other in [("conversation","elsewhere"),("timeBasis","interval"),
                            ("position",6),("at",rows[-1]["at"]),("at","2024-01-10T00:00:00+00:00")]:
            orig=rows[1][field]
            rows[1][field]=other
            self.assertEqual(call(a)["total"],0)
            rows[1][field]=orig

    def test_original_reopened_and_any_change_is_refused(self):
        f=fixture()
        raw=f[0].resolve_many
        def changed(*args,**kw):
            return dict(raw(*args,**kw),revision="r2")
        f[0].resolve_many=changed
        with self.assertRaisesRegex(ValueError,"changed_record"):
            shelf.shelf(*f,limit=1,prove=True)
        f[2]["rows"][0]["occurrence"]="event-earliest"
        with self.assertRaisesRegex(ValueError,"ambiguous_source_identity"):
            shelf.shelf(*f,limit=2)


if __name__=="__main__":
    unittest.main()
