"""Apply the offline journey layer to a reviewed atlas without rebuilding its sources.

The command line stages only. A previous install receipt, full member ledger and
original guide must match before a new keyframe can be pinned. Media is hardlinked.
"""
import argparse
import base64
import fcntl
import hashlib
import json
import os
import re
import origins
import portable
from pathlib import Path

ART = Path(__file__).with_name('journeys')
CSS_TAG = '<style id="chakra-journeys">'
JS_TAG = '/* chakra-journeys:start */'
JS_END = '/* chakra-journeys:end */'
PRIMER_TAG = '<script id="hapa-primer" type="application/json">'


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


def primer():
    """One text edition for the illustrated reader, offline guide and agents."""
    book = json.loads((ART/'primer.json').read_text())
    chapters = book['chapters']
    if [c['id'] for c in chapters] != ['sharpening','memory','passes','campfires','history','cards','nodes']:
        raise ValueError('Expected the seven Hapa principles in reading order')
    for c in chapters:
        if any(not isinstance(c.get(k), str) or not c[k].strip() for k in ('lead','why','how')):
            raise ValueError('A principle needs a definition, a reason and an explanation')
        if c['route'] != ('#cards' if c['id']=='cards' else '#protocol/'+c['id']):
            raise ValueError('Invalid primer chapter link')
        if any(not re.fullmatch(r'#[a-z0-9/-]+', route) for _,route in c['links']):
            raise ValueError('Invalid primer reference')
        if not all(s in book['sources'] for s in c['sources']) or not all(k in book['protocolCards'] for k in c['cards']):
            raise ValueError('Missing primer source')
    return book


def primer_text(book):
    return json.dumps(book, ensure_ascii=False, separators=(',',':')).replace('<',r'\u003c')


def primer_art(book):
    rows = []
    for verb in ('sharpen','record','align'):
        data = (ART/('primer-'+verb+'.jpg')).read_bytes()
        source = book['protocolCards'][verb.upper()]['art']
        if len(data)>256*1024 or hashlib.sha256(data).hexdigest()!=source['previewSha256']:
            raise ValueError('Check the Protocol Card thumbnail for '+verb)
        rows.append('.pr-art-'+verb+'{background-image:url(data:image/jpeg;base64,'+
                    base64.b64encode(data).decode('ascii')+')}')
    return '\n'.join(rows)


def primer_shell(html, book):
    if PRIMER_TAG not in html:
        html = once(html, CSS_TAG, PRIMER_TAG+'</script>\n'+CSS_TAG)
        hook = 'function draw(route=location.hash){leaveScore();stopOrbit();'
        html = once(html, hook, hook+'if(primerReader.draw(route))return;')
        if '<nav aria-label="Atlas">' in html:
            before = '<nav aria-label="Atlas"><a href="#sky">Star map</a>'
            html = once(html, before, before+'<a href="#protocol">Protocol</a><a href="#cards">Cards</a>')
            html = once(html, '<a href="#star/role-cards" class="sample">◇ What travels with a Hapa Card? ↗</a>',
                        '${primerReader.doors()}')
            html = once(html, '${skyGuide()}<div class="intro">',
                        '${primerReader.doors()}${skyGuide()}<div class="intro">')
            html = once(html, '${nodeExamples(n)}',
                        '${n.id==="role-cards"?primerReader.cardLink:""}${nodeExamples(n)}')
            html = once(html, 'function titleOf(hash){', 'function titleOf(hash){\n if(primerReader.owns(hash))return primerReader.title(hash);')
            html = once(html, "peek.querySelector('.tinyFilm')].filter(Boolean);",
                        "peek.querySelector('.tinyFilm'),app.querySelector('.pr-live .tinyFilm')].filter(Boolean);")
    # Keep the original sky and its counters. Point the first visit at real
    # apps and keep the prior story studies on their own, labeled paths.
    if 'function landing(){' in html and '${primerReader.welcome()}' not in html:
        html = splice(html, 'const phases=[0,1,2,3,6];', 'function landing(){', '')
        start = 'return `<aside class="stories welcome" id="panel">'
        html = splice(html, start, '<div role="navigation" class="skyLegend"', start+'${primerReader.welcome()}')
        ribbon = '${primerReader.doors()}</div>'
        html = splice(html, ribbon+'<div class="ribbon">', '</aside>`', ribbon+'${primerReader.routes()}')
        html = once(html, '${primerReader.doors()}${skyGuide()}', '${primerReader.guideIntro()}${skyGuide()}')
        html = splice(html, '<h3>Try the example</h3>', '<a class="jump" href="#flow/8/0">',
                      '<h3>Optional story walkthrough</h3><p>The Red and Mimi diagram uses two fictional characters '
                      'to illustrate how a game can limit what a character knows.</p>')
        html = splice(html, '<h2>Light, color and wave</h2>', '<h2>Supporting nodes</h2>',
                      '<h2>Music and memory</h2><p>A melody can help a person remember a lesson. A short written note '
                      'leaves more room for an AI agent to work. Both need a link to the original record so a reader '
                      'can check details that the shorter version leaves out.</p>'
                      '<div class="intro"><section><h3>Song Cards</h3><p>The Card format connects an item to its '
                      'source and the actions a tool can offer.</p><a class="jump" href="#cards">About Hapa Cards ↗</a></section>'
                      '<section><h3>Optional story study</h3><p>Resonance uses a fictional scene to illustrate the '
                      'difference between lyrics, a short note and the full text.</p>'
                      '<a class="jump" href="#sound/0">Open Resonance ↗</a>'
                      '<a class="jump" href="#sound/2">Text lengths ↗</a></section></div>')
    return splice(html, PRIMER_TAG, '</script>', PRIMER_TAG+primer_text(book))


def render(html, sources=None, *, snapshot=None):
    """Use the existing hash router, single card viewer and motion preference."""
    book = primer()
    css = '\n'.join((ART/name).read_text() for name in ('journeys.css','sonic.css','breath.css','primer.css'))
    css += '\n'+primer_art(book)
    js = '\n'.join((ART/name).read_text() for name in ('chapters.js','light.js','introduction.js','sonic.js','breath.js','journeys.js','primer.js'))
    if origins.KEY in html and '<nav aria-label="Atlas">' in html:
        if sources is None:
            _,sources = origins.packet_at(origins.ROOT/'Hapa-Constellations'/origins.FILE)
        css += '\n'+origins.css()+'\n'+(ART/'origins.css').read_text()
        css += '\n'+(ART/'founding.css').read_text()
        css += '\n'+(ART/'pages.css').read_text()
        js += '\n'+(ART/'origins.js').read_text().replace('/* PROFILE_READER */',origins.presentation_source(snapshot['daily'] if snapshot else None))
        from illuminate import edition
        css,js = edition(css,js,ART,snapshot=snapshot)
        js = once(js,'/* ACTIVITY_KEYS */null',origins.activity_keys(origins.parse(sources)))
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
    html = primer_shell(html, book)
    html = splice(html, CSS_TAG, '</style>', CSS_TAG+'\n'+css)
    html = splice(html, JS_TAG, JS_END, JS_TAG+'\n'+js+'\n')
    if sources is None:
        return html
    page = origins.inject(html, sources, once, splice)
    if '<nav aria-label="Atlas">' in page:
        from illuminate import install
        page = install(page, once, splice)
    return portable.page(page, (ART/'loading.html').read_text().strip())


def reading_edition(book):
    """Keep the actual philosophy readable in the archive even without a browser."""
    rows = ['## Hapa Protocol and Hapa Cards','',
            '[Hapa Protocol](index.html#protocol) · [Hapa Cards](index.html#cards) · '
            '[Sources and JSON for agents](index.html#protocol/sources)','',
            '**'+book['subtitle']+'**','',book['introduction'],'',book['purpose'],'']
    for i,c in enumerate(book['chapters'],1):
        f = c['figure']
        title = c['title'] if c['name'] == c['title'] else c['name']+' · '+c['title']
        rows += [f'### {i}. [{title}](index.html{c["route"]})','',c['lead'],'',
                 '**Why it matters**','',c['why'],'']
        for name,rule in c.get('stages',[]):
            rows += ['**'+name+'** — '+rule,'']
        rows += ['**'+c['how']+'**','']
        for para in c['paragraphs']:
            rows += [para,'']
        for part in [f]+c.get('features',[]):
            title = part['title']
            if 'kicker' in part:
                title = part['kicker']+' · '+title
            rows += ['**'+title+'**','',part.get('text',''),'']
            for name,detail,*rest in part.get('points',[]):
                code = ' `'+rest[0]+'`' if rest else ''
                rows += ['- **'+name+'** — '+detail+code]
            rows += ['',part.get('caption',''),'']
        if 'network' in c:
            example = c['network']
            rows += ['**'+example['title']+'**','',example['summary'],'']
            rows += ['- ['+name+'](index.html#star/'+sid+') — '+action
                     for sid,name,action in example['actors']]
            rows += ['',example['caption'],'']
        for key,tool,action,result in c.get('showcases',[]):
            rows += ['- ['+tool+'](index.html#star/'+book['footage'][key]['star']+') — '+action+'. '+result]
        rows += ['','**For agents** — '+c['agent'],'',
                 ' · '.join('['+text+'](index.html'+href+')' for text,href in c['links']),'',
                 'Sources — '+', '.join(book['sources'][key]['title'] for key in c['sources'])+'.','']
    rows += ['### '+book['ending']['title'],'',book['ending']['text'],'',book['ending']['closer'],'',
             '### Sources and the agent edition','',book['origin'],'',
             'The offline page contains this same reading in the `hapa-primer` JSON script. '
             'Its source notes identify file versions, Protocol Card IDs and original project documents. '
             'No live connection is required.']
    return re.sub(r'\n{3,}', '\n\n', '\n'.join(rows))


def guide(doc):
    doc = portable.guide(doc)
    start = '## Seven Chakra journeys'
    end = '## A first visit'
    instructions = (ART/'visit.md').read_text().strip()+'\n\n'+reading_edition(primer())+'\n\n'
    instructions += ('## The work behind Hapa\n\n'
        '[Explore Calder Wong’s Living Résumé](index.html#origins) inside the map. '
        'Explore [decisions and related reading](index.html#origins/resume/practice). Follow an exchange to the work it describes in [project history](index.html#origins/resume/builds) or [explore every node](index.html#origins/nodes). '
        'The [record library](index.html#origins/library) includes all published text and data. '
        'The [agent view](index.html#origins/agents) combines the map, principles, sources and reading edition. '
        'Use [Living-Resume.json](Living-Resume.json) with the origins index in [ecosystem.json](ecosystem.json). '
        'The pinned profile and the catalog open offline. External links need a connection. Check the date of each source.\n\n')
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
    cfg = dict(archiveMiB=48, out=str(output), rollback=parent, roster=str(back/queue),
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
    import atlas
    supplied = root/origins.FILE
    packet,body = origins.packet_at(supplied if supplied.exists() else origins.ROOT/BASE/origins.FILE)
    after = render(before,body)
    def metadata(h):
        return origins.parse(h.split(origins.KEY)[1].split('</script>')[0])
    expected = metadata(before)
    origins.attach(expected['sky'],packet,body)
    portable.sky(expected['sky'])
    check(metadata(after)==expected, 'unrelated embedded records changed')
    sky = expected['sky']
    target = staged/BASE/origins.FILE
    if not target.exists() or sha(target)!=origins.sha(body):
        save(target,body.decode())
    save(staged/BASE/'ecosystem.json',sky)
    save(staged/BASE/'Directory.md',atlas.render_directory(sky))
    check(len(after.encode()) < 25*1024**2, 'HTML preview budget')
    save(staged/entry,after)
    doc = BASE+'/README.md'
    save(staged/doc,guide((back/doc).read_text()))
    portable_demos = portable.demo_list((back/Demos).read_text())
    save(staged/Demos,portable_demos)
    check((staged/Demos).read_text()==portable_demos, 'demo references changed')
    for key, expected in parent.items():
        if key not in (doc,entry,Demos,'board.json',quests,archive,BASE+'/ecosystem.json',BASE+'/Directory.md',BASE+'/'+origins.FILE):
            check(sha(staged/key)==expected, 'unexpected staged asset '+key)
    edition = atlas.read_edition(staged)
    result = dict(packet=origins.sha(body),sourceCommit=packet['source']['revision'],atlas=edition['pin'],
                  html=sha(staged/entry),prior=parent[entry],guide=sha(staged/doc),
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
