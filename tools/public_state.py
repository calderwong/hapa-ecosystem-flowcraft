"""Resolve the current public Constellations state without network or private records."""
import argparse
import hashlib
from html import escape
import json
from pathlib import Path

BASE = Path(__file__).resolve().parents[1] / 'Hapa-Constellations'

def current(root=BASE, overrides=None):
    def read(name, schema=None):
        raw = overrides[name] if overrides and name in overrides else (root / name).read_bytes()
        data = json.loads(raw)
        if schema and data.get('schema') != schema:
            raise ValueError(f'Unexpected schema: {name}')
        sources[name] = dict(sha256=hashlib.sha256(raw).hexdigest())
        return data
    sources = {}
    a = read('Skill-Activity.json', 'hapa.skill-activity/2')
    m = read('Resume-Metrics.json', 'hapa.constellations.resume-metrics/1')
    e = read('ecosystem.json')
    p = a['measurements']
    return dict(schema='hapa.constellations.public-state/1', sources=sources,
        activity=dict(status='reviewed edition', edition=a['edition'], snapshot=a['snapshot'], through=a['through'],
            humanInputs=p['textInputs'], conversations=p['textConversations'], inputWords=p['inputWords'],
            linkedReplyWords=p['textReplyWords'], inputsWithReply=p['textPairs'], skills=len(a['skills']),
            recurring=sum(s['conversations'] > 1 for s in a['skills'].values()), portfolioProjects=len(a['projects'])),
        map=dict(status='reviewed map', asOf=e['asOf'], capabilities=len(e['nodes']), inventory=len(e['inventory'])),
        daily=dict(status='separately refreshed', asOf=m['asOf'], registrations=m['registrations'],
            cards=m['cards'], youtube=m['youtube']))

BEGIN = b'<!-- BEGIN GENERATED PUBLIC STATE -->'
END = b'<!-- END GENERATED PUBLIC STATE -->'


LAB = Path(__file__).resolve().parent / 'journeys' / 'lab-first-read.json'
LAB_BEGIN = '<!-- BEGIN GENERATED LAB CONTEXT -->'
LAB_END = '<!-- END GENERATED LAB CONTEXT -->'

def lab_context():
    copy = json.loads(LAB.read_text(encoding='utf-8'))
    if copy.get('schema')!='hapa.constellations.lab-context/1' or len(copy['paragraphs'])!=2 or not all(isinstance(t,str) and t for t in copy['paragraphs']):
        raise ValueError('Invalid public lab context')
    return copy

def render_lab_context(page):
    """Engrave prose independently of the daily aggregate publisher."""
    text = page.decode('utf-8')
    if text.count(LAB_BEGIN)!=1 or text.count(LAB_END)!=1:
        raise ValueError('Expected exactly one lab context marker pair')
    before,_,rest = text.partition(LAB_BEGIN)
    _,stop,after = rest.partition(LAB_END)
    if not stop:
        raise ValueError('Invalid lab context marker order')
    context=lab_context()
    body = ''.join('<p>'+escape(t)+'</p>\n' for t in context['paragraphs'])
    body += '<p><a href="../docs/EVIDENCE.md">Evidence scope and what you can verify</a>. Try matching this page’s figures against its linked JSON and the CLI. That tests this edition’s published parity, not protocol adoption.</p>\n'
    role = context['editionRole']
    body += f'<p><strong>{escape(role["label"])}</strong>. {escape(role["description"])} <a href="{escape(role["archiveUrl"], quote=True)}">{escape(role["archiveLabel"])}</a>.</p>\n'
    body += '<h2>What these figures count</h2>\n<dl>\n' + ''.join(
        f'<dt><strong>{escape(label)}</strong></dt><dd>{escape(note)}</dd>\n'
        for label, note in context['countingNotes']) + '</dl>\n'
    data=json.dumps(context,ensure_ascii=True,sort_keys=True,separators=(',',':')).replace('<',chr(92)+'u003c')

    return (before+LAB_BEGIN+'\n<section aria-label="How to read this evidence" data-hapa-lab-context="">\n'+body+
            '</section>\n'+f'<script type="application/json" id="hapa-lab-context">{data}</script>\n'+LAB_END+after).encode('utf-8')


def render_agent_page(root=BASE, overrides=None):
    """Replace the delimited projection from canonical public inputs; never publish."""
    original = (root / 'agent-data.html').read_bytes()
    if original.count(BEGIN) != 1 or original.count(END) != 1:
        raise ValueError('Expected exactly one public-state marker pair')
    prefix, sep, rest = original.partition(BEGIN)
    _, stop, suffix = rest.partition(END)
    if not sep or not stop:
        raise ValueError('Public-state markers out of order')
    x = current(root, overrides)
    a, m, d = x['activity'], x['map'], x['daily']
    v = lambda value: f'{value:,}' if type(value) is int else escape(str(value))
    def rows(title, summary, pairs):
        block = ''.join(f'<dt>{escape(label)}</dt><dd>{v(value)}</dd>\n' for label, value in pairs)
        return f'<h3>{escape(title)}</h3>\n<p>{escape(summary)}</p>\n<dl>\n{block}</dl>\n'
    block = '<section aria-labelledby="public-state-heading">\n<h2 id="public-state-heading">Current published figures</h2>\n'
    block += rows('Human activity and portfolio',
        f"Reviewed edition through {a['through']} UTC; source snapshot {a['snapshot']}. Not the legacy turn baseline.",
        [('Human text inputs', a['humanInputs']), ('Conversations with human text input', a['conversations']),
         ('Human input words', a['inputWords']), ('Linked assistant reply words', a['linkedReplyWords']),
         ('Inputs with a linked reply', a['inputsWithReply']), ('Activity–subject skill patterns', a['skills']),
         ('Skill patterns in multiple conversations', a['recurring']), ('Portfolio projects', a['portfolioProjects'])])
    block += rows('Map and inventory', f"Reviewed map as of {m['asOf']}. Inventory records are not nodes.",
        [('Mapped capabilities', m['capabilities']), ('Inventory review records', m['inventory'])])
    y = d['youtube']
    block += rows('Learning, cards and registrations',
        f"Separate daily aggregate published {d['asOf']} UTC; YouTube source history imported through {y['historyImportedThrough']}. A publication date is not a data-coverage cutoff.",
        [('Registered node IDs in Second Brain', d['registrations']), ('Wiki Markdown cards', d['cards']['wiki']),
         ('Second Brain indexed card records', d['cards']['indexed']), ('Distinct watched YouTube videos', y['watched']),
         ('Watched videos with a transcript in Second Brain', y['transcribed']), ('Watch events', y['watchEvents']),
         ('Transcript words', y['transcriptWords'])])
    block += '<details><summary>Source edition and SHA-256 hashes</summary>\n'
    block += f"<p>Activity edition <code>{v(a['edition'])}</code></p>\n<ul>"
    block += ''.join(f'<li>{v(name)} <code>{v(src["sha256"])}</code></li>\n' for name, src in x['sources'].items())
    block += '</ul></details>\n</section>\n'
    # This is inert JSON in the same HTTP response, not a second projection.
    safe = json.dumps(x, ensure_ascii=True, sort_keys=True, separators=(',', ':')).replace('<', chr(92) + 'u003c')
    block += f'<script type="application/json" id="hapa-public-state">{safe}</script>\n'
    return prefix + BEGIN + b'\n' + block.encode('utf-8') + END + suffix


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=BASE, help='Directory containing public inputs and agent-data.html')
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--write', action='store_true')
    args = parser.parse_args()
    path = args.root / 'agent-data.html'
    output = render_agent_page(args.root)  # All inputs checked before any write, retaining the last good page on failure.
    if output != path.read_bytes():
        if args.check:
            parser.error('Public snapshot is stale. Regenerate with --write and commit with its changed sources.')
        temp = path.with_suffix('.html.rendering')
        with temp.open('xb') as f:
            f.write(output)
        temp.replace(path)


if __name__ == '__main__':
    main()
