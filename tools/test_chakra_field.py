import json
import unittest

import chakra_field as q


class FieldProof(unittest.TestCase):
    def test_trace(self):
        self.assertEqual(q.RUNTIME, "de4c675a98324b9057de163c899d74fdaa9fa8ac41f24aa2007cc57442806db6")
        items = [["node:a", "One", "Test 火"], ["project:b", "Two", "Test 💙"]]
        first = q.dump({"evidence": [items[0]]})
        more = q.dump({"records": [items[1]]})
        body = first + "\n" + more
        reply = "[node:a] Words by the model. [node:not-a-record] [node:a] [project:b]"
        sent = q.send(body, "soul", reply, 512)
        self.assertEqual(json.loads(sent), {"specialist": "soul", "records": items})
        self.assertEqual(q.send(body, "soul", reply, 0), "")
        self.assertEqual(q.send(body, "soul", "[node:w]", 500), "")
        self.assertEqual(q.send(body, "soul", reply, len(sent.encode()) * 2), sent)
        self.assertLess(len(q.send(body, "soul", reply, len(sent.encode()) * 2 - 1)), len(sent))

    def test_references_match_the_visible_packet(self):
        body = q.dump({"evidence": [{"commonPrefix": "Song ", "records": [
            ["node:a", "one", "First", "hidden"],
            ["node:b", "two", "Next"]
        ]}, ["node:c", "three", "Last"]]})
        self.assertEqual(q.sources(body)["node:a"], ["node:a", "Song one", "First"])
        response = "[node:c] [node:a] [node:b]"
        records = json.loads(q.send(body, "mind", response, 1000))["records"]
        self.assertEqual([v[0] for v in records], ["node:c", "node:a"])
        self.assertEqual(len(records[1]), 3)


if __name__ == "__main__":
    unittest.main()
