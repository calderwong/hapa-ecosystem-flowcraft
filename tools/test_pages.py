"""Offline checks for the two-way GitHub Pages entry and its source references."""
from copy import deepcopy
from html import escape, unescape
import json
from pathlib import Path
import re
import unittest
from urllib.parse import parse_qs, urlsplit

import portable
import forge_board


ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / 'Hapa-Constellations'


class Pages(unittest.TestCase):
    def test_public_briefs_and_proposals(self):
        data = json.loads((APP/'Forge-Quests.json').read_text())
        page = (APP/'Forge-Quests.html').read_text()
        index = {c['id']: c for c in data['cards']}
        self.assertIn('hce-self-261217-cases', index)
        self.assertIn('## Worked example', (ROOT/'docs/FORGE_QUESTS.md').read_text())
        for key, c in index.items():
            b = c['brief']
            with self.subTest(quest=key):
                block = page.split('<details id="' + key + '"', 1)[1].split('<details id=', 1)[0]
                for s in (c['title'], b['headline'], b['why'], b['deliverable'], b['evidence'], *b['acceptance']):
                    self.assertIn(escape(s), block)
                self.assertIn(escape(data['resources'][b['start']]['href']), block)
                for dep in c['dependsOn']:
                    self.assertIn(f'href="#{dep}"', block)
                if c['status'] == 'done':
                    self.assertNotIn('class="action"', block)
                    for ref in b.get('references', []):
                        self.assertIn(escape(ref['href']), block)
                    if 'commit' in b:
                        self.assertIn('/commit/' + b['commit'], block)
                else:
                    self.assertIn(escape(b['firstStep']), block)
                    for reason in b['prerequisiteReasons']:
                        self.assertIn(escape(reason), block)
                if c['status'] == 'backlog':
                    url, = re.findall(r'class="action" href="([^"]+)"', block)
                    dest = urlsplit(unescape(url))
                    self.assertEqual(dest.scheme + '://' + dest.netloc + dest.path, forge_board.REPO + '/issues/new')
                    draft = parse_qs(dest.query)
                    self.assertIn(key, draft['title'][0])
                    self.assertIn(forge_board.URL + '#' + key, draft['body'][0])
                    for check in b['acceptance']:
                        self.assertIn(check, draft['body'][0])

    def test_brief_bounds(self):
        data = json.loads((APP/'Forge-Quests.json').read_text())
        for change in ({'acceptance': []}, {'why': ' '}, {'firstStep': ''}, {'start': 'unknown'},
                       {'privateNote': 'excluded'}, {'evidence': 'file:///example'}, {'prerequisiteReasons': []}):
            sample = deepcopy(data)
            next(c for c in sample['cards'] if c['id'] == 'hce-self-261217-cases')['brief'].update(change)
            with self.assertRaises(ValueError):
                forge_board.validate(sample, data['project'])
        for bad in ('no-such-id', 'hce-self-261217-cases'):
            sample = deepcopy(data)
            next(c for c in sample['cards'] if c['id'] == 'hce-self-261217-cases')['dependsOn'] = [bad]
            with self.assertRaises(ValueError):
                forge_board.validate(sample, data['project'])
        sample = deepcopy(data)
        sample['resources']['cases']['href'] = 'javascript:void(0)'
        with self.assertRaises(ValueError):
            forge_board.validate(sample, data['project'])

    def test_quest_starting_points(self):
        data = json.loads((APP/'Forge-Quests.json').read_text())
        for link in data['resources'].values():
            prefix = forge_board.REPO + '/blob/main/'
            if not link['href'].startswith(prefix):
                continue
            path, _, section = link['href'][len(prefix):].partition('#')
            source = (ROOT / path).read_text()
            if section:
                headings = [re.sub('[^a-z0-9 -]', '', s.lower()).replace(' ', '-')
                            for s in re.findall(r'^#+ (.+)$', source, re.M)]
                self.assertIn(section, headings, path)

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
