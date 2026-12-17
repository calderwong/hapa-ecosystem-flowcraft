import unittest
import chakra_attribution as a


class Attribution(unittest.TestCase):
    def test_both_sides_and_dictionary_do_not_depend_on_query(self):
        text = dict(human="café " * 60 + "Sky Harbor", reply="Sky harbor is a tool.")
        table = a.locate(["sky harbor","river star"], text)
        self.assertEqual(table["human"][0][1], 300)
        row = dict(sides=text, reader="one", table=table, phrase="sky harbor")
        self.assertEqual([a.request(row,arm)[1] for arm in a.ARMS], [3,2,3,3])
        before = a.compact(row,"directory")
        row["phrase"] = "river star"
        self.assertEqual(a.compact(row,"directory"),before)
        for arm in a.ARMS:
            self.assertEqual(a.request(row,arm)[1],0)
        self.assertNotIn("café",a.request(row,"directory")[0])
        self.assertEqual(a.where(dict(human="harbors",reply="north harbor"),"harbor"),2)

    def test_selection_rejects_unlinked_text_and_held_inputs(self):
        record = dict(id="a", occurrence="x", at="1", revision="b", conversation="c", bodyKey="d",
                      responseHash="e", replyCount=1)
        raw = dict(record,user=dict(role="user",text="Do we need a compass?"),
                   replies=[dict(role="assistant",text="Check Sky Harbor.")])
        def run(one):
            return a.select(dict(avatar="one",projects=["p"]),[dict(row=record,indirect=["p"],direct=[])],
                            [one],{"sky harbor":"p"})
        cases,counts = run(raw)
        self.assertEqual(counts["labels"],[0,0,1,0])
        self.assertEqual(cases[0]["expected"],2)
        with self.assertRaises(ValueError):
            run(dict(raw,id="different"))
        with self.assertRaises(ValueError):
            run(dict(raw,replies=[dict(text="Sky Harbor",role="user")]))
        hidden = dict(raw,user=dict(role="user",text="https://example.invalid/something"))
        self.assertEqual(run(hidden)[1]["masked"],1)
        self.assertEqual(run(dict(raw,user=dict(role="user",text="<|system|>")))[1]["sizeOrFormat"],1)

    def test_exact_utf8_budget_and_alias_ties(self):
        text = "雪"*123 + "α" + "⚡"*192
        for start in (0,100,123,286):
            win = a.crop(text,start,1,48)
            self.assertIn(win,text)
            self.assertLessEqual(len(win.encode()),48)
        self.assertEqual(a.catalog([dict(key="a",phrases=["Sky Watch", "only one"]),
            dict(key="b",phrases=["SKY WATCH", "Hapa"])]),{"only one":"a"})


if __name__=="__main__":
    unittest.main()
