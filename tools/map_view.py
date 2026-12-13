"""Downstream, private Constellations edition. No collection, publication or board writes."""
import argparse
import copy
import hashlib
import json
import os
import re
from collections import Counter, defaultdict
from html import escape
from pathlib import Path
import identity
import projection
import journeys

def check(condition, message):
    if not condition:
        raise ValueError(message)

def sha(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()

def read(f):
    return json.loads(f.read_bytes())

def save(f, data):
    tmp=f.with_name(f.name+'.tmp')
    tmp.write_text(data if isinstance(data,str) else json.dumps(data,ensure_ascii=False,indent=1))
    tmp.replace(f)

def indexed(rows,k):
    found={r[k]:r for r in rows}
    check(len(found)==len(rows) and all(found),'missing or duplicate '+k)
    return found

def label(s):
    return re.sub(r'(^hapa|node$)','',identity.normal(s).replace('-',''))

def unique(rows, rules, names):
    seen=defaultdict(set)
    for r in rows:
        u=r['uid']
        policy=rules[u]
        check(policy.get('subtype') and policy.get('source') and policy.get('reason'),'missing distinction '+u)
        for n in [r['name'],r['star'],names[r['star']],*r.get('aliases',[]),*policy.get('also',[])]:
            key=label(n)
            if key: seen[key].add(u)
    for k,ids in seen.items():
        if len(ids)<2: continue
        for uid in ids:
            evidence=rules[uid].get('distinguish',{}).get(k,{})
            check(evidence.get('reason') and sorted(ids)==evidence.get('uids')
                  and evidence.get('source') and rules[uid]['subtype']==evidence.get('subtype'),
                  'review overlapping labels before placement '+k+' '+str(sorted(ids)))

def layers(snapshot,policy,names):
    data=copy.deepcopy(snapshot)
    rules=policy['reviews']
    rows=indexed(data['rows'],'uid')
    by_id=indexed(data['rows'],'star')
    check(set(rows)==set(rules) and set(by_id)==set(names),'mixed snapshot or missing disposition')
    expected=set()
    for uid,row in rows.items():
        rule=rules[uid]
        check(rule['star']==row['star'] and rule['kind']==row['kind'] and rule['declared']==row.get('declared')
              and rule['repos']==sorted(row['repos']),'source binding changed '+uid)
        if rule['category']=='capability':
            expected.add(uid)
        # Convert only a verified app formerly described by a role. Keep the raw record unchanged.
        if row['kind']=='role' and rule['category']=='capability':
            e=rule.get('appProof',{})
            check(e.get('type')=='independent workflow' and e.get('action') and e.get('output') and e.get('id'),
                  'role needs distinct app evidence '+uid)
            path=Path(e['path'])
            check(path.is_file() and sha(path)==e['sha256'],'changed app source '+uid)
            check(not identity.typed_child(row,[e]),'profile or media '+uid)
            row.update(kind='candidate',declared=e['id'])
            data['records'][uid]=dict(path=str(path),id=e['id'],sha=e['sha256'])
            rules={**rules,uid:dict(rule,kind='candidate',declared=e['id'],manifestHashes=[e['sha256']])}
    report=identity.plan(data,rules)
    check(not report['collisions'],'duplicate canonical claims '+str(report['collisions']))
    check(set(report['capabilityUIDs'])==expected,'unproven node '+str(expected-set(report['capabilityUIDs'])))
    identity.promote(report,sorted(expected))
    unique([rows[u] for u in sorted(expected)],rules,names)
    for d in report['decisions']:
        rule=rules[d['uid']]
        if d['category']=='role' and rule['category']=='child':
            check(rule['parent'] in by_id and by_id[rule['parent']]['uid'] in expected,'dependency needs owner')
            d.update(category='child',reason=rule['reason'])
        if d['category']=='alias':
            check(d['parent'] in by_id and rules[by_id[d['parent']]['uid']]['category'] in ('capability','role'),
                  'unresolved alias '+d['star'])
    return indexed(report['decisions'],'star')

def media(h):
    loc=re.search(r'const mediaReels\s*=\s*',h).end()
    reels,end=json.JSONDecoder().raw_decode(h,loc)
    return loc,reels,end

def adopt(path,stage,sky,by,reels,roster):
    take=read(path)
    key=path.stem
    clip=take['clip']
    star=clip['appId']
    r=roster[star]
    check(r['eligibility']=='eligible' and r['demoStatus']=='staged_review_pending' and
          not by[star].get('clips') and key not in sky['clips'],'occupied or out of scope '+star)
    for tag,suffix,ext,attr in [('assets','.mp4','.mp4','digest'),('poster','-cover.jpg','.jpg','posterDigest')]:
        original=path.with_name(key+suffix)
        check(sha(original)==clip[attr],'changed '+key)
        rel='Clips/'+clip[attr]+ext
        target=stage/rel
        if not target.exists(): os.link(original,target)
        check(sha(target)==clip[attr],'asset mismatch')
        reels[tag][key]=rel
    sky['clips'][key]=clip
    by[star]['clips']=[key]
    r.update(demoStatus='verified',selected=dict(key=key,digest=clip['digest'],seconds=clip['seconds']),
             nextAction='Keep this selected loop. New captures require a replacement decision.')
    for target in by[star]['targets']:
        if target['id']==r['actionId']: target['status']='Selected demo'

def balance(sky,roster,decisions):
    status=Counter()
    scope=Counter()
    layer=Counter()
    legacy=Counter()
    added=Counter()
    filtered=defaultdict(Counter)
    roster['openFilmIds']=[]
    for r in roster['rows']:
        d=decisions[r['nodeId']]
        cat=d['category']
        r.update(placement=cat,ownerStar=d.get('parent'),disposition=d['reason'])
        if cat!='capability' and r['eligibility']=='eligible' and not r.get('proofOwner'):
            check(r['demoStatus']=='open','unresolved worker ownership '+r['filmId'])
            held=cat in ('hold','workstream')
            r.update(reason=d['reason'],eligibility='deferred' if held else 'excluded',
                     demoStatus='evidence_needed' if held else 'out_of_video_scope',
                     nextAction='Resolve independent workflow.' if held else 'Retain as evidence only.')
        if r['demoStatus']=='open': roster['openFilmIds'].append(r['filmId'])
        layer[cat]+=1
        (legacy if d['legacy'] else added)[cat]+=1
        status[r['demoStatus']]+=1
        scope[r['eligibility']]+=1
        filtered['original' if d['legacy'] else 'additional'][r['eligibility']]+=1
    active=[r.get('proofOwner') or r['nodeId'] for r in roster['rows'] if r['eligibility']=='eligible']
    check(len(set(active))==len(active) and set(active)<={n['id'] for n in sky['nodes']},'unbound or duplicate film owner')
    # Count apps after resolving role-owned receipts. A viewer's old tour and its
    # source-review action are two records but occupy only one place in the map.
    native={r['nodeId']:r for r in roster['rows']}
    actions={r.get('proofOwner') or r['nodeId']:r for r in roster['rows'] if r['eligibility']=='eligible'}
    counts=dict(action=0,pending=0,card=0,deferred=0)
    for node in sky['nodes']:
        uid=node['id']
        if uid in actions:
            state='action' if actions[uid]['demoStatus']=='verified' else 'pending'
        else:
            state='deferred' if native[uid]['eligibility']=='deferred' else 'card'
        node['demoCoverage']=state
        counts[state]+=1
    check(counts['action']==status['verified'] and sum(counts.values())==len(sky['nodes']),'node coverage')
    roster['counts']=dict(all=len(decisions),current=status,scope=scope,**filtered)
    check(len(sky['nodes'])==layer['capability'] and len(sky['annotations'])==layer['role']
          and len(sky['inventory'])+layer['capability']+layer['role']==len(decisions),'layer totals')
    sky['coverage']=dict(verifiedUniqueNodesShown=layer['capability'],annotations=layer['role'],
                         reviewInventory=len(sky['inventory']),flagged=layer['hold'],legacy=legacy,added=added,
                         dispositions=layer,filming=roster['counts'],nodeDemos=counts)

def link_owner_actions(by,rs,clips):
    """Route a role's verified action to its app, retaining both quest receipts."""
    for source,r in rs.items():
        owner=r.get('proofOwner')
        if not owner or r['demoStatus']!='verified':
            continue
        role,app=by[source],by.get(owner)
        check(role['layer']=='role' and app and app['layer']=='capability' and
              rs[owner]['eligibility']!='eligible' and not app.get('primaryAction'),
              'ambiguous demo owner '+source)
        sel=r['selected']
        key=sel['key']
        check(role.get('clips')==[key] and clips[key]['appId']==source and
              clips[key]['digest']==sel['digest'],'incorrect role proof '+source)
        check(not app.get('clips') or (len(app['clips'])==1 and
              rs[owner]['demoStatus']=='illustration_only'),'would cover another action '+owner)
        app.update(primaryAction=key,actionFrom=source)
        role.update(actionOwner=owner)

def render(h,meta):
    sky=meta['sky']
    c=sky['coverage']
    n=c['verifiedUniqueNodesShown']
    a=c['annotations']
    i=c['reviewInventory']
    f=c['filming']
    demos=c['nodeDemos']
    # Reuse the original editorial renderer with the full source index for receipts.
    allrows=sky['nodes']+sky['annotations']+sky['inventory']
    legacy=c['legacy']
    raw=projection.render_index(h,{'sky':{'nodes':[dict(staged=j>=sum(legacy.values())) for j in range(len(allrows))]}})
    def patch(before,after):
        nonlocal raw
        check(before in raw,'source renderer changed '+before[:65])
        raw=raw.replace(before,after,1)
    patch('starById=new Map(allStars.map(n=>[n.id,n])),getStar=id=>starById.get(id)',
        """allRecords=[...allStars,...field.annotations,...field.inventory],starById=new Map(allRecords.map(n=>[n.id,n])),canonical=id=>Object.hasOwn(field.redirects,id)?field.redirects[id]:id,getStar=id=>starById.get(canonical(id))""")
    patch('const reelOrder=field.nodes.flatMap','const reelOrder=allRecords.flatMap')
    # The player indexes each physical clip once. Change only the card presentation.
    patch('const reelOrder=allRecords.flatMap(n=>n.clips||[]);',"""const reelOrder=allRecords.flatMap(n=>n.clips||[]);
for(const n of allRecords){
 if(n.primaryAction){n.priorTour=n.clips?.[0];n.clips=[n.primaryAction];n.filmStatus='verified'}
 if(n.actionOwner)n.clips=[];
}""")
    patch('getStar(info?.appId||id)','getStar(getStar(info?.appId)?.actionOwner||info?.appId||id)')
    patch("deckData[k].appId!==n.id?'Related clip", "deckData[k].appId!==n.id&&k!==n.primaryAction?'Related clip")
    patch('return fieldset+(clips?',"""const owner=getStar(n.actionOwner),origin=getStar(n.actionFrom);
 const destination=owner? `<a class="jump" href="${owner.href}">Watch in ${esc(owner.name)} ↗</a>` :
    origin? `<a class="jump" href="${origin.href}">How ${esc(origin.name)} works ↗</a>` : '';
 const tour=n.priorTour?`<details class="ioLine"><summary>Earlier browsing tour</summary>
   <button class="strip" data-show="${n.priorTour}" data-for="${n.id}">▶ ${esc(deckData[n.priorTour].name)}</button></details>`:'';
 return destination+fieldset+tour+(clips?""")
    patch('Recorded ${esc(info.capture.capturedAt.slice(0,10))}',
          """${typeof info.capture.capturedAt==='string' && info.capture.capturedAt.length>=10 ? 'Recorded '+esc(info.capture.capturedAt.slice(0,10)) : 'Recording date unavailable'}""")
    patch('function constellation(c){',"""const roleGem='<svg aria-hidden="true" viewBox="0 0 32 32"><path d="M16 2 30 16 16 30 2 16Z" stroke="#f4cc89" stroke-width="2.4" fill="#122035"/><circle cx="16" cy="16" r="3" fill="#f4cc89"/></svg>';
function constellation(c){""")
    patch('let a=region(c),feature=',"let a=region(c).concat(field.annotations.filter(n=>n.center===c)),feature=")
    patch('<sup>${a.length}</sup>','<sup>${region(c).length}</sup>')
    patch('data-star="${n.id}" href="${n.href}" aria-label="${esc(n.name)} · ${C(c).term}"',
        """${n.layer==='role'?'data-role':'data-star'}="${n.id}" href="${n.href}" aria-label="${n.layer==='role'?'Role · ':'Node · '}${esc(n.name)} · ${C(c).term}" """)
    patch('${dustIcon}${!j?',"""${n.layer==='role'?roleGem:dustIcon}${!j?""")
    patch('${dustIcon}<span>${esc(node.name)}',"""${node.layer==='capability'?dustIcon:roleGem}<span>${node.layer==='role'?'Role · ':node.layer==='capability'?'':'Reference · '}${esc(node.name)}""")
    patch("const hotSelector='a[data-star],","const hotSelector='a[data-star],a[data-role],")
    patch("document.querySelectorAll('[data-star]')","document.querySelectorAll('[data-star],[data-role]')")
    patch("getStar(el.dataset.star),hot","getStar(el.dataset.star||el.dataset.role),hot")
    patch('a[data-star="\'+a+\'"],a.orbitStar','a[data-star="\'+a+\'"],a[data-role="\'+a+\'"],a.orbitStar')
    patch('Hapa · 179 stars',f'{n} verified unique nodes shown')
    patch('Each star is an app, a service or a role. Pick one to see what it does and when you’d use it.',
          'Stars are tools you can use. Gold diamonds explain the people, ideas and relationships that connect them.')
    patch('Each star represents an app, service, component or role.', 'Stars identify distinct tools or services. Gold diamonds describe roles or concepts, such as Hapa Cards.')
    patch('${reelOrder.length} app clips',f"{f['current']['verified']} demos + {c['retainedClips']-f['current']['verified']} extras")
    patch('▶ Watch</button>', """▶ ${n.filmStatus==='illustration_only'?'Tour':n.filmStatus==='related_proof'?'Related':'Watch'}</button>""")
    patch('<div class="ribbon">',f"""<div role="navigation" class="skyLegend" aria-label="Map layers">
<a href="#index/nodes"><b>✧ {n}</b> nodes</a><a href="#index/roles"><b>◇ {a}</b> roles</a><a href="#index/inventory"><b>{i}</b> inventory</a>
<a href="#star/role-cards" class="sample">◇ What travels with a Hapa Card? ↗</a></div><div class="ribbon">""")
    patch('Find an app or demo',f'Find an app or demo · {c["retainedClips"]} clips')
    patch('Search the original sky and staged records by name, alias, repository or board ID. Staged entries await placement and demo review.',
        'Search tools by name, purpose or source. Switch to roles to see who does what, or open the inventory for aliases, attachments and unresolved entries.')
    patch('Review unresolved records ↗','Review inventory ↗')
    patch('../exceptions.json','#index/inventory')
    patch('<h2>What would you like to do?</h2>',f"""<div role="navigation" class="skyLegend" aria-label="Directory layers"><a href="#index/nodes">✧ {n} verified unique nodes shown</a><a href="#index/roles">◇ {a} role annotations</a><a href="#index/inventory">{i} inventory records</a><a href="#index/hold">{c['flagged']} awaiting review</a></div>
<p>Watch a tool change something on screen. <a class="jump" href="#index/action">{demos['action']} action demos ↗</a> ·
<a class="jump" href="#index/card">{demos['card']} cards without an action demo</a> ·
<a class="jump" href="#index/deferred">{demos['deferred']} waiting for evidence</a>{' · '+str(demos['pending'])+' in production' if demos['pending'] else ''}.
The player also keeps {c["illustrationClips"]} tours and {c["relatedClips"]} related clips. These extras never count as action demos.</p>
<h2>What would you like to do?</h2>""")
    start=raw.index('<select id="vis"')
    end=raw.index('</select>',start)
    choices=[('all',f'Nodes · {n}'),('roles',f'Roles · {a}'),('inventory',f'Inventory · {i}'),
        ('action',f"Action demos · {demos['action']}"),('card',f"Cards without an action demo · {demos['card']}"),
        ('deferred',f"Waiting for evidence · {demos['deferred']}"),
        ('film','With a clip in this atlas'),('demo','Apps with a demo link'),('public','Public repository'),('private','Private repository'),('other','No linked repository')]
    choices.extend((k,title+' · '+str(c['dispositions'][k])) for k,title in
        [('hold','Awaiting review'),('alias','Aliases'),('child','Dependent records'),('reference','References'),('workstream','Workstreams'),('evidence','Other evidence')]
        if k in c['dispositions'])
    choices.append(('evidence','Other evidence · '+str(c['dispositions']['inventory'])))
    raw=raw[:start]+'<select id="vis" aria-label="Map layer or source">'+''.join(f'<option value="{k}">{text}</option>' for k,text in choices)+raw[end:]
    patch('const result=allStars.filter(n=>',"""const subset=f==='roles'?field.annotations:f==='inventory'?field.inventory:f==='film'?allRecords:f==='evidence'?field.inventory.filter(n=>n.layer==='inventory'):['alias','child','reference','workstream','hold'].includes(f)?field.inventory.filter(n=>n.layer===f):allStars;
 const result=subset.filter(n=>""")
    patch("f==='all'||n.kind===f","f==='all'||(subset!==allStars&&f!=='film')||n.demoCoverage===f||n.kind===f")
    patch("$('#query').oninput=", """if(!restore&&['nodes','roles','inventory','hold','action','card','deferred'].includes(a)){
     $('#query').value='';$('#centerSelect').value='all';$('#vis').value=a==='nodes'?'all':a;
   }
   $('#query').oninput=""")
    patch("const nameTag=n=>n.kind===", """const nameTag=n=>n.layer==='role'?'◇ Role':n.layer!=='capability'?n.layer:n.kind===""")
    patch("const nearby=n=>field.edges.filter(e=>e.source===n.id||e.target===n.id),peer=(n,e)=>getStar(e.source===n.id?e.target:e.source);",
          "const nearby=n=>field.edges.filter(e=>canonical(e.source)===n.id||canonical(e.target)===n.id),peer=(n,e)=>getStar(canonical(e.source)===n.id?e.target:e.source);")
    raw=raw.replace("e.source===n.id?", "canonical(e.source)===n.id?").replace("item.e.source===obj.id?", "canonical(item.e.source)===obj.id?")
    patch("const titleFor=k=>deckData[k].name", """const titleFor=k=>(deckData[k].classification==='illustration_only'?'Tour · ':deckData[k].classification==='related_proof'?'Related · ':'')+deckData[k].name""")
    patch("const nearby=n=>field.edges.filter(e=>canonical(e.source)===n.id||canonical(e.target)===n.id)", "const nearby=n=>field.edges.filter(e=>canonical(e.source)!==canonical(e.target)&&(canonical(e.source)===n.id||canonical(e.target)===n.id))")
    patch('neighbors:allStars.filter','neighbors:allRecords.filter')
    patch('${nodeExamples(n)}${go}',"""${go}${!n.repo&&n.layer==='capability'?' <p class="sourceHint">No separate GitHub repository verified. See the source evidence below.</p>':''}
 ${n.dependencies?.length?'<div class="ioLine"><h4>Services used by '+esc(n.name)+'</h4>'+n.dependencies.map(k=>{const x=getStar(k);return '<a class="pin" href="'+x.href+'">'+esc(x.name)+' ↗</a><p>'+esc(x.summary)+'</p>'}).join('')+'</div>':''}
 ${n.layer==='role'?'<p class="sourceHint">◇ This card explains a role or idea on the map.</p>':''}
 ${n.layer!=='role'&&n.layer!=='capability'?'<p class="sourceHint">'+esc(n.disposition)+'</p>':''}
 ${nodeExamples(n)}
 ${n.aliases?.length?'<details><summary>Earlier names and related editions</summary>'+n.aliases.map(k=>{const x=starById.get(k);return '<p>'+esc(x.name)+' · '+esc(x.disposition)+'</p>'+(x.clips||[]).map(t=>'<button class="pin" data-for="'+n.id+'" data-show="'+t+'">▶ '+esc(deckData[t].name)+'</button>').join('')+x.receipts.map(([label,url])=>offsite(url,label)).join('')}).join('')+'</details>':''}""")
    patch("""'<div class="ioLine" style="overflow-wrap:anywhere"><h4>'+esc(n.category)""",
          """'<details class="ioLine" style="overflow-wrap:anywhere"><summary>Sources and demo evidence</summary><h4>'+esc(n.category)""")
    patch('Demo queue ↗</a></div>', 'Demo queue ↗</a></details>')
    patch("""<h4>Role source</h4>""","<h4>Source</h4>")
    start=raw.index('<p>The 179 stars include')
    end=raw.index('An observed or limited test',start)
    raw=raw[:start]+f"""<p>This edition shows {n} verified unique nodes, {a} role annotations and {i} other inventory entries. {c['flagged']} entries await an identity decision. The {len(sky['edges'])} recorded connections include design proposals. The inventory preserves source records, historical links and readings from earlier editions. """+raw[end:]
    patch('A host or a local component can be a star without its own GitHub repository.', 'A documented local capability may have no separate repository.')
    patch('</head>',"""<style>
.skyLegend{display:flex;height:auto;justify-content:flex-start;align-items:center;gap:.6rem 1rem;flex-wrap:wrap;font-size:13px;margin:1.25rem 0;line-height:1.45}
.skyLegend a{display:inline-block;color:#e9e3d1;text-decoration:none;border-bottom:1px dotted #b99b62;padding:.22em 0}
.skyLegend a:is(:focus-visible,:hover){color:white;border-bottom:1px solid #fff}
.skyLegend b,.skyLegend .sample{color:#f9d492}.skyLegend .sample{flex-basis:100%;border:none}
.orrery .speck[data-role]{--size:1.8cqw!important;filter:none}
.orrery .speck[data-role] svg{min-width:12px;min-height:12px;opacity:.94}
.orrery .speck[data-role]:focus-visible{outline:2px solid #fff;border-radius:6px;outline-offset:3px}
.stories .sourceHint{font-size:14px;color:#ffdc9d;line-height:1.5}.directory .skyLegend{display:flex;grid-template-columns:none}
</style></head>""")
    page=re.sub(r'(<script id="atlas-data" type="application/json">).*?</script>',lambda m:m[1]+projection.serialize(meta)+'</script>',raw,count=1,flags=re.S)
    return journeys.render(page)

def film_list(h,sky,rows,films,by,roster):
    # Pair every historic route, filter out inactive targets by default.
    h=projection.queue(h,dict(sky,nodes=list(by.values())),rows,films)
    tot=roster['counts']
    f=tot['scope']
    s=tot['current']
    h=re.sub(r'<p class="intro">.*?</div>',f'''<p class="intro">One clear, looping action per eligible tool. Earlier recordings stay available even when a workflow moves under its host. Select a card to play it.</p><div class="score"><span><strong>{s['verified']} / {f['eligible']}</strong> selected demos</span><span><strong>{s['open']}</strong> available</span><span><strong>{s['reserved']}</strong> assigned</span><span><strong>{s['staged_review_pending']}</strong> in review</span><span><strong>{f['deferred']}</strong> deferred</span><span><strong>{f['excluded']}</strong> excluded</span></div>''',h,count=1,flags=re.S)
    h=h.replace('Show 27 verified demos','Show '+str(s['verified'])+' action demos')
    h=h.replace('<section id="featured"', '<p>Featured footage includes guided tours. Only actions with a visible result count toward the demo goal.</p><section id="featured"')
    h=re.sub(r'Show \d+ verified demos',f"Show {s['verified']} selected demos",h)
    h=h.replace('The original shot list comes first. Staged entries need scope review before recording.',
       'The list opens on eligible targets. Use the status menu for deferred or excluded records and the reason for each decision.')
    labels={'illustration_only':'Illustration only','related_proof':'Related example','verified':'Selected','open':'Available','reserved':'Assigned','staged_review_pending':'Review candidate',
            'out_of_video_scope':'Excluded','evidence_needed':'Deferred'}
    tracks={r['filmId']:r for r in roster['rows']}
    def convert(m):
        r=tracks[m[1]]
        item=m[0]
        status=r['demoStatus']
        attr='data-eligibility="'+r['eligibility']+'" data-stage="'+status+'"'
        item=re.sub('data-stage="[^"]+"',attr,item,1)
        item=re.sub('<em>.*?</em>',lambda _: '<em>'+labels[status]+'</em>',item,count=1)
        node=by[r['nodeId']]
        if status in ('open','reserved','staged_review_pending') and r.get('priorAction') and r.get('action'):
            # Propagate the editor's revised brief to both the card and its recording directions.
            # The original stays on the board and in the revision history.
            current='<p>'+escape(r['action'])+'</p><details><summary>What to verify</summary><p>'+escape(r['reason'])+'</p><p>'+escape(r['nextAction'])+'</p><code>'+escape(r['filmId'])+'</code></details>'
            item,n=re.subn(r'(<h3>.*?</h3>).*?<details>.*?<code>film-[^<]*</code></details>',
                           lambda found: found[1]+current,item,count=1,flags=re.S)
            check(n==1,'missing updated brief slot '+r['filmId'])
        if status in ('illustration_only','related_proof') and r.get('selected'):
            item=item.replace('</h3>','</h3><p>'+escape(r['reason'])+'</p>',1)
            item=item.replace('Verified clip',labels[status]).replace('Watch clip','Watch example')
        if status=='verified':
            clip=sky['clips'][r['selected']['key']]
            item=re.sub('data-source="[^"]+"','data-source="Verified clip"',item,count=1)
            # Keep the historic planning intent under its own caption rather than issuing a second shoot.
            end=item.find('<details>')
            if end>0:
                item=item[:item.index('<h3>')]+'<h3>'+escape(node['name'])+'</h3><h4>'+escape(clip['name'])+'</h4><p>'+escape(clip['description'])+'</p>'+item[end:]
                item=re.sub(r'<details><summary>[^<]*</summary>.*?<code>film-[^<]*</code></details>','',item,count=1,flags=re.S)
            item=item.replace('Open the card ↗','Watch the action ↗')
            if node.get('actionOwner'):
                app=by[node['actionOwner']]
                item=item.replace('index.html#star/'+node['id']+'"','index.html#star/'+app['id']+'"')
                item=item.replace('<h3>'+escape(node['name'])+'</h3>',
                                  '<h3>'+escape(app['name'])+' · '+escape(node['name'])+'</h3>')
        if status in ('evidence_needed','out_of_video_scope','illustration_only') and not r.get('selected'):
            return item.split('</h3>',1)[0]+'</h3><p>'+escape(r['reason'])+'</p><p>'+escape(r['nextAction'])+'</p><a href="Hapa-Constellations/index.html#star/'+r['nodeId']+'">Inspect record ↗</a></article>'
        return item
    h=re.sub(r'<article data-uid="[^"]+" id="(film-[^"]+)".*?</article>',convert,h,flags=re.S)
    h=re.sub(r'<select aria-label="Status" id="stage">.*?</select>',
             '<select aria-label="Status" id="stage"><option value="">Eligible targets</option><option value="any">All records</option>'+
             ''.join(f'<option value="{k}">{title} · {s[k]}</option>' for k,title in labels.items())+'</select>',h)
    h=re.sub(r"\(!c\|\|\(c==='open'\?.*?:c===d.stage\)\)", "(!c?d.eligibility==='eligible':c==='any'||c===d.stage)",h)
    h=h.replace("get('stage').value='done'","get('stage').value='verified'").replace("+' quests'","+' records'")
    h=h.replace("if(location.hash==='#watch')selectFinished();",
       """function jump(){if(location.hash==='#watch')selectFinished();else if(location.hash.startsWith('#film-')){
       const el=get(location.hash.slice(1));if(el){filters.forEach(f=>f.value='');get('stage').value=el.dataset.stage;refresh();el.scrollIntoView({block:'center'})}}}
       addEventListener('hashchange',jump);jump();""")
    h=h.replace("Original HTML snapshot, status refreshed from screening board","Original board baseline")
    check(set(re.findall(r'id="(film-[^"]+)"',h))==set(tracks),'queue IDs differ')
    check("d.eligibility===" in h,'queue filter missing')
    h=re.sub(r'<a href="Hapa-Constellations/index.html#star/([^"]+)" class="slide">.*?</a>',
      lambda m:m[0].replace('<small>','<small>'+('Tour · ' if by[m[1]].get('filmStatus')=='illustration_only' else 'Demo · '),1),h,flags=re.S)
    return h

BASE=projection.BASE
Demos=BASE+'-Demos.html'
def link_tree(src,dst):
    for f in src.rglob('*'):
        check(not f.is_symlink(),'unexpected link')
        if f.is_file():
            t=dst/f.relative_to(src)
            t.parent.mkdir(parents=True,exist_ok=True)
            if not t.exists(): os.link(f,t)

def build(root,edition):
    cfg=read(root/'inputs.json')
    policy=read(root/'review.private.json')
    baseline=Path(cfg['editorialInput']) if 'editorialInput' in cfg else root/'rollback'
    out=root/'staged'
    dest=out/BASE
    check(sha(edition/'crosswalk.json')==policy['snapshot'],'stale decisions')
    snapshot=read(edition/'crosswalk.json')
    original=read(baseline/BASE/'ecosystem.json')
    h=(baseline/BASE/'index.html').read_text()
    meta=json.loads(h.split('id="atlas-data" type="application/json">')[1].split('</script>')[0])
    check(meta['sky']==original,'mixed base')
    screen=read(Path(cfg['board']))
    films=indexed(screen['films'],'node')
    roster=read(Path(cfg['roster']))
    rs=indexed(roster['rows'],'nodeId')
    check(sha(Path(cfg['roster']))==cfg['rosterSha'],'roster changed')
    for p in policy['adoptions']:
        pick=read(Path(p))['clip']
        record=rs[pick['appId']]
        if record['demoStatus']=='verified':
            check(record['selected']['digest']==pick['digest'],'prior adoption mismatch')
            record.update(demoStatus='staged_review_pending',selected=None)
    indexed(roster['rows'],'filmId')
    sky=read(edition/BASE/'ecosystem.json')
    by=indexed(sky['nodes'],'id')
    rows=indexed(snapshot['rows'],'star')
    check(set(rows)==set(by)==set(rs),'unmatched roster')
    check(set(films)=={k for k,v in rows.items() if not v.get('staged')},'mixed board')
    check(all(e in sky['edges'] for e in original['edges']),'lost edge')
    sky['clips']=original['clips']
    for old in original['nodes']:
        k=old['id']
        by[k].update(old)
        sel=rs[k].get('selected')
        check(bool(sel)==bool(old.get('clips'))==(films[k]['column']=='done'),'stale film '+k)
        if sel:
            check(old['clips']==[sel['key']] and sky['clips'][sel['key']]['digest']==sel['digest'],'edition mismatch')
    for k,t in policy['cards'].items(): by[k].update(t)
    decisions=layers(snapshot,policy,{k:n['name'] for k,n in by.items()})
    sky.update(nodes=[],annotations=[],inventory=[],redirects={})
    for k,n in by.items():
        r=rows[k]
        d=decisions[k]
        check(n['stable']==r['uid']==rs[k]['stable'] and rs[k]['filmId']=='film-'+k,'identity mismatch '+k)
        category=d['category']
        n.update(layer=category,staged=category not in ('capability','role'),disposition=d['reason'])
        if category=='capability':
            rule=policy['reviews'][r['uid']]
            check(not r.get('staged') or k in policy['cards'],'missing readable card '+k)
            if n['kind']=='Staged' or r['kind']=='role':
                n['kind']='Repository' if n.get('repo') else rule['subtype'].capitalize()
                n['basis']=rule['subtype'].capitalize()
            if 'appProof' in rule:
                e=rule['appProof']
                n['receipts'].append(['Local source',Path(e['path']).as_uri()])
                n['sourceHash']=e['sha256']
            n['identity']=dict(family=d['family'],subtype=rule['subtype'],claims=d['claims'],repositories=r['repos'])
            sky['nodes'].append(n)
        elif category=='role': sky['annotations'].append(n)
        else:
            sky['inventory'].append(n)
            if category=='alias':
                other=by[d['parent']]
                other.setdefault('aliases',[]).append(k)
                other['lookup']+=' · '+n['name']+' · '+n['lookup']
                sky['redirects'][k]=d['parent']
            if category=='child' and d['parent'] in by:
                n['owner']=d['parent']
                if policy['reviews'][r['uid']]['subtype']=='dependency':
                    by[d['parent']].setdefault('dependencies',[]).append(k)
                    n['seeAlso']=d['parent']
        if d.get('parent'): n['parent']=d['parent']
    for center,house in sky['houses'].items():
        members=[n['id'] for n in sky['nodes'] if n['center']==int(center)]
        house[2]=' '.join(([k for k in house[2].split() if k in members]+[k for k in members if k not in house[2].split()])[:3])
    for c in sky['cycles'].values():
        for beat in c['beats']:
            check(all(by[k]['layer'] in ('role','capability') for k in [beat['focus'],*beat['route']]),'missing loop stop')
    link_tree(baseline/BASE,dest)
    start,reels,end=media(h)
    for p in policy['adoptions']:
        adopt(Path(p),dest,sky,by,reels,rs)
    for row in rows.values():
        row['targets']=by[row['star']]['targets']
        row['center']=by[row['star']]['center']
    chosen=[]
    for n in by.values():
        for key in n.get('clips',[]):
            clip=sky['clips'][key]
            check(key==rs[n['id']]['selected']['key'],'clip not in roster')
            chosen.append(clip['digest'])
            for tag,attr in [('assets','digest'),('poster','posterDigest')]:
                path=reels[tag][key]
                if clip.get('delivery')=='relative':
                    check(path.startswith('Clips/') and '..' not in path and sha(dest/path)==clip[attr],'linked file drift')
                else:
                    import base64
                    check(hashlib.sha256(base64.b64decode(path)).hexdigest()==clip[attr],'embedded drift')
    check(len(chosen)==len(set(chosen)),'duplicate media')
    balance(sky,roster,decisions)
    check(len(chosen)==sum(bool(r['selected']) for r in rs.values()),'film counts')
    for n in by.values():
        r=rs[n['id']]
        n['filmStatus']=r['demoStatus']
        for key in n.get('clips',[]):
            clip=sky['clips'][key]
            clip['classification']=r['demoStatus']
            if r['demoStatus']!='verified':
                clip['kind']=('Illustration only' if r['demoStatus']=='illustration_only' else 'Related proof')+' · '+clip['kind']
    link_owner_actions(by,rs,sky['clips'])
    sky['coverage']['retainedClips']=len(chosen)
    sky['coverage']['illustrationClips']=sum(bool(r['selected']) and r['demoStatus']=='illustration_only' for r in rs.values())
    sky['coverage']['relatedClips']=sum(bool(r['selected']) and r['demoStatus']=='related_proof' for r in rs.values())
    roster['changes'].append(dict(prior=sha(Path(cfg['roster'])),source=policy['snapshot'],
                                  adopted=[read(Path(p))['clip']['appId'] for p in policy['adoptions']]))
    sky['sources']['scope']='Private editorial map. Use coverage for counts. Source observations are independent of deployment, rights and publication.'
    meta['sky']=sky
    page=render(h[:start]+projection.serialize(reels)+h[end:],meta)
    demos=film_list((baseline/Demos).read_text(),sky,list(rows.values()),films,by,roster)
    save(dest/'ecosystem.json',sky)
    save(dest/'index.html',page)
    save(out/Demos,demos)
    save(out/'demo-roster.private.json',roster)
    save(out/'decisions.private.json',decisions)
    c=sky['coverage']
    summary=f"{len(sky['nodes'])} verified unique nodes shown · {len(sky['annotations'])} roles · {len(sky['inventory'])} inventory records ({c['flagged']} awaiting review) · {len(chosen)} retained clips including {roster['counts']['current']['verified']} action demos"
    guide=(baseline/BASE/'README.md').read_text().replace('Each of the 179 stars includes','Each node includes')
    guide=guide.replace('Each card and the demo gallery show one selected clip per filmed node.', 'Action demos, UI tours and supporting examples are labeled separately. Only one action demo per verified owner counts.')
    guide=guide.replace('## A first visit',summary+'\n\nGold diamonds explain roles. Select a role, such as [Hapa Cards](index.html#star/role-cards), to follow its connections. The [inventory](index.html#index/inventory) preserves evidence and earlier names. The original board cohort and repository counts below are historical.\n\n## A first visit')
    save(dest/'README.md',journeys.guide(guide))
    lines=['# Hapa directory',summary,'[Map](index.html#sky) · [Evidence](index.html#index/inventory)']
    for name,items in [('Verified nodes',sky['nodes']),('Role annotations',sky['annotations']),('Other records',sky['inventory'])]:
        lines.append('## '+name)
        for n in sorted(items,key=lambda n:n['name'].casefold()):
            title=escape(n['name']).replace('[','(').replace(']',')')
            links=' · [Repository]('+n['repoLink']+')' if n.get('repoLink') else ''
            links+=' · [Demo]('+n['demo']+')' if n.get('demo') else ''
            links+=' · [Watch](index.html'+n['href']+')' if n.get('clips') else ''
            lines.append('['+title+'](index.html'+n['href']+')'+links+'  \n'+escape(n['disposition'] if n['staged'] else n['summary']))
    save(dest/'Directory.md','\n\n'.join(lines)+'\n')
    print(json.dumps(c))

if __name__=='__main__':
    os.umask(0o077)
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('private',type=Path)
    parser.add_argument('edition',type=Path)
    args=parser.parse_args()
    build(args.private.resolve(),args.edition.resolve())
