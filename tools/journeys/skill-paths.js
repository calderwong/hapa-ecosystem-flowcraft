// An optional branching view of the very same loadout joins. The poster
// comes through the reader's display-only bridge and is never saved here.
function skillPaths({tree,lookup,projectBy,areaBy,nodeFor,subjectOf,groupFor,compare,ring,navigate,fmt,
    div,el,button,tag,label,symbol,how,pressed,send,openSkill,openWork,sync,load,hasSet}){
  let paired=tree.work.filter(p=>p.leading?.length>1);
  const linked=new Set(paired.flatMap(p=>p.leading.map(l=>l.id)));
  const paths=el('dialog','sk-catalog sp-paths');
  paths.setAttribute('aria-labelledby','sp-title');
  document.body.append(paths);
  const title=el('h3','','Skill paths');title.id='sp-title';
  const close=button('Close  ×','sk-text',()=>paths.close());
  const top=div('sp-head',div('',tag(how(linked.size,'skill')+'  /  '+how(paired.length,'linked project')),title),close);
  const prompt=el('p','sp-note','Choose two skills linked to a project. Each count shows how many of Calder’s inputs name the project and use that skill. The two skills can appear in different inputs.');
  const web=div('sp-web'),summary=div('sp-summary'),details=div('sp-information');
  paths.append(top,prompt,web,details,summary);
  let start,item,mate,origin,image;
  const refs=[];
  const labeled=(txt,control)=>{const caption=el('label','sp-label',txt);caption.htmlFor=control.id;return caption};
  const show=(field,name)=>{
    const select=el('select','sk-filter');
    select.id='sp-'+field;
    return [labeled(name,select),select]
  };
  const name=s=>subjectOf(s).name;
  const describe=s=>s.action+' · '+name(s);
  const pairNames=(a,b)=>name(a)===name(b)?describe(a)+' + '+describe(b):name(a)+' + '+name(b);
  const tone=s=>areaBy(s.chakra);
  const valid=(id,key,other)=>{
    const p=projectBy.get(key),has=s=>p?.leading?.some(a=>a.id===s);
    return !!(linked.has(id)&&p?.leading?.length>1&&has(id)&&(!other||(id!==other&&has(other))))
  };
  const leg=id=>item.leading.find(h=>h.id===id);
  const count=id=>how(leg(id).requests,'request');
  const view=()=>({skill:start.id,via:item.key,pair:mate.id});
  function leave(fn){
    origin=null;paths.close();fn()
  }
  function pick(s){send('picked',{id:groupFor(s.chakra).start})}
  const go=(id,key,other)=>{
    const p=projectBy.get(key);
    if(!valid(id,key,other))return;
    start=lookup.get(id);item=p;mate=lookup.get(other||p.leading.find(h=>h.id!==id).id);
    draw()
  };
  const next=row=>{
    return compare(tree,[row.id]).matches.filter(w=>projectBy.get(w.key).leading.length>1)
  };
  const trigger=(id,key)=>{
    const first=key||next(lookup.get(id))[0]?.key;
    if(!first||!valid(id,first))return;
    refs.length=0;origin=document.activeElement;
    go(id,first);
    paths.showModal();join();pick(start)
  };
  const back=button('←  Previous step','sk-text sp-back',()=>{
    const prev=refs.pop();if(!prev)return;
    go(prev.skill,prev.via,prev.pair);pick(start);paths.querySelector('.sp-current').focus()
  });
  const exit=()=>{
    sync();
    if(origin?.isConnected)origin.focus({preventScroll:true});
    origin=null;image=null;refs.length=0
  };
  paths.addEventListener('close',exit);
  paths.addEventListener('click',e=>{
    if(e.target!==paths)return;
    const r=paths.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)paths.close()
  });
  window.addEventListener('message',e=>{
    if(e.source!==parent||e.data?.type!=='atlas-poster'||e.data.id!==item?.star||!paths.open||!image||
       typeof e.data.img!=='string'||!/^data:image\/(jpeg|webp);base64,/.test(e.data.img))return;
    image.src=e.data.img;image.hidden=false
  });
  function trace(id,key){
    if(refs.length===24)refs.shift();
    refs.push(view());
    go(id,key);pick(start)
  }
  function draw(){
    const area=tone(start),matches=next(start);
    const order=matches.findIndex(w=>w.key===item.key);
    const candidates=item.leading.filter(h=>h.id!==start.id).map(l=>lookup.get(l.id));
    const node=nodeFor(item.star),a=areaBy(item.area);
    image=null;
    web.replaceChildren();
    paths.style.setProperty('--accent',area.color);
    paths.style.setProperty('--target',a?.color||'var(--gilt)');
    const [one,root]=show('root','01   Starting skill');
    for(const g of tree.areas){
      const opt=el('optgroup','');opt.label=g.name;
      for(const x of tree.skills.filter(x=>x.chakra===g.name&&linked.has(x.id)).sort((a,b)=>name(a).localeCompare(name(b),'en')))
        opt.append(new Option(x.name,x.id));
      if(opt.childElementCount)root.append(opt)
    }
    root.value=start.id;
    root.onchange=()=>{
      trace(root.value,next(lookup.get(root.value))[0].key);
      paths.querySelector('#sp-root').focus()
    };
    const aureole=div('sp-halo');aureole.setAttribute('aria-hidden','true');
    aureole.innerHTML=ring;
    const diagram=div('sp-power',aureole,symbol(area.id));
    const seed=div('sp-seed',diagram,tag(start.chakra+'   /   '+start.action),el('b','',name(start)),
      el('small','',count(start.id)+' here'),
      button('View skill ↗','sk-text',()=>leave(()=>openSkill(start.id))));
    const source=div('sp-column',one,root,seed);
    const [two,choice]=show('work','02   Project   ·   '+(order+1)+' of '+matches.length);
    for(const m of matches)choice.add(new Option(m.name,m.key));
    choice.value=item.key;
    choice.onchange=()=>{
      trace(start.id,choice.value);
      paths.querySelector('#sp-work').focus()
    };
    const step=(i,txt,cls)=>{
      const b=button(txt,'sp-step '+cls,()=>{
        const key=matches[(order+i+matches.length)%matches.length].key;
        trace(start.id,key);paths.querySelector('.'+cls).focus()
      });
      b.disabled=matches.length<2;
      return label(b,i===1?'Next project':'Previous project')
    };
    const nav=div('sp-switch',step(-1,'‹','sp-prev'),choice,step(1,'›','sp-next'));
    const banner=div('sp-crest',tag(item.area||'Portfolio'),el('span','','✦'));
    const scene=div('sp-scene');
    if(a)scene.append(symbol(a.id));
    if(node?.action){
      image=el('img','');image.alt='';image.hidden=true;
      scene.append(image,el('span','sp-play','▶'));
      send('workPoster',{id:item.star})
    }
    const card=button('','sp-tarot',e=>{
      if(node?.action){
        if(e.isTrusted)send('watch',{id:item.star})
      }else leave(()=>openWork(item.key))
    });
    card.dataset.work=item.key;
    card.append(banner,scene,el('b','',item.name),el('small','',node?.action?'Watch demo  ↗':'Inspect project  ↗'));
    const preview=div('sp-plate',card);
    if(node?.action)preview.append(button('Inspect work  ↗','sk-text',()=>leave(()=>openWork(item.key))));
    const center=div('sp-column',two,nav,preview);
    const branches=div('sp-branches');
    const output=div('sp-column',el('div','sp-label','03   Other skills in this project'),branches);
    // A project can have hundreds of links. Keep the visible graph within
    // the frame and expose every branch through a keyboard-selectable list.
    const many=candidates.length>4;
    let other;
    if(many){
      const [caption,picker]=show('other','03   Second skill   ·   '+candidates.length+' choices');
      other=picker;
      for(const g of tree.areas){
        const opt=el('optgroup','');opt.label=g.name;
        for(const s of candidates.filter(s=>s.chakra===g.name).sort((a,b)=>a.name.localeCompare(b.name,'en')))
          opt.append(new Option(s.name+'   ('+leg(s.id).requests+')',s.id));
        if(opt.childElementCount)picker.append(opt)
      }
      picker.value=mate.id;
      picker.onchange=()=>{
        mate=lookup.get(picker.value);showBranches();choose();pick(mate)
      };
      output.replaceChildren(caption,picker,branches)
    }
    function showBranches(){
      const visible=candidates.slice(0,4);
      if(!visible.includes(mate))visible[3]=mate;
      branches.replaceChildren(...visible.map(makeLeaf))
    }
    function makeLeaf(s){
      const line=button('','sp-leaf',()=>{
        mate=s;if(other)other.value=s.id;choose();pick(s)
      });
      const match=tone(s);
      line.style.setProperty('--hue',match.color);
      line.dataset.link=s.id;
      line.append(symbol(match.id),div('',tag(s.chakra+'  /  '+s.action),el('b','',name(s)),el('small','',count(s.id))),
        el('span','sp-check','◇'));
      return line
    }
    showBranches();
    const connector=div('sp-wires');connector.setAttribute('aria-hidden','true');
    web.append(source,center,output,connector);
    choose();
    if(paths.open)paths.scrollTo({top:0,behavior:'instant'})
  }
  function choose(){
    paths.style.setProperty('--pair',tone(mate).color);
    for(const b of web.querySelectorAll('.sp-leaf')){
      const on=b.dataset.link===mate.id;
      pressed(b,on);b.lastChild.textContent=on?'◆':'◇';
      b.classList.toggle('sp-current',on)
    }
    const detail=el('p','sp-note',item.description);
    detail.prepend(el('strong','',item.name+'  ·  '));
    details.replaceChildren(detail);
    const decisions=tree.decisions.filter(d=>d.key===item.key&&(d.id===mate.id||d.id===start.id));
    for(const d of decisions){
      const b=button(fmt(d.date)+'  ·  '+d.title+'  →','sk-text sp-decision',()=>leave(()=>navigate('practice-'+d.date)));
      b.prepend(tag('Decision'));
      details.append(b)
    }
    const pair=[start.id,mate.id],len=compare(tree,pair).coverage.all;
    const stat=div('sp-pair',el('b','',pairNames(start,mate)),el('span','',how(len,'project')+(len===1?' lists':' list')+' both skills'));
    stat.setAttribute('role','status');
    const nextPath=button('Follow '+(name(mate)===name(start)?describe(mate):name(mate))+'  →','sk-text sp-follow',()=>{
      const other=next(mate).find(w=>w.key!==item.key);
      trace(mate.id,other?.key||item.key);
      paths.querySelector('#sp-work').focus()
    });
    const equip=button(hasSet()?'Replace loadout with pair →':'Equip pair →','sk-primary',()=>leave(()=>load(pair)));
    back.hidden=!refs.length;
    summary.replaceChildren(stat,div('sp-tools',back,nextPath,equip));
    sync(view());
    join()
  }
  // Endpoints follow actual button centres, even when a title wraps.
  function join(){
    if(!paths.open)return;
    const box=web.getBoundingClientRect(),layer=web.querySelector('.sp-wires');
    if(!layer)return;
    layer.replaceChildren();
    if(!layer.getClientRects().length)return;
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
    const center=(q,right=false)=>{
      const r=q.getBoundingClientRect();
      return [(right?r.right:r.left)-box.left,(r.top+r.bottom)/2-box.top]
    };
    const card=web.querySelector('.sp-tarot');
    const draw=(a,b,color,on)=>{
      const path=document.createElementNS(ns,'path');
      const mid=(a[0]+b[0])/2;
      path.setAttribute('d','M'+a+' C'+mid+','+a[1]+' '+mid+','+b[1]+' '+b);
      path.setAttribute('stroke',color);path.setAttribute('pathLength','1');
      if(on)path.classList.add('sp-lit');
      svg.append(path);
      if(on){
        const flow=path.cloneNode();flow.classList.add('sp-flow');svg.append(flow)
      }
    };
    draw(center(web.querySelector('.sp-power'),true),center(card),'var(--accent)',true);
    for(const b of web.querySelectorAll('.sp-leaf'))draw(center(card,true),center(b),b.style.getPropertyValue('--hue'),b.dataset.link===mate.id);
    layer.append(svg)
  }
  const observe=new ResizeObserver(join);
  observe.observe(web);
  return {
    valid,available:id=>linked.has(id),open:trigger,
    refresh(){
      paired=tree.work.filter(p=>p.leading?.length>1);linked.clear();
      for(const p of paired)for(const h of p.leading)linked.add(h.id);
      top.firstElementChild.firstElementChild.textContent=how(linked.size,'skill')+'  /  '+how(paired.length,'linked project')
    },
    resume({skill,via,pair}){
      if(!valid(skill,via,pair))return;
      origin=document.querySelector('.sk-trace');
      go(skill,via,pair);
      paths.showModal();join()
    }
  }
}
