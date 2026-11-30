import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createContext,runInContext} from 'node:vm';
import {execFileSync} from 'node:child_process';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=process.argv[2];
if(!source)throw Error('Use node tools/build.mjs <Flowcraft checkout>');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const write=(f,v)=>fs.writeFileSync(path.join(root,f),v);
const parsed=f=>JSON.parse(read(f));
const digest=b=>createHash('sha256').update(b).digest('hex');
const pin=execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
const gitRead=f=>execFileSync('git',['-C',source,'show',pin+':'+f],{encoding:'utf8',maxBuffer:10*1024*1024});
const engine=gitRead('src/app/engine.js'), offline=gitRead('index.html');
const vm=createContext({console});
runInContext(engine,vm);
const E=vm.FlowEngine;
if(!E?.validate)throw Error('Flowcraft validator unavailable');
const {nodes}=parsed('data/inventory.json'), node=new Map(nodes.map(x=>[x.id,x]));
const registry=parsed('data/board-register.json');
const routes=parsed('data/protocol-routes.json').routes;
const domain={
 orientation:['Orientation and onboarding','blue'],
 operations:['Operations, coordination and trust','amber'],
 apps:['Authoring, avatars and work surfaces','violet'],
 media:['Models, assets, music and media','rose'],
 data:['Cards, storage and retrieval','teal'],
 world:['Worlds, simulations and games','blue'],
 archives:['Archives and capsules','slate']
};
const quality={
 observed:['Observed at stated boundary','#34D399',false],bounded:['Bounded test / release evidence','#60A5FA',false],
 documented:['Documented, not rerun','#94A3B8',true],offline:['Offline only','#B8A2FA',true],
 configured:['Configured, no live receipt','#EAB308',true],planned:['Planned or not connected','#FB7185',true]
};
const edges=read('data/relationships.tsv').trim().split('\n').filter(l=>l&&!l.startsWith('#')).map((l,i)=>{
 const p=l.split('|');
 if(p.length!==6||!node.has(p[0])||!node.has(p[1])||!quality[p[3]])throw Error('Invalid relationship row '+i);
 const [from,to,layer,status,label,anchor]=p;
 return {id:'r-'+digest(p.slice(0,4).join(':')).slice(0,12),from,to,layer,status,label,source:anchor};
});
if(new Set(edges.map(x=>x.id)).size!==edges.length)throw Error('Duplicate relationship');
const linked=new Set(edges.flatMap(x=>[x.from,x.to]));
const results=[];
function label(n){return n.name.length<=35?n.name:n.name.replace(/(.{23,34})\s/,'$1\n');}
function ns(n,x,y,additional=''){
 const store=/^(overwind-|hapa-vault|hapa-second-brain|worldbuilding-wiki)/.test(n.id);
 const status=n.maturity==='planned'?'idea':n.maturity==='observed'?'active':'none';
 return {id:n.id,type:store?'database':'process',label:label(n),
  notes:[n.role,n.context,'Maturity: '+n.maturity,'Evidence: '+n.anchor+(n.line?' at Node Map line '+n.line:''),
   n.boards?.length?'Boards: '+n.boards.join(', '):'',linked.has(n.id)?'':'Inventory only: connectivity not independently mapped.',additional].filter(Boolean).join('\n\n'),
  x,y,w:245,h:79,color:domain[n.domain][1],status};
}
function es(e,short=false){
 const [state,color,dashed]=quality[e.status];
 return {id:e.id,from:e.from,to:e.to,fromPort:'auto',toPort:'auto',
  label:short?e.layer+' · '+e.status:e.layer+' · '+e.status+' · '+e.label.slice(0,115),color,dashed};
}
function doc(id,title,description,nodes,edges,view={x:60,y:60,k:0.65}){
 const f={format:'flowcraft',version:6,id,title,description,nodes,edges,assets:[],view};
 return E.validate(f);
}
function save(p,d,kind,summary){
 if(d.nodes.length===0)throw Error('Empty chart');
 const file='diagrams/'+p+'.flowcraft.json';
 const text=JSON.stringify(d,null,2)+'\n';
 const reread=E.validate(text);
 if(reread.nodes.length!==d.nodes.length||reread.edges.length!==d.edges.length)throw Error('Unexpected import difference');
 write(file,text);
 results.push({file,title:d.title,kind,summary,nodes:d.nodes.length,edges:d.edges.length,sha256:digest(text)});
}
const overviewSlots=[
 ['hapa-node-space',0,0],['hapa-dev-proto',1,0],['hapa-mlx-station',2,0],['hapa-avatar-node',3,0],
 ['worldbuilding-wiki',0,1],['hapa-lance-node',1,1],['hapa-overwind-node',2,1],['overwind-postgres',3,1],
 ['hapa-second-brain',0,2],['hapa-harness',1,2],['overwind-redis',2,2],['overwind-elasticsearch',3,2],
 ['overwatch',0,3],['overwatch-kanban',1,3],['quest-keeper',2,3],['tech-inbox',3,3],
 ['hapa-avatar-builder',0,4],['hapa-overcard',1,4],['hapa-writers-room',2,4],['hapa-roomlet',3,4],
 ['hapa-flowcraft',0,5],['hypercore-dht',1,5],['hapa-versus',2,5],['hapa-ecosystem-atlas',3,5]
];
const ovNodes=overviewSlots.map(([id,x,y])=>ns(node.get(id),x*360,y*150));
const ovIds=new Set(ovNodes.map(n=>n.id));
const ovSkip=new Set(['hapa-node-space:hapa-flowcraft','hapa-dev-proto:hapa-overwind-node','hapa-harness:overwatch-kanban','hapa-writers-room:hapa-second-brain','tech-inbox:overwatch-kanban','hapa-flowcraft:hapa-ecosystem-atlas','hapa-overwind-node:hapa-lance-node','hapa-second-brain:hapa-overwind-node']);
const ovEdges=edges.filter(e=>ovIds.has(e.from)&&ovIds.has(e.to)&&!ovSkip.has(e.from+':'+e.to));
const overview=doc('hapa-overview','Hapa Ecosystem · Overview','Navigate with the seven domain charts and protocol routes linked in README. Arrows show the named exchange, not unconditional dependencies. Green/blue solid: observed/bounded. Dashed: documentary, offline, configured or planned; verify before relying on it.',ovNodes,ovEdges.map(e=>es(e,true)),{x:48,y:82,k:0.64});
save('overview',overview,'start','Core ownership, orientation, work, media, Card truth and collaboration.');
const containers=[];
for(const [key,[title]] of Object.entries(domain)){
 const members=nodes.filter(n=>n.domain===key).sort((a,b)=>a.name.localeCompare(b.name));
 const set=new Set(members.map(n=>n.id));
 const chosen=edges.filter(e=>set.has(e.from)||set.has(e.to));
 const ext=[...new Set(chosen.flatMap(e=>[e.from,e.to]))].filter(e=>!set.has(e)).map(k=>node.get(k));
 const local=members.map((n,i)=>ns(n,i%4*355,Math.floor(i/4)*136));
 const y=(Math.ceil(members.length/4)+1)*136;
 const extern=ext.map((n,i)=>ns(n,i%4*355,y+Math.floor(i/4)*136,'Cross-domain reference, not part of this domain inventory.'));
 const d=doc('hapa-domain-'+key,title,'All inventory entries assigned to this domain; lower rows show cross-domain context. Click nodes for ownership, maturity, and source. Dashed claims are not live-proof assertions.',[...local,...extern],chosen.map(e=>es(e)),{x:40,y:40,k:0.65});
 save('domain-'+key,d,'domain',members.length+' primary entries · '+chosen.length+' typed links including cross-domain connections.');
 containers.push({domain:key,primary:members.length,edges:chosen.length});
}
const whole=nodes.map((n,i)=>{
 const group=Object.keys(domain).indexOf(n.domain);
 return {...ns(n,0,0),z:group*28};
});
const grouped=Object.keys(domain).flatMap((key,i)=>{
 const set=whole.filter(n=>node.get(n.id).domain===key);
 return [{id:'cluster-'+key,type:'note',label:domain[key][0],notes:'Domain heading (not a service).',x:(i%3)*1500,y:Math.floor(i/3)*830,w:290,h:76,color:domain[key][1],status:'none'},
 ...set.map((n,j)=>({...n,x:(i%3)*1500+j%4*340,y:Math.floor(i/3)*830+120+Math.floor(j/4)*100}))];
});
save('full-network',doc('hapa-full-network','Hapa Ecosystem · Full Network','All inventoried entries and curated directional relationships. Standalone shapes have no asserted connection in this atlas. Use domain pages for easier inspection.',grouped,edges.map(e=>es(e)),{x:30,y:30,k:0.3}),'full','Full graph; use zoom and shape inspection to examine a region.');
function stepsChart(id,title,summary,steps,source,kind){
 const ns=steps.map((s,i)=>({
  id:'step-'+(i+1),type:'process',label:String(i+1).padStart(2,'0')+' · '+s.layer+'\n'+s.from+' → '+s.to,
  notes:s.label+'\n\nEvidence: '+source+'\n'+(kind==='route'?'Documented sequence; not independently verified live.':'See stated limits in README and evidence ledger.'),
  x:i%2*430,y:Math.floor(i/2)*160,w:340,h:112,color:kind==='route'?'teal':'blue',status:'none'}));
 const es=steps.slice(1).map((_,i)=>({id:'seq-'+(i+1),from:ns[i].id,to:ns[i+1].id,fromPort:'auto',toPort:'auto',label:'next step',color:'slate',dashed:kind==='route'}));
 return doc('route-'+id,title,summary+'\nOrdered teaching beats, not generic deployment edges.',ns,es,{x:40,y:40,k:0.85});
}
for(const r of routes)save('route-'+r.id,stepsChart(r.id,r.title,r.summary,r.steps,r.source,'route'),'route','Documented sidecar · '+r.steps.length+' steps.');
const mirrorSteps=[
 {from:'Human / authorized agent',to:'Overwatch on Nexus',layer:'UI / API',label:'Create or update the native task. Append-only events remain the owner record.'},
 {from:'Overwatch registry',to:'Nexus publisher',layer:'DATA',label:'Every two minutes, rebuild current project and avatar board views; not a last-two-minute diff.'},
 {from:'Nexus publisher',to:'Private GitHub repo',layer:'GIT',label:'Sanitized board pages and index update atomically on changed state only.'},
 {from:'Private GitHub repo',to:'Reader',layer:'UI / DATA',label:'Read-only mirror; archive is excluded from active totals. An offline gap catches up on the next successful run.'}
];
save('route-overwatch-nexus-github',stepsChart('overwatch-nexus-github','Overwatch → Nexus publisher → GitHub','Verified initial snapshots and scheduled no-op; no GitHub writeback to Overwatch.',mirrorSteps,'MIRROR','observed-route'),'observed-route','The live task-to-mirror path and offline catch-up.');
const tag='<script id="flow-document" type="application/json">null</script>';
if(offline.split(tag).length!==2)throw Error('Flowcraft offline shell changed');
const seed=JSON.stringify({document:overview,storageId:'ecosystem-'+digest(JSON.stringify(overview)).slice(0,16)}).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');
write('overview.flowcraft.html',offline.replace(tag,'<script id="flow-document" type="application/json">'+seed+'</script>'));
write('data/graph.json',JSON.stringify({nodes,relationships:edges,domains:containers,inventory_only:nodes.filter(n=>!linked.has(n.id)).map(n=>n.id)},null,2)+'\n');
write('data/chart-manifest.json',JSON.stringify({flowcraft_commit:pin,flowcraft_engine_sha256:digest(engine),flowcraft_shell_sha256:digest(offline),
 nodes:nodes.length,inventory_only:nodes.length-linked.size,relationships:edges.length,quality:Object.fromEntries(Object.keys(quality).map(k=>[k,edges.filter(e=>e.status===k).length])),
 board_register:{project:registry.projects.length,avatar:registry.avatar_boards,unmapped_project:registry.projects.filter(p=>!p.mapped_node).length},
 protocol_routes:routes.length,charts:results},null,2)+'\n');
write('docs/overview-mermaid.md','# Core flowchart\n\nGenerated by Flowcraft’s Mermaid exporter from the native editable overview. See README for evidence categories.\n\n'+String.fromCharCode(96).repeat(3)+'mermaid\n'+E.toMermaid(overview)+'\n'+String.fromCharCode(96).repeat(3)+'\n');
const files=(r)=>'['+r.title+'](../'+r.file+')';
write('docs/chart-index.md',['# Flowcraft chart index','','All charts are native Flowcraft v6 JSON. Import a file into Flowcraft; the standalone HTML overview is in the repository root.','',
 '| Layer | Chart | Contents |','| --- | --- | --- |',...results.map(r=>'| '+r.kind+' | '+files(r)+' | '+r.summary+' |'),''].join('\n'));
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const pal={blue:'#154176',violet:'#493575',teal:'#175856',amber:'#5C421E',rose:'#632F46',slate:'#2B3C55'};
const light={blue:'#72AFFF',violet:'#CAA8FF',teal:'#72E2C7',amber:'#FFD28A',rose:'#FFA3C0',slate:'#B5C7E0'};
const svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1450 1055" role="img" aria-label="Hapa Ecosystem Flowcraft overview">',
 '<defs><marker id="m" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#bac4d6"/></marker></defs>',
 '<rect width="1450" height="1055" rx="26" fill="#101827"/><text x="55" y="57" fill="#f0f4ff" font-size="37" font-family="system-ui" font-weight="700">Hapa Ecosystem</text>',
 '<text x="56" y="87" fill="#b9c9e5" font-size="16" font-family="system-ui">Core routes · solid = observed or bounded · dashed = documented or not live</text>','<g transform="translate(50 125)">'];
const by=new Map(ovNodes.map(n=>[n.id,n]));
for(const edge of overview.edges){
 const e=E.route(edge,ovNodes);
 if(e?.d)svg.push('<path d="'+esc(e.d)+'" fill="none" stroke="'+edge.color+'" stroke-width="2"'+(edge.dashed?' stroke-dasharray="7 5"':'')+' marker-end="url(#m)"/>');
}
for(const n of ovNodes){
 svg.push('<rect x="'+n.x+'" y="'+n.y+'" width="'+n.w+'" height="'+n.h+'" rx="15" fill="'+pal[n.color]+'" stroke="'+light[n.color]+'" stroke-width="1.5"/>');
 const lines=n.label.split('\n');
 for(const [i,l] of lines.entries())svg.push('<text x="'+(n.x+14)+'" y="'+(n.y+(lines.length===1?46:34)+i*21)+'" fill="#F6F9FF" font-family="system-ui" font-size="15" font-weight="650">'+esc(l)+'</text>');
}
svg.push('</g></svg>');
write('overview.svg',svg.join('\n')+'\n');
console.log(JSON.stringify({charts:results.length,nodes:nodes.length,relationships:edges.length,first:results[0],flowcraftPin:pin,inventory_only:nodes.length-linked.size}));

