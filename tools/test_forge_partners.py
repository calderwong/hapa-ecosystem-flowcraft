"""Coverage control using fictional records. No local inputs."""
import unittest
import forge_partners as B


def pool(values):
    return [dict(row=dict(id=n,conversation=n,occurrence=n),inputProjects=[],replyProjects=[],skills=[],
                 score=100-i,lanes=dict(human=2)) for i,n in enumerate(values)]


class PartnerTest(unittest.TestCase):
    def test_preserve_every_unique_and_strongest_across_overlap_patterns(self):
        for overlap in range(4):
            lead=pool("abcdef")
            other=pool("abc"[:overlap]+"uvwxyz"[overlap:])
            y=B.score(lead,other,{"d","c"},{"u"})
            self.assertEqual(y["lost"],0)
            self.assertEqual(y["independentRepeated"],overlap)
            self.assertEqual(y["widenRepeated"],min(1,overlap))
            self.assertEqual(y["widenLinked"],1)

    def test_distinct_is_not_linked(self):
        y=B.score(pool("abc"),pool("abcdef"),set(),{"e"})
        self.assertEqual((y["newLinked"],y["newOther"],y["recovered"]),(1,1,1))
        z=B.score(pool("abc"),pool("abcdef"),{"g"},{"e"})
        self.assertEqual((z["newLinked"],z["newOther"],z["recovered"]),(0,2,0))
        self.assertEqual(B.score([],[],set(),set())["widenSelected"],0)

    def test_order_and_primary(self):
        self.assertEqual(B.partner("example","a","abmn"),B.partner("example","a","nmba"))
        self.assertNotEqual(B.partner("example","m","mn"),"m")
