"""Build the offline presentation at the existing edition seams, without re-collecting."""
import base64
import gzip
import hashlib
import io
import json
import re


def project_posters(art):
    """Compile reviewed, digest-addressed miniatures for the data-only reader."""
    pack = json.loads((art/'skill-posters.json').read_bytes())
    edition = art.parents[1]/'Hapa-Constellations'
    clips = json.loads((edition/'ecosystem.json').read_bytes())['clips']
    expected = {c['posterDigest'] for c in clips.values()
                if c.get('classification') == 'verified' and c.get('delivery') == 'relative'}
    if pack['schema'] != 'hapa.skill-posters/1' or set(pack['members']) != expected:
        raise ValueError('Refresh skill posters with node tools/pack-skill-posters.cjs --write')
    result, total = {}, 0
    for digest, record in sorted(pack['members'].items()):
        if not re.fullmatch('[0-9a-f]{64}',digest):
            raise ValueError('Invalid poster key')
        src = edition/'Clips'/(digest+'.jpg')
        body = base64.b64decode(record['payload'],validate=True)
        if (src.is_symlink() or src.stat().st_size > 262144 or
                hashlib.sha256(src.read_bytes()).hexdigest() != digest or
                hashlib.sha256(body).hexdigest() != record['digest'] or
                len(body)>1380 or body[:4]!=b'RIFF' or body[8:12]!=b'WEBP'):
            raise ValueError('Check the selected poster and its miniature: '+digest)
        result[digest] = record['payload']
        total += len(body)
    if total > 54*1024:
        raise ValueError('Review aggregate skill poster bytes')
    return result


def edition(css, js, art, *, snapshot=None):
    # Inline a single copy of each bounded, reviewed plate. The reader frame
    # receives the same illustration via its existing data-only asset path.
    values = []
    landscapes = ('observatory','archive','valley','study')
    landscapes += ('court-upper','court-lower')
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
    css += palette+'\n'+files(['sky.css','reference.css','journal.css','selection.css','wayfinding.css','learning.css','brief.css','forge.css','forge-fit.css','forge-draft.css','forge-decisions.css','forge-limits.css','forge-field.css','forge-consult.css','forge-history.css'])
    js += '\n'+files(['delivery.js','compass.js','sky-picker.js','learning.js','directory.js','atlas.js','plates.js','pathways.js','journal.js','talents.js','exhibits.js','skill-edition.js','skill-sheet.js','selection.js',
        'chakra-source.js','chakra-history.js','chakra-attribution.js','chakra-context.js','chakra-trials.js','chakra-workshop.js','chakra-formation.js','chakra-draft.js','chakra-run.js','chakra-sweep.js','chakra-field.js','chakra-consult.js','chakra-reviews.js','chakra-questions.js','chakra-fit.js','chakra-state.js','forge-reviews.js','forge-desk.js','forge-history.js','forge-attribution.js','forge-consult.js','forge-field.js','forge-decisions.js','forge-council.js','forge-limits.js','forge-reader.js','forge-fit.js','forge-draft.js','forge-formation.js','forge.js','forge-arena.js'])
    studies = {}
    for filename, marker in (('plates.json','PLATES_DATA'), ('brief.json','BRIEF_GUIDE'), ('chakra-measured.json','CHAKRA_MEASURED'),
                             ('chakra-decisions.json','DECISION_FIRST'), ('chakra-settings-repeat.json','DECISION_REPEAT'),
                             ('chakra-settings-transfer.json','DECISION_TRANSFER'),
                             ('chakra-scout.json','PARTY_REQUESTS'), ('chakra-scout-results.json','PARTY_REPORT'),
                             ('chakra-facts.json','CHAKRA_FACT_RESULTS'), ('chakra-handoff.json','CHAKRA_HANDOFF'), ('chakra-held.json','CHAKRA_HELD'),
                             ('chakra-pair-original.json','CHAKRA_PAIR_INITIAL'), ('chakra-pair-new.json','CHAKRA_PAIR_FRESH'),
                             ('chakra-field-examples.json','FIELD_EXAMPLES'), ('chakra-field-original.json','FIELD_INITIAL'),
                             ('chakra-field-short.json','FIELD_SHORT'), ('chakra-field-relay.json','FIELD_RELAY'), ('chakra-field-rounds.json','FIELD_ROUNDS'),
                             ('chakra-council.json','COUNCIL_CASES'), ('chakra-council-results.json','COUNCIL_STUDY'),
                             ('chakra-sweeps.json','CHAKRA_SWEEPS'), ('chakra-answers.json','TOOL_TASKS'), ('chakra-answer-results.json','TOOL_STUDY'),
                             ('chakra-runs.json','CHAKRA_RUNS'), ('activity-subjects.json','SKILL_SUBJECTS'),
                             ('disciplines.json','SKILL_DISCIPLINES'), ('connections.json','EDGE_NOTES')):
        payload = json.loads((art/filename).read_text())
        tag = '/* '+marker+' */null'
        if js.count(tag) != 1:
            raise ValueError('Missing or ambiguous reader data slot: '+marker)
        if filename.startswith('chakra-') and marker != 'CHAKRA_RUNS':
            studies[marker] = payload
            js = js.replace(tag, 'reports.'+marker)
            continue
        js = js.replace(tag, json.dumps(payload,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'))
    # Transport only. No compression of evidence or change to CLI inputs.
    raw = json.dumps(studies, ensure_ascii=False, separators=(',', ':')).encode()
    tag = '/* FORGE_STUDIES */null'
    if js.count(tag) != 1 or len(raw)>1024**2:
        raise ValueError('Review the size and location of Forge studies')
    encoded = io.BytesIO()
    with gzip.GzipFile(fileobj=encoded, mode='wb', mtime=0) as out:
        out.write(raw)
    bundle = dict(body=base64.b64encode(encoded.getvalue()).decode(),
                  digest=hashlib.sha256(raw).hexdigest(), size=len(raw))
    js = js.replace(tag, json.dumps(bundle, separators=(',', ':')))
    import skill_activity
    slot='/* SKILL_EVIDENCE */null'
    if js.count(slot)!=1:
        raise ValueError('Missing or ambiguous skill edition')
    edition=art.parents[1]/'Hapa-Constellations'
    import learning
    story_sky=json.loads((edition/'ecosystem.json').read_bytes())
    journeys={key:learning.journey(story_sky,key) for key in story_sky['cycles']}
    if js.count('/* LEARNING */null')!=1:
        raise ValueError('Missing or ambiguous example reader')
    js=js.replace('/* LEARNING */null',json.dumps(journeys,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c'))
    source=edition/skill_activity.NAME
    activity=None
    if snapshot is not None or source.exists() or source.is_symlink():
        records=json.loads((edition/'Living-Resume.json').read_bytes())['records']
        keys=[item['projectKey'] for item in records['github-portfolio.json']['projects']]
        activity=(skill_activity.validate(snapshot['activity'],keys,art)
                  if snapshot is not None else skill_activity.load(source,keys,art))
    js=js.replace(slot,json.dumps(activity,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'))
    import project_roles
    role_slot='/* PROJECT_ROLES */null'
    if js.count(role_slot)!=1:
        raise ValueError('Missing project evidence reader')
    roles=(project_roles.verify(activity,snapshot['roles']) if snapshot is not None
           else project_roles.load(art,activity))
    js=js.replace(role_slot,json.dumps(roles,separators=(',',':')))
    for feature in ('skill-paths','skill-card','skill-activity'):
        slot = '/* '+feature.upper().replace('-','_')+' */null'
        if js.count(slot) != 1:
            raise ValueError('Missing or ambiguous reader for '+feature)
        js = js.replace(slot, (art/(feature+'.js')).read_text().strip())
    frame = palette+'\n'+files(['character.css','skill-sheet.css','skill-paths.css','skill-card.css','skill-activity.css'])
    if '</' in frame or '<script' in frame:
        raise ValueError('Invalid inline reader style')
    # Inline just the thumbnails and compress the reader's style text. The
    # reader already uses gzip for the edition. Neither payload is executable.
    encoded = io.BytesIO()
    with gzip.GzipFile(fileobj=encoded, mode='wb', mtime=0) as out:
        out.write(frame.encode())
    for slot, value in (('CHARACTER_STYLE', base64.b64encode(encoded.getvalue()).decode()),
                        ('SKILL_POSTERS', project_posters(art))):
        name = '/* '+slot+' */null'
        if js.count(name) != 1:
            raise ValueError('Missing or ambiguous reader slot: '+slot)
        js = js.replace(name, json.dumps(value,separators=(',',':')))
    return css, js


def install(page, once, splice):
    """Link the historical map to maintained modules. The data and chart model stay intact."""
    for prior, current in [
        ("deckData[k].delivery==='relative'?mediaReels.poster[k]", "mediaReels.poster[k].startsWith('Clips/')?mediaReels.poster[k]"),
        ("if(deckData[key].delivery==='relative')return mediaReels.assets[key];", "if(mediaReels.assets[key].startsWith('Clips/'))return mediaReels.assets[key];"),
        ("const encoded=Uint8Array.from(atob(fiddle.audio),c=>c.charCodeAt(0));", "const encoded=await atlasDelivery.bytes(fiddle.audio);"),
    ]:
        if prior in page:
            page = once(page,prior,current)
    if "route.startsWith('#sky/brief?')?'#sky':route);" in page:
        page = once(page, "route.startsWith('#sky/brief?')?'#sky':route);",
                    "route.startsWith('#sky/brief?')?'#sky':route.startsWith('#index')?route.split('?')[0]:route);")
    if "    // Restore search shared" not in page and "   $('#query').oninput=" in page:
        page = once(page,"   $('#query').oninput=", """    // Restore search shared between tools and history, independent of their facets.
   const incomingQuery=new URLSearchParams(location.hash.split('?')[1]||'').get('q');
   if(incomingQuery!==null)$('#query').value=incomingQuery;
   $('#query').oninput=""")
    if "Project directory &nbsp; / &nbsp; 12 December 2026" in page:
        page=once(page,'Project directory &nbsp; / &nbsp; 12 December 2026','Star map &nbsp; / &nbsp; 12 December 2026')
    if 'function constellation(c){' in page:
        from pathlib import Path
        folder = Path(__file__).parent/'journeys'
        page = splice(page,'function constellation(c){','function skydome(){',
                      (folder/'constellation.js').read_text().rstrip()+'\n')
    if 'function currentBeat(){return atlasLearning.beat(' not in page:
        page=once(page,'function currentBeat(){return field.cycles[branch].beats[cursor]}',
                  'function currentBeat(){return atlasLearning.beat(branch,cursor)}')
        page=once(page,'label=field.cycles[branch].beats[i].title','label=atlasLearning.beat(branch,i).title')
        page=once(page,'const nextTitle=field.cycles[branch].beats[(cursor+1)%8].title;',
                  'const nextTitle=atlasLearning.beat(branch,(cursor+1)%8).title;')
        page=once(page,'label.textContent=currentBeat().captions[leg];','label.textContent=currentBeat().captions[leg];atlasLearning.legAt(leg);')
        page=once(page," a.querySelector('.leftWing').onclick"," atlasLearning.paint(s);\n a.querySelector('.leftWing').onclick")
        page=once(page,'Learning loop &nbsp; / &nbsp; From experience to action','Learning loop &nbsp; / &nbsp; Illustrated example')
        page=once(page,'Fictional story · Recorded app previews','Illustrated match · Separate app recordings')
        page=once(page,'<circle r="6" fill="#fff5cc"/>','<g class="rl-mini"><rect x="-10" y="-14" width="20" height="28" rx="3" fill="#081628" stroke="#ffe4a6" stroke-width="2"/><path d="M0 -10L6 0 0 10 -6 0Z" fill="none" stroke="#ffe4a6" stroke-width="1.6"/><circle r="2.8" fill="#fff5cc"/></g>')
    if 'const progress=calm?.52:phase' in page:
        page=once(page,'const progress=calm?.52:phase',
                  'const progress=calm?((cuts[leg-1]||0)+cuts[leg])/(2*cuts.at(-1)):phase')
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
    if 'if(chakraForge.draw(route))return;' not in page:
        page=once(page,'if(originsReader.draw(route))return;',
                  'if(originsReader.draw(route))return;if(chakraForge.draw(route))return;')
        page=once(page,'function titleOf(hash){','function titleOf(hash){\n if(chakraForge.owns(hash))return "Avatar Forge";')
    if '<a href="#forge">Forge</a>' not in page:
        page=once(page, '<nav aria-label="Atlas"><a href="#sky">Star map</a>',
                  '<nav aria-label="Atlas"><a href="#sky">Star map</a><a href="#forge">Forge</a>')
    if 'atlasPaths.explain(e)' not in page:
        page = once(page,'<p>${esc(e.what)}</p><small>${esc(e.reference)}</small></a>',
                    '<p>${esc(atlasPaths.explain(e)||e.what)}</p><small>${esc(e.reference)}</small></a>${atlasPaths.original(e)}')
    if " renderAtlasRoute(route);" in page:
        page = once(page, " renderAtlasRoute(route);",
                    " renderAtlasRoute(route.startsWith('#sky/brief?')?'#sky':route);")
    return page
