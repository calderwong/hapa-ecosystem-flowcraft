"""Compile the illustrated match from the exact directed exchanges and recording IDs."""
from pathlib import Path
import json

MEMORY = ('avatar-builder','role-npc','harness','second-brain-node','dreamer')


def journey(sky, path='avatar'):
    guide = json.loads((Path(__file__).parent/'journeys/learning.json').read_text())
    outlines = guide['paths'][path]
    if path != 'avatar':
        outlines = guide['paths']['avatar'][:3] + outlines
    steps = []
    beats = sky['cycles'][path]['beats']
    if len(beats) != len(outlines):
        raise ValueError('Changed example length')
    for i, (source, copy) in enumerate(zip(beats, outlines)):
        chain = source['route']
        if len(chain) != len(copy['edges'])+1 or len(copy['captions']) != len(chain)-1:
            raise ValueError('Each connection needs its own caption')
        arcs = []
        for j, edge in enumerate(copy['edges']):
            row = sky['edges'][edge]
            if (row['source'], row['target']) != tuple(chain[j:j+2]):
                raise ValueError('Review a changed learning loop connection')
            arcs.append(dict(source=row['source'], target=row['target'], status=row['status'],
                             pointer='/edges/'+str(edge), reference=row['reference'],
                             action=copy['captions'][j]))
        film = sky['clips'][source['film']]
        steps.append(dict(route='#loop/'+path+'/'+str(i), pointer='/cycles/'+path+'/beats/'+str(i),
                          title=copy['title'], input=copy['input'], output=copy['output'],
                          change=copy['meaning'], reason=copy['example'], exchanges=arcs,
                          recording=dict(pointer='/clips/'+source['film'], app=film['appId'],
                                         kind=film.get('classification') or 'preview')))
    if len(steps)!=8 or any(x['output']!=y['input'] for x,y in zip(steps, steps[1:])):
        raise ValueError('The illustrated sequence must carry the previous result forward')
    return {**{k:v for k,v in guide.items() if k!='paths'}, 'steps':steps}
