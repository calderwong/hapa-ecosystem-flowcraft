"""Exercise the offline composition boundary with no atlas, owners or media."""
import unittest
from journeys import render, guide, JS_TAG, JS_END, CSS_TAG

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
