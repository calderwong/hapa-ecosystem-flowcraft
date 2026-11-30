import hashlib, json, re, subprocess, sys, urllib.request
from pathlib import Path
OUT=Path(__file__).resolve().parents[1]
H=Path(sys.argv[1]).resolve()
MAP=H/'docs/NODE_MAP.md'
SECTIONS={
 'Front door and operations':'orientation','Primary app and work surfaces':'apps','AI, generation, music, and media':'media',
 'Reliability, coordination, identity, and trust':'operations','Cards, indexes, protocol, and world state':'data',
 'Archives and capsules':'archives'}
def put(path,data):
 (OUT/path).write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
def clean(t):
 t=str(t or '')
 t=re.sub(r'\[([^\]]+)\]\([^)]*\)',r'\1',t)
 t=re.sub(r'(?i)(?:[a-z][a-z0-9+.-]*://|www\.)[^\s<>"\x60]+','[reference omitted]',t)
 t=re.sub(r'(?i)\b(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?\b','loopback interface',t)
 t=re.sub(r'(?i)(?:^|(?<=[\s(\x60]))(?:~\/|\/(?:Users|home|private|tmp|var|Volumes|workspace|mnt)\/|\$HAPA_[A-Z_]+(?:\/)?)[^\s\x60<>)]*','[local reference]',t)
 t=re.sub(r'[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}','[contact omitted]',t)
 return re.sub(r'\s+',' ',t.replace('\x60','')).strip()
def slug(t):
 return re.sub('[^a-z0-9]+','-',t.lower()).strip('-')[:72]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
pin=subprocess.check_output(['git','-C',str(H),'rev-parse','HEAD'],text=True).strip()
def source_version(p):
 probe=subprocess.run(['git','-C',str(H),'show',pin+':'+str(p.relative_to(H))],capture_output=True)
 if probe.returncode:return 'local_generated' if p.is_relative_to(H/'site/generated') else 'local_untracked'
 return 'local_git_exact' if probe.stdout==p.read_bytes() else 'local_working_tree_differs'
alt={'.Overwatch':'overwatch','hapa_second_brain':'hapa-second-brain','Hapa Worldbuilding Wiki':'worldbuilding-wiki','Hapa Campfire':'hapa-campfire'}
ren={'hapa-node-space':'Node Space / Hapa front door','hapa-second-brain':'Hapa Second Brain','hapa-mlx-station':'MLX Station / Media Hub','worldbuilding-wiki':'Hapa Worldbuilding Wiki','hapa-overwind-node':'Overwind / Card Plane','hapa-lance-node':'Lance / retrieval','hapa-overcard':'Overcard','hapa-dev-proto':'Dev Proto','hapa-avatar-builder':'Avatar Builder','hapa-space':'Black Horizon Fleet','hapa-janus-world-node':'Janus World'}
domain=None; inventory={}
for i,line in enumerate(MAP.read_text().splitlines(),1):
 if line.startswith('## '):domain=SECTIONS.get(line[3:])
 if not domain or not line.startswith('| ') or line.startswith('| ---'):continue
 cell=[s.strip() for s in line.strip('|').split('|')]
 if len(cell)<5 or cell[0]=='Node':continue
 raw=clean(cell[0]); root,_,alias=raw.partition(' (')
 id=alt.get(root,slug(alias.rstrip(')') or root))
 inventory[id]={'id':id,'name':ren.get(id,root),'domain':domain,'maturity':clean(cell[2]),
  'role':clean(cell[3]),'context':clean(' | '.join(cell[4:]))[:720],
  'anchor':'NODE','line':i}
# Named supplemental nodes and non-service actors/stores. Never imply that a board alone establishes a runtime node.
supp=[
 ('overwatch-kanban','Overwatch Kanban','operations','observed','Append-only project and avatar coordination; board state is derived.','MIRROR'),
 ('quest-keeper','Quest Keeper','operations','observed','Consolidates local project boards; archive excluded from active work. Avatar registry is wider than Quest Keeper.','MIRROR'),
 ('tech-inbox','Tech Inbox / private GitHub mirror','operations','observed','Research handoffs and read-only sanitized board mirrors; no automatic inbound board edits.','MIRROR'),
 ('gmail-self-sends','Owner self-sent technology links','operations','configured','Owner-only entry point into research intake; not generic mailbox ingestion.','INBOX'),
 ('hapa-flowcraft','Hapa Flowcraft','apps','bounded','Native document editor; local-first collaboration has bounded release evidence.','FLOWCRAFT'),
 ('hapa-ecosystem-atlas','Hapa Ecosystem Flowcraft Atlas','orientation','observed','Versioned architecture projection, not a runtime authority or discovery daemon.','ATLAS'),
 ('hapa-awesome','Hapa Awesome','orientation','documented','Public directory and machine registry, not the entire private ecosystem.','ARCH'),
 ('hapa-fleet-compiler','Hapa Fleet Compiler','operations','documented','Builds derived fleet views from owner evidence; writes no truth into source repos.','ARCH'),
 ('hapa-avatar-dashboard','Avatar Dashboard','apps','documented','Separate dashboard identity; not the canonical Avatar Builder.','NODE'),
 ('pi-runtime','Pi native agent loop','operations','documented','Native task loop consumed by Hapa Harness; installing one harness does not grant model authority.','NODE'),
 ('overwind-postgres','Postgres · acknowledged Card history','data','documented','Owner ledger for admitted/acknowledged Card events and lineage only.','CARD'),
 ('overwind-redis','Redis · hot Card projection','data','documented','Rebuildable heads, streams and watermarks.','CARD'),
 ('overwind-elasticsearch','Elasticsearch · Card query projection','data','documented','Rebuildable fixed-watermark search, sorting and facets.','CARD'),
 ('hypercore-dht','Hypercore / HyperDHT','data','bounded','Transport and append-only toolkit; each application owns its protocol and evidence.','ARCH'),
 ('hapa-versus','Hapa VerseUs','world','bounded','Playable board tactics; friend build, replay and AI-vs-AI evidence are narrower than real two-home acceptance.','VERSUS'),
 ('hapa-audio-atlas','Hapa Audio Atlas','media','bounded','Audio evidence and alignment; distinguish written lyrics, recording versions and inferred analysis.','AUDIO'),
 ('hapa-living-light','Hapa Living Light','media','documented','Native visualizer and show authoring surface; keep song and show lineage separate.','NODE'),
 ('hapa-worldweaver','Hapa Worldweaver','world','planned','World authoring prototype; Papa’s Island integration not shown as live.','ATLAS'),
 ('hapa-echo-island','Hapa Echo Island','world','bounded','Local native cove and release-candidate evidence; packaged Web delivery not assumed.','ATLAS'),
 ('papas-island','Papa’s Island','world','planned','Place and worldbuilding program; not one verified application runtime.','ATLAS'),
 ('hapa-assetfurnace','Hapa AssetFurnace','media','bounded','Local asset/rig prototype; inspected asset does not establish game import.','ATLAS'),
 ('hapa-vault','Hapa Vault / private storage boundary','data','documented','Heavy media, weights and native databases are not source repositories.','ARCH')]
for id,name,domain,mat,role,anchor in supp:
 if id not in inventory:inventory[id]={'id':id,'name':name,'domain':domain,'maturity':mat,'role':role,'context':'','anchor':anchor}
for k in ['hapa-space','hapa-janus-world-node','hapa-spaceship-desktop-hijack','hapa-arena-node','sailing-duel-proto','hapa-game-generation-node','hapa-platos-prawn-shop']:
 if k in inventory:inventory[k]['domain']='world'

registry=json.load(urllib.request.urlopen('http://127.0.0.1:5181/v1/projects',timeout=8))['projects']
def is_avatar(p):return (p.get('subject') or {}).get('kind')=='avatar'
match={k:k for k in inventory}
match.update({'hapa':'hapa-node-space','hapa-worldbuilding-wiki':'worldbuilding-wiki','hapa-overwatch-kanban':'overwatch-kanban',
  'hapa-quest-keeper':'quest-keeper','hapa-tech-inbox':'tech-inbox','hapa-black-horizon-mvp':'hapa-space'})
rows=[]
for p in sorted(registry,key=lambda p:p['id']):
 if is_avatar(p):continue
 id=p['id']
 k=match.get(id) or match.get(re.sub(r'^hapa-app-','',id))
 # A name-only board is not promoted to an app node. IDs suffice for optional navigation.
 rows.append({'board_id':id,'active':bool(p.get('active',True)),'mapped_node':k,
  'url':'https://github.com/calderwong/hapa-tech-inbox/blob/main/boards/'+id+'.md'})
 if k:inventory[k].setdefault('boards',[]).append(id)
put('data/inventory.json',{'node_map_commit':pin,'node_map_sha256':sha(MAP),'source':'Hapa front door docs/NODE_MAP.md + named supplemental anchors','nodes':list(inventory.values()),'node_map_provenance':{'sha256':sha(MAP),'source_version':source_version(MAP)}})
put('data/board-register.json',{'scope':'Overwatch registered boards, read-only at collection. Avatar identifiers intentionally omitted.',
 'avatar_boards':sum(is_avatar(p) for p in registry),'projects':rows})
flows=[]
for p in sorted((H/'site/generated/protocol-flows').glob('*.json')):
 d=json.loads(p.read_text()); id=p.stem
 if id=='hapa-red-team-continuous-defense-loop':
  steps=[{'from':'Authorized scope','to':'Defensive review','layer':'REVIEW','label':'Confirm an owner-approved scope.'},
   {'from':'Defensive review','to':'Remediation','layer':'HANDOFF','label':'Prioritize secure defaults and owner-led remediation.'},
   {'from':'Remediation','to':'Evidence','layer':'DATA','label':'Keep findings and validation in the owning system.'}]
 else:
  steps=[]
  for k,v in enumerate(d.get('steps') or d.get('stages') or [],1):
   if isinstance(v,str):steps.append({'from':'Stage '+str(k),'to':'Stage '+str(k+1),'layer':'SEQUENCE','label':clean(v)[:400]});continue
   if 'source' in v and 'target' in v:
    steps.append({'from':clean(v['source'])[:100],'to':clean(v['target'])[:100],
     'layer':clean(v.get('layer')) or 'UNSPECIFIED','label':clean(v.get('label'))[:400]})
   else:
    steps.append({'from':clean(v.get('name'))[:100],'to':'Stage output','layer':'SEQUENCE',
     'label':clean(json.dumps(v.get('outputs',[]),ensure_ascii=False))[:350]})
 if not steps: raise ValueError(id+' contains no sequenced flow')
 flows.append({'id':id,'title':clean(d.get('name') or d.get('title') or id),'kind':'documented protocol, not a deployment assertion',
  'summary':clean(d.get('summary') or d.get('purpose'))[:700],
  'source':'site/generated/protocol-flows/'+p.name,'sha256':sha(p),'steps':steps,'source_version':source_version(p)})
put('data/protocol-routes.json',{'node_map_commit':pin,'routes':flows})
print(json.dumps({'nodes':len(inventory),'node_map_rows':sum('line' in v for v in inventory.values()),
  'boards':len(rows),'avatar_boards':sum(is_avatar(p) for p in registry),'routes':len(flows)}))

