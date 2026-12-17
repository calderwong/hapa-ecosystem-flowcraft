"""Offline checks for the two-way GitHub Pages entry and its source references."""
import json
from pathlib import Path
import unittest

import portable
import forge_board


ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / 'Hapa-Constellations'


class Pages(unittest.TestCase):
    def test_forge_board(self):
        page = (APP/'Forge-Quests.html').read_text()
        self.assertEqual(page, forge_board.render())
        cards = json.loads((APP/'Forge-Quests.json').read_text())['cards']
        self.assertEqual(page.count('<details id='), len(cards))
        self.assertIn('href="index.html#forge/soul"', page)
        app = (APP/'index.html').read_text()
        self.assertIn('Under Development</span>', app)
        self.assertIn('href="Forge-Quests.html"', app)

    def test_same_source(self):
        self.assertTrue((ROOT/'.nojekyll').is_file())
        entry = (ROOT/'index.html').read_text()
        self.assertIn("location.replace('./Hapa-Constellations/' + entry + location.search + location.hash)", entry)
        readme = (ROOT/'README.md').read_text()
        self.assertIn('('+portable.SITE+'#sky)', readme.split('## Start')[0])
        self.assertTrue((ROOT/'docs/constellations.jpg').is_file())
        node = json.loads((ROOT/'hapa-node.json').read_text())
        self.assertEqual(node['demo'], portable.SITE+'#sky')
        self.assertEqual(node['source'], 'https://github.com/'+portable.REPO)
        page = (APP/'index.html').read_text()
        link = 'id="atlas-github" href="'+node['source']+'"'
        self.assertEqual(page.count(link), 1)
        self.assertIn('aria-label="View Hapa Constellations on GitHub', page)
        self.assertIn((ROOT/'tools/journeys/sonic.js').read_text().strip(), page)
        self.assertIn((ROOT/'tools/journeys/pages.css').read_text().strip(), page)
        self.assertIn((ROOT/'tools/journeys/loading.html').read_text().strip(), page)
        self.assertIn('property="og:image" content="'+portable.ROOT+'docs/constellations.jpg"', page)

    def test_portable_content(self):
        for filename in ('index.html','ecosystem.json','Directory.md','README.md','Living-Resume.json',
                         '../Hapa-Constellations-Demos.html','../Hapa-Constellations-Quests.html'):
            portable.guard((APP/filename).read_text())
        demos = (ROOT/'Hapa-Constellations-Demos.html').read_text()
        self.assertEqual(demos, portable.demo_list(demos))
        d = json.loads((APP/'ecosystem.json').read_text())
        same = json.loads((APP/'ecosystem.json').read_text())
        self.assertEqual(portable.sky(d), same)
        rows = d['nodes'] + d['annotations'] + d['inventory']
        ids = {n['id'] for n in rows}
        self.assertEqual(len(rows), len(ids))
        host = [n for n in rows if str(n.get('githubId')) == '1477367327']
        self.assertEqual([n['visibility'] for n in host], ['public'])
        for n in rows:
            for label, url in n['receipts']:
                self.assertTrue(label)
                if url is None:
                    self.assertTrue(label.endswith((' · owner access',' · owner file')))
                elif url.startswith('#star/'):
                    self.assertIn(url[6:], ids)
                else:
                    self.assertTrue(url.startswith('https://github.com/'))

    def test_no_guessing_or_device_links(self):
        local = 'file:'+'///sample/scripts/verify-discovery.mjs'
        label = 'Script'
        row = dict(githubId='1328170781',repo='calderwong/hapa-living-resume')
        self.assertIn('github.com/'+row['repo']+'/blob/',portable.receipt(label,local,row)[1])
        for other in [None, dict(row,githubId='999'), dict(row,repo='somewhere/else')]:
            text, link = portable.receipt(label,local,other)
            self.assertIsNone(link)
            self.assertNotIn('sample',text)
        self.assertRaises(ValueError, portable.receipt, 'Unsafe', 'javascript:void(0)')
        self.assertRaises(ValueError, portable.guard, local)
        self.assertRaises(ValueError, portable.guard, 'http:'+'//localhost/sample')
        portable.guard('profile://demo/record')
        # Reading a board ID does not contact a local operator's machine.
        self.assertEqual(portable.receipt('Board · example', 'http:'+'//localhost/?project=example'),
                         ['Board · example · owner access', None])


if __name__ == '__main__':
    unittest.main()
