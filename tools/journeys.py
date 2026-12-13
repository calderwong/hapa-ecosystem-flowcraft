"""Apply the offline journey layer to a reviewed atlas without rebuilding its sources.

The command line stages only. A previous install receipt, full member ledger and
original guide must match before a new keyframe can be pinned. Media is hardlinked.
"""
import argparse
import fcntl
import json
import os
from pathlib import Path

ART = Path(__file__).with_name('journeys')
CSS_TAG = '<style id="chakra-journeys">'
JS_TAG = '/* chakra-journeys:start */'
JS_END = '/* chakra-journeys:end */'


def splice(text, start, end, new):
    if text.count(start) != 1:
        raise ValueError('Ambiguous atlas seam ' + start)
    i = text.index(start)
    j = text.index(end, i + len(start))
    return text[:i] + new + text[j:]


def once(text, old, new):
    if text.count(old) != 1:
        raise ValueError('Unrecognized atlas contract ' + old)
    return text.replace(old, new, 1)


def render(html):
    """Use the existing hash router, single card viewer and motion preference."""
    css = '\n'.join((ART/name).read_text() for name in ('journeys.css','sonic.css','breath.css'))
    js = '\n'.join((ART/name).read_text() for name in ('chapters.js','light.js','introduction.js','sonic.js','breath.js','journeys.js'))
    if '</script' in js.lower() or '</style' in css.lower():
        raise ValueError('Unsafe inline bundle')
    if JS_TAG not in html:
        html = splice(html, 'function cluster(c,b){', 'function port(g)',
                      'function cluster(c,b){return chakra.view(c,b)}\n')
        html = once(html, 'function draw(route=location.hash){leaveScore();stopOrbit();',
                    'function draw(route=location.hash){leaveScore();stopOrbit();if(route==="#intro")route="#sky";')
        html = once(html, ' if(!v.isConnected||document.hidden)return false;',
                    ' if(!v.isConnected||document.hidden||v.closest(".j-flying,.j-paused,.j-still"))return false;')
        html = once(html, ' const oldOrigin=originBox||namedTarget(incoming)',
                    ' const oldOrigin=chakra.origin(incoming)||originBox||namedTarget(incoming)')
        html = once(html, ' draw();filmWake();entryPage=incoming;',
                    ' const flight=chakra.leave(from,incoming,back);\n draw();filmWake();entryPage=incoming;')
        html = once(html, ' if(calm)return;\n const map=app.querySelector',
                    ' if(chakra.enter(flight)||calm)return;\n const map=app.querySelector')
        html = once(html, '</head>', CSS_TAG+'</style></head>')
        html = once(html, 'draw()</script></body>', JS_TAG+JS_END+'\ndraw();chakra.first()</script></body>')
    html = splice(html, CSS_TAG, '</style>', CSS_TAG+'\n'+css)
    return splice(html, JS_TAG, JS_END, JS_TAG+'\n'+js+'\n')


def guide(doc):
    start = '## Seven Chakra journeys'
    end = '## A first visit'
    instructions = (ART/'visit.md').read_text().strip()+'\n\n'
    if start in doc:
        return splice(doc, start, end, instructions)
    return once(doc, end, instructions+end)


def stage(previous, root):
    from map_view import BASE, Demos, link_tree, read, save, check, sha
    from install_map import guide as quests, archive, queue
    check(previous.parent == root.parent and previous != root, 'use a new sibling edition')
    check(not (root/'replace.private.json').exists(), 'immutable installed checkpoint')
    prior = read(previous/'inputs.json')
    receipt = read(previous/'delivered.json')
    ledger = previous/'replace.private.json'
    check(sha(ledger) == receipt['ledger'] and not receipt['restore'], 'missing parent edition')
    origin = read(ledger)
    known = origin['assets']
    entry = BASE+'/index.html'
    check([known[k] for k in (entry, archive, queue)] ==
          [receipt[k] for k in ('html','archive','queue')], 'parent receipt mismatch')
    output = Path(prior['out'])
    back = root/'rollback'
    staged = root/'staged'
    parent = dict(known)
    for key in ('board.json', quests):
        parent[key] = origin['prior'][key]
    files = {str(p.relative_to(output)) for p in (output/BASE).rglob('*') if p.is_file()}
    check(files | {Demos, archive, queue, 'board.json', quests} == set(parent), 'parent membership drift')
    for key, expected in parent.items():
        src = (root.parent/'screening' if key in ('board.json',queue) else output)/key
        check(not src.is_symlink() and sha(src) == expected, 'changed owner file '+key)
        dst = back/key
        dst.parent.mkdir(parents=True,exist_ok=True)
        if not dst.exists():
            os.link(src,dst)
        check(not dst.is_symlink() and sha(dst) == expected, 'changed rollback '+key)
    cfg = dict(archiveMiB=44, out=str(output), rollback=parent, roster=str(back/queue),
               rosterSha=parent[queue], parent=receipt['ledger'])
    if (root/'inputs.json').exists():
        check(read(root/'inputs.json') == cfg, 'wrong prior snapshot')
    else:
        save(root/'inputs.json', cfg)
    link_tree(back/BASE, staged/BASE)
    for name in (Demos,queue):
        if not (staged/name).exists():
            os.link(back/name,staged/name)
    before = (back/entry).read_text()
    after = render(before)
    payload = '<script id="atlas-data" type="application/json">'
    check(after.split(payload)[1].split('</script>')[0] == before.split(payload)[1].split('</script>')[0],
          'embedded records changed')
    check(len(after.encode()) < 25*1024**2, 'HTML preview budget')
    save(staged/entry,after)
    doc = BASE+'/README.md'
    save(staged/doc,guide((back/doc).read_text()))
    for key, expected in parent.items():
        if key not in (doc,entry,'board.json',quests,archive):
            check(sha(staged/key)==expected, 'unexpected staged asset '+key)
    result = dict(html=sha(staged/entry),prior=parent[entry],guide=sha(staged/doc),
                  source={x.name:sha(x) for x in sorted(ART.iterdir()) if x.is_file()},
                  generator=sha(Path(__file__)))
    save(root/'staging.json',result)
    print(json.dumps(result))


if __name__ == '__main__':
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('previous',type=Path)
    parser.add_argument('root',type=Path)
    args = parser.parse_args()
    args.root.mkdir(exist_ok=True)
    with (args.root/'.writer.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        stage(args.previous.resolve(),args.root.resolve())
