"""Reconcile numeric counts against the published edition. Never emit a source row."""
import argparse
import collections
import gzip
import hashlib
import io
import json
from pathlib import Path
import re

import skill_activity as sa

NAME = 'project-roles.json'
SCHEMA = 'hapa.project-skill-roles/1'
ROLES = ('q', 'd', 'r')


def verify(activity, doc):
    sa.obj(doc, {'schema', 'edition', 'projects'})
    sa.need(doc['schema'] == SCHEMA and doc['edition'] == activity['edition'])
    for key, links in sa.obj(doc['projects'], activity['projects']).items():
        expected = activity['projects'][key]['links']
        for pair, values in sa.obj(links, expected).items():
            limits = activity['skills'][pair]['roles']
            sa.need(sum(sa.count(v) for v in sa.obj(values, ROLES).values()) == expected[pair])
            sa.need(all(v <= limits[k] for k, v in values.items()))
    return doc


def load(art, activity):
    path = art / NAME
    if activity is None or not path.exists():
        return None
    sa.need(not path.is_symlink() and path.stat().st_size <= 2**20)
    doc = json.loads(path.read_bytes())
    # A new cut can be read without attributing old project counts to it.
    if doc.get('edition') != activity['edition']:
        return None
    return verify(activity, doc)


def aggregate(activity, index):
    sa.need(index['edition'] == activity['edition'])
    sa.need(set(index['catalog']) == set(activity['projects']))
    totals = collections.Counter()
    links = {key: {pair: dict.fromkeys(ROLES, 0) for pair in p['links']}
             for key, p in activity['projects'].items()}
    text = 0
    for row in index['rows']:
        if row['inputKind'] != 'text':
            continue
        text += 1
        projects = set(row['projects'])
        sa.need(projects <= links.keys())
        seen = set()
        for tag in row['tags']:
            if tag[0] in 'CX':
                continue
            parts = re.fullmatch(r'([A-Z][0-9])([qdr])[.]([a-z]+)', tag)
            sa.need(parts is not None)
            code, role, topic = parts.groups()
            sa.need(code in activity['codes'])
            action = activity['codes'][code][0]
            sa.need(action not in seen)
            seen.add(action)
            if topic not in activity['subjects']:
                sa.need(topic in ('none', 'other'))
                continue
            pair = topic + '.' + action
            sa.need(pair in activity['skills'])
            totals[pair, role] += 1
            for key in projects:
                sa.need(pair in links[key])
                links[key][pair][role] += 1
    sa.need(text == activity['measurements']['textInputs'])
    for pair, s in activity['skills'].items():
        sa.need(all(totals[pair, k] == s['roles'][k] for k in ROLES))
    return verify(activity, dict(schema=SCHEMA, edition=activity['edition'], projects=links))


def pinned(owner, edition):
    # Only the fixed edition's tag and project metadata are used. No lookups.
    manifest = owner / 'current-skills.private.json'
    sa.need(not manifest.is_symlink() and manifest.stat().st_size <= 32768)
    pointer = json.loads(manifest.read_bytes())
    sa.need(pointer['edition'] == edition and re.fullmatch('[0-9a-f]{64}', edition))
    path = owner / ('skills-' + edition[:18] + '.private.json.gz')
    sa.need(not path.is_symlink() and path.stat().st_size <= 32 * 2**20)
    data = path.read_bytes()
    sa.need(hashlib.sha256(data).hexdigest() == pointer['sha256'])
    with gzip.GzipFile(fileobj=io.BytesIO(data), mode='rb') as stream:
        raw = stream.read(96 * 2**20 + 1)
    sa.need(len(raw) <= 96 * 2**20)
    return json.loads(raw)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('owner', type=Path, help='Exact owner index directory, read only')
    parser.add_argument('output', type=Path, help='New private candidate outside the checkout')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    site = root / 'Hapa-Constellations'
    sa.need(not args.output.resolve().is_relative_to(root))
    try:
        manifest = json.loads((site / 'Living-Resume.json').read_bytes())
        keys = [p['projectKey'] for p in manifest['records']['github-portfolio.json']['projects']]
        current = sa.load(site / sa.NAME, keys, root / 'tools/journeys')
        doc = aggregate(current, pinned(args.owner, current['edition']))
    except (KeyError, TypeError, ValueError, IndexError, OSError):
        raise SystemExit('Could not reconcile this owner edition with every published project and skill.') from None
    with args.output.open('x', encoding='utf-8') as f:
        f.write(json.dumps(doc, sort_keys=True, separators=(',', ':')) + '\n')
    print('Reconciled', len(keys), 'project records,', sum(map(len, doc['projects'].values())), 'associations')
