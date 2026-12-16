"""Resolve the current public Constellations state without network or private records."""
import hashlib
import json
from pathlib import Path

BASE = Path(__file__).resolve().parents[1] / 'Hapa-Constellations'

def current(root=BASE):
    def read(name, schema=None):
        raw = (root / name).read_bytes()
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
