"""Compile the reviewed layout and the data used by its controls, without the source library."""
from collections import Counter
import json
import re

import origins as o


def pick(row, keys):
    return {k: row[k] for k in keys.split() if k in row}


def layout(html):
    # The raw page is build input only. Drop the embedded document collection
    # and strip headline values before even the sandbox parser can see them.
    def replace(pattern, replacement, count=1):
        nonlocal html
        html, n = re.subn(pattern, replacement, html, flags=re.S)
        o.require(n == count, 'Review character sheet layout seam: '+pattern)

    replace(r'<script id="founder-record" type="application/json">.*?</script>', '')
    replace(re.escape("window.hapaProfile=JSON.parse(document.getElementById('founder-record').textContent)"),
            'window.hapaProfile=window.readActivity()')
    replace(r'(<div class="cr-eyebrow">[^\n]+?Contributor record <span>).*?</span>', r'\1</span>')
    replace(r'(<button data-insight="\w+"[^>]*>(?:<span>[^<]+</span>)?<strong>)[\d,]+</strong>',
            r'\1</strong>', 7)
    replace(r'<span>[\d,]+ conversations</span>', '<span></span>')
    replace(r'<small>[\d,]+ (?:watched titles|recur across conversations)</small>', '<small></small>', 2)
    replace(r'(<span data-current="(?:exchanges|crossConversation|nodes)">)[\d,]+</span>', r'\1</span>', 3)
    # Machine views keep the dated career, portfolio and earlier rankings.
    # Their current fields are populated from the same model as the charts.
    def profile(match):
        data = json.loads(match[2])
        snapshot = data['profile']['snapshot']
        for key in ('aiTurns', 'sentWords', 'replyWords', 'minedSkills', 'wikiCards', 'nodes'):
            del snapshot[key]
        return match[1]+json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')+'</script>'
    replace(r'(<script type="application/json" id="calder-profile-data">)(.*?)</script>', profile)
    replace(r"const founder = window.hapaProfile\['contributions.json'\];",
            """const founder = window.hapaProfile['contributions.json'];
  Object.assign(DATA.profile.snapshot,window.currentSnapshot);""")
    return html


def compile_sheet(packet):
    o.check_profile(packet)
    docs = packet['records']
    # Only these datasets are used by the portfolio, decisions, knowledge,
    # inventory and registry history controls in the approved layout.
    source = docs['index.html#founder-record']
    records = {k: source[k] for k in (
        o.PORT, o.ARCH, 'knowledge-dashboard.json', 'hapa-node-map.json',
        'hapa-ecosystem-inventory.json', 'hapa-ecosystem-architect-projection.json',
        'hapa-node-timeline.json')}
    records['profile.json'] = {'practice': source['profile.json']['practice']}
    z = source['contributions.json']
    about = pick(z, 'asOf name humanContributors ecosystem learning decisionTrail sources definitions')
    about['cards'] = pick(z['cards'], 'turnCards skillCards protocolCards retainedPaths wisdomSelection')
    records['contributions.json'] = about
    # Preserve original pointer order and the explicitly labelled per-skill
    # archive comparisons. Human and project activity come from Skill-Activity.
    records[o.CODEX] = dict(skills=[
        pick(s, 'label topic action turns cards examples repeatedAsks firstSeen lastUpdated')
        for s in source[o.CODEX]['skills']])
    records[o.APPS] = dict(entries=[
        pick(p, 'projectKey repoId aliases app minedSkills') for p in source[o.APPS]['entries']])
    catalog = docs[o.CAT]
    counts = Counter()
    titles = []
    for item in catalog['items']:
        labels = [s['label'] for s in item.get('skills') or []]
        counts.update(sorted(set(labels)))
        row = pick(item, 'id title category creator kind source url topic creatorProfile')
        if labels:
            row['skills'] = [{'label': label} for label in labels]
        if item.get('capabilities'):
            row['capabilities'] = [{'label': c['label']} for c in item['capabilities']]
        titles.append(row)
    records[o.CAT] = dict(readingCounts=counts)
    import pack_resume_previews as previews
    media = {key: packet['files'][key]['blob'] for key in json.loads(previews.PACK.read_bytes())['members']}
    sheet = dict(media=media, schema='hapa.constellations.sheet/1', profileDigest=o.sha(docs['index.html'].encode()),
                 revision=packet['source']['revision'], layout=layout(docs['index.html']),
                 documents=list(docs), records=records)
    return dict(sheet=sheet, catalog=dict(pick(catalog, 'generatedAt itemCount topicGroups'), items=titles))
