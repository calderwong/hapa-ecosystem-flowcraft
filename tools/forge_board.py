"""Build the offline and hosted Quest Keeper view from the reviewed public edition only."""
import argparse
from datetime import datetime, timezone
from graphlib import TopologicalSorter
from html import escape
import json
from pathlib import Path
import re
from string import Template
from urllib.parse import urlencode, urlsplit

import portable

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'Hapa-Constellations'
REPO = 'https://github.com/' + portable.REPO
URL = portable.SITE + 'Forge-Quests.html'
COLUMNS = {'backlog': 'Planned', 'in_progress': 'In progress', 'review': 'In review',
           'ready': 'Ready', 'blocked': 'Blocked', 'done': 'Completed'}
WORK = {'research': 'Research design', 'public': 'Public tools', 'analysis': 'Results analysis',
        'operator': 'Model operator', 'owner': 'Private workspace'}


def check_link(link):
    if set(link) != {'label', 'href'} or not link['label'].strip():
        raise ValueError('Review the link label and destination')
    href = link['href']
    if (not re.fullmatch(r'index\.html#forge/[a-z0-9.=?&-]+', href)
            and not (href.startswith((REPO + '/blob/main/', 'https://huggingface.co/'))
                     and urlsplit(href).netloc in ('github.com', 'huggingface.co')
                     and re.fullmatch(r'https://[a-zA-Z0-9./#_-]+', href) and '..' not in href)):
        raise ValueError('Unreviewed resource')


def validate(data, project):
    if (set(data) != {'project', 'scope', 'sourceEventCount', 'asOf', 'briefEdition', 'resources', 'cards'}
            or data['project'] != project or data['briefEdition'] != 1
            or type(data['sourceEventCount']) is not int or data['sourceEventCount'] < 1):
        raise ValueError('Wrong Quest Keeper project or edition')
    portable.guard(json.dumps(data, ensure_ascii=False))
    for link in data['resources'].values():
        check_link(link)
    cards = data['cards']
    index = {c['id']: c for c in cards}
    if not cards or len(cards) != len(index):
        raise ValueError('Empty board or duplicate quest')
    headlines = set()
    for c in cards:
        key, deps = c['id'], c['dependsOn']
        if (set(c) != {'id', 'title', 'status', 'dependsOn', 'priority', 'brief'}
                or c['status'] not in COLUMNS or c['priority'] not in {'P0', 'P1', 'P2', 'P3'}
                or not re.fullmatch(r'hce-self-[0-9]{6}-[a-z0-9-]+', key)
                or not isinstance(deps, list) or len(set(deps)) != len(deps)
                or any(d not in index for d in deps)):
            raise ValueError('Unreviewed fields, status, ID or dependency')
        b = c['brief']
        fields = {'headline', 'work', 'start', 'why', 'deliverable', 'acceptance', 'evidence'}
        prose = [c['title'], b['headline'], b['why'], b['deliverable'], b['evidence']]
        if b['start'] not in data['resources'] or b['work'] not in WORK:
            raise ValueError('Missing public entry point for ' + key)
        if c['status'] != 'done':
            fields.update(('firstStep', 'prerequisiteReasons'))
            if not isinstance(b['prerequisiteReasons'], list) or len(b['prerequisiteReasons']) != len(deps):
                raise ValueError('Explain each prerequisite for ' + key)
            prose.extend([b['firstStep'], *b['prerequisiteReasons']])
        else:
            if 'commit' in b:
                fields.add('commit')
                if not re.fullmatch('[0-9a-f]{40}', b['commit']):
                    raise ValueError('Invalid source revision for ' + key)
            if 'references' in b:
                fields.add('references')
                for link in b['references']:
                    check_link(link)
            if not (b.get('commit') or b.get('references')):
                raise ValueError('Missing public reference for ' + key)
        checks = b['acceptance']
        if (set(b) != fields or not isinstance(checks, list) or not 2 <= len(checks) <= 4
                or len(set(checks)) != len(checks) or b['headline'].casefold() in headlines
                or any(not isinstance(t, str) or not t.strip() or t.strip() != t
                       or re.search(r'://|\b(TBD|TODO|FIXME)\b', t, re.I) for t in prose + checks)):
            raise ValueError('Incomplete or unreviewed brief for ' + key)
        headlines.add(b['headline'].casefold())
    TopologicalSorter({key: c['dependsOn'] for key, c in index.items()}).prepare()
    return index


def pending(c, index):
    return [d for d in c['dependsOn'] if index[d]['status'] != 'done']


def anchor(link):
    return f'<a href="{escape(link["href"])}">{escape(link["label"])}</a>'


def proposal(c, waiting):
    key, b = c['id'], c['brief']
    body = (f'Quest [{key}]({URL}#{key})\n\n'
            f'**Scope I can contribute**\n{b["firstStep"]}\n\n'
            '**My proposed change and what stays out of scope**\n\n'
            '**Public example and steps to reproduce**\n\n'
            '**Checks I will cover** (select the relevant ones)\n' +
            '\n'.join('- [ ] ' + x for x in b['acceptance']) +
            '\n\n**Evidence I can share**\n' + b['evidence'] +
            '\n\n**Dependencies or help needed**\n' +
            (', '.join(waiting) if waiting else 'Please confirm scope and availability.') +
            '\n\nUse only public or invented examples. No private records or access details.')
    query = urlencode({'title': f'[{key}] ' + b['headline'], 'body': body})
    return f'<a class="action" href="{REPO}/issues/new?{escape(query)}">Draft a proposal on GitHub ↗</a>'


def render_card(c, index, resources, children):
    key, b = c['id'], c['brief']
    done = c['status'] == 'done'
    waiting = pending(c, index)
    tag = COLUMNS[c['status']]
    if c['status'] == 'backlog':
        tag = 'Waiting on ' + str(len(waiting)) if waiting else 'Prerequisites met'
    checks = ''.join('<li>' + escape(t) + '</li>' for t in b['acceptance'])
    clear = int(c['status'] == 'backlog' and not waiting)
    parts = [f'<details id="{key}" data-work="{WORK[b["work"]]}" data-clear="{clear}">'
             f'<summary><span>{escape(b["headline"])}</span>'
             f'<small>{WORK[b["work"]]} · {tag}</small></summary>',
             f'<div class="brief"><p>{escape(b["why"])}</p>',
             f'<h3>{"Scope" if done else "What to deliver"}</h3><p>{escape(b["deliverable"])}</p>']
    if not done:
        parts.append(f'<h3>First step</h3><p>{escape(b["firstStep"])}</p>')
    parts.extend([f'<h3>{"Acceptance criteria" if done else "How we’ll check it"}</h3><ol>{checks}</ol>',
                  f'<h3>{"How to review" if done else "Evidence to share"}</h3><p>{escape(b["evidence"])}</p>'])
    links = [anchor(resources[b['start']])]
    if b['start'] == 'cases':
        links.insert(0, f'<a href="{REPO}/blob/main/docs/FORGE_QUESTS.md#worked-example">See a worked example</a>')
    if 'commit' in b:
        sha = b['commit']
        links.append(f'<a href="{REPO}/commit/{sha}">Source change · {sha[:7]}</a>')
    links.extend(map(anchor, b.get('references', [])))
    parts.append('<div class="links">' + ''.join(links) + '</div>')
    if c['dependsOn']:
        parts.append('<h3>Prerequisites</h3><ul>')
        for i, d in enumerate(c['dependsOn']):
            dep = index[d]
            reason = '' if done else ' · ' + escape(b['prerequisiteReasons'][i])
            parts.append(f'<li><a href="#{d}">{escape(dep["brief"]["headline"])}</a>'
                         f' <span>({COLUMNS[dep["status"]]})</span>{reason}</li>')
        parts.append('</ul>')
    if children[key]:
        items = ''.join(f'<li><a href="#{d}">{escape(index[d]["brief"]["headline"])}</a></li>'
                        for d in children[key])
        if len(children[key]) > 3:
            parts.append(f'<details class="next"><summary>Work that builds on this ({len(children[key])})'
                         f'</summary><ul>{items}</ul></details>')
        else:
            parts.append('<h3>Work that builds on this</h3><ul>' + items + '</ul>')
    if c['status'] == 'backlog':
        note = ('Propose test data or a review plan while prerequisites are open.' if waiting else
                'Check for an existing proposal before starting work.')
        if b['work'] in {'operator', 'owner'}:
            note = 'You can propose a public test plan. The maintainer coordinates any private or model run.'
        search = urlencode({'q': 'is:issue in:title ' + key})
        parts.append(f'<div class="offer"><p>{note} <a href="{REPO}/issues?{escape(search)}">'
                     f'Find discussions</a></p>{proposal(c, waiting)}</div>')
    parts.append(f'<div class="record">Board title · {escape(c["title"])}<br>'
                 f'<a href="#{key}">{key}</a> · {c["priority"]} · {COLUMNS[c["status"]]}</div></div></details>')
    return ''.join(parts)


def render():
    data = json.loads((APP / 'Forge-Quests.json').read_text())
    binding = json.loads((ROOT / '.hapa/board.json').read_text())
    index = validate(data, binding['projectId'])
    children = {key: [] for key in index}
    for c in index.values():
        for d in c['dependsOn']:
            children[d].append(c['id'])
    groups, nav = [], []
    for status, label in COLUMNS.items():
        rows = [c for c in index.values() if c['status'] == status]
        if not rows:
            continue
        if status == 'backlog':
            rows.sort(key=lambda c: (bool(pending(c, index)), c['brief']['work'] == 'operator',
                                     c['id'].endswith('retry')))
        entries = '\n'.join(render_card(c, index, data['resources'], children) for c in rows)
        nav.append(f'<a href="#{status}">{label} · {len(rows)}</a>')
        groups.append(f'<section id="{status}"><h2>{label} <b>{len(rows)}</b></h2>{entries}</section>')
    date = datetime.fromisoformat(data['asOf'].replace('Z', '+00:00'))
    if not date.tzinfo:
        raise ValueError('Snapshot must include its time zone')
    options = ''.join(f'<option>{v}</option>' for v in WORK.values())
    ready = [c for c in index.values() if c['status'] == 'backlog' and not pending(c, index)]
    page = Template(Path(__file__).with_name('forge_board.html').read_text()).substitute(
        count=len(index), date=date.astimezone(timezone.utc).strftime('%d %b %Y, %H:%M UTC'), nav=''.join(nav), ready=len(ready),
        groups='\n'.join(groups), options=options, project=escape(data['project']),
        events=data['sourceEventCount'], board=escape(binding['boardUrl']), repo=REPO)
    portable.guard(page)
    return page.rstrip() + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    target = APP / 'Forge-Quests.html'
    if parser.parse_args().write:
        target.write_text(render())
    elif target.read_text() != render():
        parser.error('Stale public Forge board')
