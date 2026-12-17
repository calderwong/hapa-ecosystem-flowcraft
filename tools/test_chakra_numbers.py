import unittest
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

spec = spec_from_file_location("numbers_reader", Path(__file__).with_name("chakra_numbers.py"))
reader = module_from_spec(spec)
spec.loader.exec_module(reader)


class NumberGrammar(unittest.TestCase):
    def setUp(self):
        self.root = reader.numbers(["x", "xy", 'an"id'], lambda s: list(s.encode()), 901)

    def accepts(self, text):
        node = self.root
        for token in text.encode():
            if token not in node:
                return False
            node = node[token]
        return 901 in node

    def test_visible_ids_and_every_integer_regardless_of_evidence(self):
        for n in [0, 1, 9, 10, 34567890, 999999999999]:
            self.assertTrue(self.accepts('["x",'+str(n)+',0]'))
        for good in ['[]', '["xy",101,546724]', r'["an\"id",0,11233]']:
            self.assertTrue(self.accepts(good))

    def test_invalid_ids_numbers_and_decorations(self):
        for bad in ['', '[0]', '["x",1]', '["z",1,2]', '["x",01,2]', '["x",2,01]',
                    '["xy",1,2,3]', '["x",10,1000000000000]', '["x",-1,2]', '[] more']:
            self.assertFalse(self.accepts(bad), bad)

    def test_never_reads_the_answer(self):
        body = '{"evidence":[["x","Name","sample count 20"],["xy","Other","unknown"]]}'
        self.assertEqual(reader.visible(body), ["x", "xy"])
        self.assertEqual(reader.visible(body.replace("count 20", "count 0")), reader.visible(body))
        self.assertEqual(reader.visible('{"evidence":[]}'), [])


if __name__ == "__main__":
    unittest.main()
