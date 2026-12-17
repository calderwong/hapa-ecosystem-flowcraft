import json
import unittest

from chakra_choices import options, grammar, base


def possible(message):
    tree = grammar(json.dumps(message), list, None)
    def walk(node, prefix):
        if None in node:
            yield json.loads(prefix)
        for k, branch in node.items():
            if k is not None:
                yield from walk(branch, prefix + k)
    return list(walk(tree, ''))


class SelectionTests(unittest.TestCase):
    def test_solo_grammar(self):
        self.assertEqual(possible({"task": "Pick one", "evidence": []}), [[]])
        first = ["id1", "漢"]
        frames = possible({"task": "Pick one", "evidence": [first, first]})
        self.assertCountEqual(frames, [[], [first]])

    def test_relay(self):
        a, b = ["a", "A"], ["b", "B"]
        visible = {"task": "Which two tools work?", "evidence": [a],
                   "teammate_reports": [{"who": "world", "pairs": [b]}]}
        self.assertCountEqual(possible(visible), [[], [a], [b], [a, b], [b, a]])
        self.assertEqual(base.note(json.dumps([a, b]), json.dumps(visible)), [a])
        visible["teammate_reports"] = []
        self.assertCountEqual(possible(visible), [[], [a]])

    def test_policy_distractors(self):
        x = ["id", "green", 2, 4, "guest", False, False, "unavailable"]
        self.assertCountEqual(possible({"character": "blue", "records": [x]}), [[], [["id", "unavailable"]]])

    def test_size(self):
        with self.assertRaises(ValueError):
            options(json.dumps({"task": "Which two tools exist?", "evidence": [[str(i), "name"] for i in range(97)]}))
