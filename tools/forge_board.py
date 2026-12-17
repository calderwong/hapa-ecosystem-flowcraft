"""Render the reviewed, public Quest Keeper snapshot. Never read the private board here."""
import argparse
from datetime import datetime, timezone
from html import escape
import json
from pathlib import Path
import re

import portable

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'Hapa-Constellations'


def render():
    data = json.loads((APP / 'Forge-Quests.json').read_text())
    binding = json.loads((ROOT / '.hapa/board.json').read_text())
    if data['project'] != binding['projectId']:
        raise ValueError('Wrong Quest Keeper project')
    cards = data['cards']
    index = {c['id']: c for c in cards}
    if not cards or len(cards) != len(index):
        raise ValueError('Empty board or duplicate quest')
    columns = {'backlog': 'Planned', 'in_progress': 'In progress', 'review': 'In review',
               'ready': 'Ready', 'blocked': 'Blocked', 'done': 'Completed'}
    for c in cards:
        if (set(c) != {'id', 'title', 'status', 'dependsOn'} or c['status'] not in columns
                or not re.fullmatch(r'hce-self-[0-9]{6}-[a-z0-9-]+', c['id'])
                or any(d not in index for d in c['dependsOn'])):
            raise ValueError('Unreviewed fields, status, ID or dependency')
    def card(c):
        prereqs = ''.join(f'<li><a href="#{d}">{escape(index[d]["title"])}</a></li>'
                          for d in c['dependsOn'])
        detail = f'<strong>Depends on</strong><ul>{prereqs}</ul>' if prereqs else ''
        key = c['id']
        return (f'<details id="{key}"><summary>{escape(c["title"])}</summary>'
                f'<div><a class="key" href="#{key}">{key}</a>{detail}</div></details>')

    def pending(c):
        return any(index[d]['status'] != 'done' for d in c['dependsOn'])

    groups = []
    for status, label in columns.items():
        rows = [c for c in cards if c['status'] == status]
        if not rows:
            continue
        if status == 'backlog':
            rows.sort(key=lambda c: (pending(c), c['id'].endswith('retry')))
        entries = '\n'.join(map(card, rows))
        groups.append(f'<section id="{status}"><h2>{label} <b>{len(rows)}</b></h2>{entries}</section>')
    date = datetime.fromisoformat(data['asOf'].replace('Z', '+00:00')).astimezone(timezone.utc)
    page = f"""<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Avatar Forge · Quest Keeper board · Hapa</title>
<style>
*{{box-sizing:border-box}}
:root{{color-scheme:dark;--gold:#ffd28d;--ice:#89ebeb;--line:#34405c}}
body{{margin:0;background:radial-gradient(ellipse 70% 500px at 68% 0,#272040,transparent),#070e1d;color:#f6f3ed;font:16px/1.55 system-ui,sans-serif}}
main{{width:min(1100px,92%);margin:auto;padding:26px 0 68px}}
a{{color:var(--ice);text-underline-offset:4px}}
nav,footer{{display:flex;align-items:center;flex-wrap:wrap;gap:10px 24px}}
nav a:first-child{{margin-right:auto;color:var(--gold)}}
header{{border-block:1px solid var(--line);margin:24px 0;padding:30px 0}}
small,.key{{font:600 12px/1.5 ui-monospace,monospace;letter-spacing:.055em;color:var(--gold)}}
h1,h2{{font:400 clamp(38px,6vw,68px)/1.1 Georgia,serif;letter-spacing:-.035em;margin:10px 0 18px;color:#fff4dc}}
p{{max-width:70ch;margin:8px 0;color:#dce6fa}}
.meta,footer{{font-size:14px;color:#b1bfd9}}
.board{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:28px}}
section{{min-width:0;--tone:var(--gold)}}
#done{{--tone:var(--ice)}}
h2{{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;margin:0 0 12px;border-block-end:1px solid var(--tone);padding:14px 0;background:#090f20;color:var(--tone);font-size:29px}}
b{{font:600 16px ui-monospace,monospace}}
details{{border:1px solid var(--line);background:#101a30;border-radius:7px;margin-bottom:9px;scroll-margin-top:80px;overflow-wrap:anywhere}}
details:target,details[open],details:hover{{border-color:var(--tone);background:#1a2542}}
summary{{cursor:pointer;padding:14px;font-weight:520}}
summary::marker{{color:var(--tone)}}
details div{{padding:0 17px 12px}}
strong,.key{{display:block;margin-bottom:8px}}
ul{{margin:0;padding-left:20px;font-size:14px}}
footer{{margin-top:24px;padding-top:24px;border-top:1px solid var(--line)}}
:focus-visible{{outline:2px solid var(--gold);outline-offset:3px}}
</style></head>
<body><main>
<nav><a href="index.html#forge/soul">← Avatar Forge</a><a href="#backlog">Planned</a><a href="#done">Completed</a></nav>
<header><small>✧ HAPA &nbsp; / &nbsp; QUEST KEEPER</small>
<h1>Avatar Forge</h1>
<p>Choose a specialist, give it memories and skills, then compare its answers with a team. Next we’re testing how much room to give an Avatar’s starting knowledge before a conversation begins.</p>
<p class="meta">Under Development · {len(cards)} Forge quests · Snapshot {date:%d %b %Y, %H:%M UTC}</p>
<p class="meta">Open a quest to see its ID and any prerequisites. Completed work includes local experiments that require a configured model or memory store.</p></header>
<div class="board">{''.join(groups)}</div>
<footer><a href="Forge-Quests.json">Board data (JSON)</a>
<a href="{escape(binding['boardUrl'])}">Full project board (member access)</a>
<span>Quest Keeper · {escape(data['project'])} · {int(data['sourceEventCount'])} project events at snapshot</span></footer>
</main></body></html>"""
    portable.guard(page)
    return page + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true')
    target = APP / 'Forge-Quests.html'
    if parser.parse_args().write:
        target.write_text(render())
    elif target.read_text() != render():
        parser.error('Stale public Forge board')
