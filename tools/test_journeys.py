"""Exercise the offline composition boundary with no atlas, owners or media."""
import json
import unittest
from journeys import render, guide, JS_TAG, JS_END, CSS_TAG, primer, primer_text, PRIMER_TAG

DATA = '<script id="atlas-data" type="application/json">{"fixture": "moon"}</script>'
PAGE = """<html><head></head><body>""" + DATA + """<script>
function cluster(c,b){return 'old view'}
function port(g){return g}
function draw(route=location.hash){leaveScore();stopOrbit();}
function active(v){
 if(!v.isConnected||document.hidden)return false;
}
function changeView(){
 const oldOrigin=originBox||namedTarget(incoming);
 draw();filmWake();entryPage=incoming;
 if(calm)return;
 const map=app.querySelector('.orrery');
}
draw()</script></body>"""


class TestJourney(unittest.TestCase):
    def test_primer_and_offline_reading_share_all_chapters(self):
        book = primer()
        page = render(PAGE)
        self.assertEqual(page.count(PRIMER_TAG), 1)
        self.assertEqual(json.loads(page.split(PRIMER_TAG)[1].split('</script>')[0]), book)
        self.assertNotIn('</script', primer_text({'label': '</script><script>'}))
        self.assertEqual(page.count('if(primerReader.draw(route))return;'), 1)
        text = guide('## A first visit\n')
        for c in book['chapters']:
            self.assertIn(c['title'], text)
            self.assertLess(text.index(c['lead']),text.index(c['why']))
            self.assertLess(text.index(c['why']),text.index(c['figure']['text']))
            for name,rule in c.get('stages',[]):
                self.assertIn(name, text)
                self.assertLess(text.index(rule),text.index(c['figure']['text']))
            self.assertIn(c['agent'], text)
            self.assertIn('index.html'+c['route'], text)
        self.assertEqual({s[0] for c in book['chapters'] for s in c.get('showcases', [])} |
                         set(book['chapters'][0]['figure']['movies']), set(book['footage']))
        self.assertEqual(set(book['protocolCards']), {'CUT','BRANCH','TEACH','SHARPEN','RECORD','ALIGN'})
        self.assertNotIn('/Users/', primer_text(book))

    def test_upgrade_once(self):
        page = render(PAGE)
        self.assertEqual(render(page), page)
        for part in (DATA, JS_TAG, JS_END, CSS_TAG, 'function port(g){return g}',
                     'function breatheSky(map)', 'get sky(){return skyBreath?.director||null}', '.j-breathing #spark',
                     'return chakra.view(c,b)', 'const flight=chakra.leave(', 'chakra.enter(flight)'):
            self.assertEqual(page.count(part), 1, part)
        self.assertNotIn('old view', page)
        self.assertNotIn('src="https:', page)

    def test_ambiguous_seams_preserve_previous_input(self):
        for page in (PAGE.replace('function cluster(c,b)', 'function cluster(c)'),
                     PAGE.replace('</head>', '</head></head>'),
                     PAGE.replace('draw();filmWake();', 'draw();'),
                     render(PAGE).replace(JS_END, ''),
                     render(PAGE).replace(JS_TAG, JS_TAG+JS_TAG)):
            with self.assertRaises(ValueError):
                render(page)

    def test_repeatable_instructions(self):
        heading, tail = '# Read first\n\n', '## A first visit\n\nPrevious guidance.'
        doc = guide(heading + tail)
        self.assertEqual(guide(doc), doc)
        self.assertTrue(doc.startswith(heading) and doc.endswith(tail))
        for i in range(1, 8):
            self.assertEqual(doc.count('(index.html#cluster/'+str(i)+')'), 1)
        self.assertEqual(doc.count('(index.html#intro)'), 1)
        with self.assertRaises(ValueError):
            guide(heading)


if __name__ == '__main__':
    unittest.main()
