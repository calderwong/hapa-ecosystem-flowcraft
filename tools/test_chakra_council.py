"""Exhaustive tiny grammar with character tokens. No model load, account or private data."""
from itertools import permutations
import json
import unittest
import chakra_council as m


A=["One","node:x"]
B=["Two","node:y"]
C=["Three","node:z"]


def answers(body):
    eos=0
    tree=m.grammar(body,lambda s:list(map(ord,s)),eos)

    def visit(t,prefix):
        for k,v in t.items():
            if k==eos:
                assert v is None
                yield prefix
            else:
                yield from visit(v,prefix+chr(k))
    return set(visit(tree,""))


def prompt(lead,others=None,q="Which two tools help?"):
    lines=[dict(task=q,evidence=lead)]
    if others is not None:
        lines.append(dict(teammate_reports=[dict(who=str(i),pairs=g) for i,g in enumerate(others)]))
    return "\n".join(map(m.dump,lines))


class CouncilTest(unittest.TestCase):
    def test_missing_repeated_and_shared(self):
        self.assertEqual({"[]"},answers(prompt([A,B],[[]])))
        self.assertEqual({"[]"},answers(prompt([A],[[A]])))
        expected={"[]",m.dump([A,B]),m.dump([B,A])}
        self.assertEqual(expected,answers(prompt([A,B],[[A]])))
        self.assertEqual(expected,answers(prompt([],[[A],[B]])))

    def test_cannot_use_two_local_or_two_from_same_member(self):
        found=answers(prompt([A,B],[[C]]))
        self.assertEqual(found,{"[]",m.dump([A,C]),m.dump([B,C]),m.dump([C,A]),m.dump([C,B])})
        self.assertEqual(found,answers(prompt([C],[[A,B]])))
        self.assertEqual(answers(prompt([A],[[B],[C]])),{"[]",*(m.dump(r) for r in permutations([A,B,C],2))})

    def test_unchanged_first_speaker_and_solo(self):
        self.assertEqual(answers(prompt([A,B])),{"[]",m.dump([A]),m.dump([B]),m.dump([A,B]),m.dump([B,A])})
        self.assertEqual(answers(prompt([A],[[B]],"Which tool?")),{"[]",m.dump([A]),m.dump([B])})
        self.assertEqual(answers(prompt([])),{"[]"})


if __name__=="__main__":
    unittest.main()
