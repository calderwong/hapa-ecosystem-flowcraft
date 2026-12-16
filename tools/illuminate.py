"""Build the offline presentation at the existing edition seams, without re-collecting."""
import base64
import json


def edition(css, js, art):
    # Inline a single copy of each bounded, reviewed plate. The reader frame
    # receives the same illustration via its existing data-only asset path.
    values = []
    landscapes = ('observatory','archive','valley','study')
    for name in (*landscapes,'turn-language-garden','skill-four-count-reading',
                 'capability-novel-wisdom','protocol-raw-turn-lineage'):
        sky = name in landscapes
        data = (art/'art'/(name+('.webp' if sky else '.jpg'))).read_bytes()
        matched = data[8:12]==b'WEBP' if sky else data.startswith(b'\xff\xd8')
        if not matched or len(data)>245760:
            raise ValueError('Invalid or oversized atlas illustration: '+name)
        kind = 'webp' if sky else 'jpeg'
        values.append('--plate-'+name+':url("data:image/'+kind+';base64,'+
                      base64.b64encode(data).decode('ascii')+'")')
    css += '\n:root{'+';'.join(values)+'}\n'
    files = lambda keys: '\n'.join((art/k).read_text() for k in keys)
    palette = files(['palette.css','exhibits.css'])
    css += palette+'\n'+files(['sky.css','reference.css','journal.css','selection.css'])
    js += '\n'+files(['compass.js','atlas.js','plates.js','pathways.js','journal.js','exhibits.js','talents.js','skill-sheet.js','selection.js'])
    for filename, marker in (('plates.json','PLATES_DATA'), ('brief.json','BRIEF_GUIDE'),
                             ('disciplines.json','SKILL_DISCIPLINES'), ('connections.json','EDGE_NOTES')):
        payload = json.loads((art/filename).read_text())
        tag = '/* '+marker+' */null'
        if js.count(tag) != 1:
            raise ValueError('Missing or ambiguous reader data slot: '+marker)
        js = js.replace(tag, json.dumps(payload,ensure_ascii=False).replace('<',r'\u003c'))
    frame = palette+'\n'+files(['character.css','skill-sheet.css'])
    if '</' in frame or '<script' in frame:
        raise ValueError('Invalid inline reader style')
    js = js.replace('/* CHARACTER_STYLE */null', json.dumps(frame))
    return css, js


def install(page, once, splice):
    """Link the historical map to maintained modules. The data and chart model stay intact."""
    if 'function renderAtlasRoute(' not in page:
        hook = 'function draw(route=location.hash){'
        page = once(page,hook,hook+'''
 atlasDesign.enter(route);
 renderAtlasRoute(route);
 atlasDesign.arrive(route);
}
function renderAtlasRoute(route){''')
        page = splice(page," $('#resultList').innerHTML=result.map", '\n}'," atlasDesign.list(result);")
        page = once(page, '<a href="#index">Directory</a><a href="#map/4">',
                    '<a href="#index">Directory</a><a href="#origins">Living résumé</a><a href="#map/4">')
        page = page.replace('Filtering does not remove data from this private file. ',
                            'Filters change what you see. The complete published directory stays available offline. ')
        page = page.replace('Ecosystem Flowcraft evidence · private','Ecosystem Flowcraft evidence')
    if 'atlasPaths.explain(e)' not in page:
        page = once(page,'<p>${esc(e.what)}</p><small>${esc(e.reference)}</small></a>',
                    '<p>${esc(atlasPaths.explain(e)||e.what)}</p><small>${esc(e.reference)}</small></a>${atlasPaths.original(e)}')
    if " renderAtlasRoute(route);" in page:
        page = once(page, " renderAtlasRoute(route);",
                    " renderAtlasRoute(route.startsWith('#sky/brief?')?'#sky':route);")
    return page
