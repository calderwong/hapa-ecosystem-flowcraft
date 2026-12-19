"""Transport invariants. Test damage in memory without editing the current edition."""
from pathlib import Path
import gzip
import json
import unittest
import delivery as d


class Delivery(unittest.TestCase):
    def test_roundtrip(self):
        folder = Path(__file__).resolve().parents[1]/'Hapa-Constellations'
        page = (folder/'index.html').read_text()
        self.assertIn(d.MARK+'{',page)
        original = d.expand(page,folder)
        again,members = d.split(original)
        self.assertEqual(page==again,True)
        self.assertFalse(list(d.changes(folder,members)))
        self.assertEqual(sum(k.startswith('Blocks/') for k in members),5)
        refs = json.JSONDecoder().raw_decode(page.split('const sheetBlocks=')[1])[0]
        sheet = json.loads(d.inflate(d.materialize(refs['sheet'],folder,None)))
        self.assertNotIn('founder-record',sheet['layout'])
        self.assertNotIn('index.html',sheet['records'])
        self.assertNotIn('items',sheet['records']['public-media-catalog.json'])
        self.assertNotIn('conversations',sheet['records']['contributions.json'])
        archive = json.loads((folder/'Living-Resume.json').read_bytes())['records']
        for key in ('exchanges','sentWords','replyWords'):
            n = archive['contributions.json']['conversations']['totals'][key]
            self.assertNotIn(format(n,','),sheet['layout'])
        self.assertEqual(sheet['profileDigest'],d.sha(archive['index.html'].encode()))
        titles = json.loads(gzip.decompress(d.materialize(refs['catalog'],folder,None)))
        rows = archive['public-media-catalog.json']['items']
        self.assertEqual([t['id'] for t in titles['items']],[r['id'] for r in rows])
        for key in ('skills','capabilities'):
            def labels(items):
                return [[x['label'] for x in row.get(key,[])] for row in items]
            self.assertEqual(labels(titles['items']),labels(rows))
        bad = next(k for k in members if k.endswith('.mp4'))
        with self.assertRaisesRegex(ValueError,'changed assets'):
            d.expand(page,folder,{bad:b'changed'})
        self.assertLess(len(d.compressed(page.encode())),3_000_000)

    def test_reject_changed_identity_or_envelope(self):
        # Cross a CSS chunk boundary and require a canonical data-only file.
        ref,body=d.envelope(b'a'*55555)
        key='Blocks/'+ref['block']+'.css'
        for tampered in (body+b'body{}',body.replace(b'--b0',b'--b3'),body[:-11]):
            with self.assertRaises(ValueError):
                d.materialize(ref,None,{key:tampered})
        for change in [dict(size=0),dict(block='../bad'),dict(integrity='bad')]:
            with self.assertRaises(ValueError):
                d.materialize(dict(ref,**change),None,{key:body})
        with self.assertRaises(ValueError):
            d.inflate(d.compressed(b'valid')+b'unexpected trailing bytes')
