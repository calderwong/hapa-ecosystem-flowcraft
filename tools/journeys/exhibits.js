// Seven routes into real work. Same controls in the field guide and the
// embedded record. Keep figure code pure so it also runs inside the sandbox.
const atlasExhibits=(()=>{
  'use strict';
  const selection=[
    [7,'wiki-viewer','Check a change to shared knowledge'],
    [6,'avatar-builder','See what guides a character’s replies'],
    [5,'roomlet','Give two people a shared table'],
    [4,'telemetry-node','Spot a tool that stopped reporting'],
    [3,'catalog-node','Change which scene comes first'],
    [2,'role-audio-atlas','Find where the backing vocals enter'],
    [1,'papas-island-godot','Find a path after sunset']
  ];
  const books=field.centers.map(c=>{
    const rows=field.nodes.filter(n=>n.center===c.id).sort((a,b)=>a.name.localeCompare(b.name,'en'));
    const preferred=selection.find(([id])=>id===c.id);
    const pick=rows.find(n=>n.id===preferred?.[1])||rows[0];
    return {id:c.id,term:c.name,tone:c.color,glyph:lotus(c.id,c.color),total:rows.length,
      start:pick?.id,caption:pick?.id===preferred?.[1]?preferred[2]:pick?.name,
      rows:rows.map(n=>{
        const m=field.origins.contributions.byStar[n.id], k=filmKey(n);
        return {id:n.id,name:n.name,summary:n.summary,action:n.demoCoverage==='action'&&
          deckData[k]?.classification==='verified'?k:null,
          months:m?.months||null,requests:m?.requests??null,replies:m?.replyOnly??null}
      })}
  });
  function examples(){
    return books.map(c=>{
      const n=c.rows.find(row=>row.id===c.start);
      const key=n?.action;
      return {chakra:c.term,id:n?.id||null,purpose:c.caption||null,recording:key||null,
        sha256:key?deckData[key].digest:null,description:key?deckData[key].description:null,
        star:n?'#star/'+n.id:null,evidence:n?'#origins/project/'+n.id:null}
    })
  }
  // No host state or HTML from a record is evaluated by the embedded reader.
  function wheel(host,{groups,ring,opening,kind},changed){
    const el=(name,cls='',text='')=>{
      const node=document.createElement(name);if(cls)node.className=cls;
      if(text)node.textContent=text;return node
    };
    host.classList.add('he-shell','he-'+kind);
    host.setAttribute('aria-label',kind==='guide'?'Tools in action':'Projects in Calder’s requests');
    const dial=el('div','he-dial'),face=el('div','he-rim'),ray=el('div','he-needle'),
      center=el('div','he-gem'),panel=el('div','he-panel'),buttons=[],m=groups.length;
    face.setAttribute('aria-hidden','true');face.innerHTML=ring;
    ray.setAttribute('aria-hidden','true');
    center.setAttribute('aria-hidden','true');
    dial.setAttribute('role','group');dial.setAttribute('aria-label','Choose a Chakra');
    dial.append(face,ray,center);host.append(dial,panel);
    // On a short phone the whole dial and the result can be taller than the
    // reading area. The same seven buttons can sit above the selected result.
    // Keep focus on the real control and offer a return to the full dial.
    const restore=el('button','he-restore','Full dial');
    restore.type='button';
    restore.setAttribute('aria-label','Show the full Chakra dial');
    host.append(restore);
    const small=matchMedia('(max-width:780px)');
    const bounds=()=>{
      const bar=document.querySelector(kind==='profile'?'.topbar':'body>header');
      const rail=kind==='profile'&&document.querySelector('#rail-nav');
      const top=bar&&['sticky','fixed'].includes(getComputedStyle(bar).position)?bar.offsetHeight:0;
      const bottom=rail&&rail.getBoundingClientRect().top>innerHeight*.6?rail.closest('.rail')?.offsetHeight||rail.offsetHeight:0;
      return [top+12,innerHeight-bottom-12]
    };
    function read(){
      if(!small.matches||!host.isConnected)return;
      const [t,b]=bounds();
      if(host.offsetHeight>b-t)host.classList.add('he-fold');
      const r=host.getBoundingClientRect();
      // Keep a little context without leaving half a heading under a fixed bar.
      const anchor=host.previousElementSibling?.getBoundingClientRect();
      let jump=r.top-t;
      if(anchor&&r.bottom-anchor.top<=b-t)jump=anchor.top-t;
      if(Math.abs(jump)>1)window.scrollBy({top:jump,behavior:'instant'})
    }
    function reset(){host.classList.remove('he-fold')}
    restore.addEventListener('click',()=>{
      reset();
      buttons[at].focus({preventScroll:true});
      const [t,b]=bounds(),r=dial.getBoundingClientRect();
      window.scrollBy({top:r.top-t-Math.max(0,(b-t-r.height)/2),behavior:'instant'})
    });
    panel.addEventListener('change',event=>{if(event.isTrusted)read()});
    let at=-1,angle=0;
    function choose(i,event,force=false){
      if(i===at&&!force&&!host.hasAttribute('data-record')){if(event?.isTrusted)read();return}
      if(!groups[i]?.rows.length)return;
      const previous=at;
      if(previous>=0)buttons[previous].setAttribute('aria-pressed','false');
      const shift=previous<0?i:i-at;
      angle+=360/m*(Math.abs(shift)>m/2?shift-Math.sign(shift)*m:shift);
      at=i;
      const group=groups[i];
      host.style.setProperty('--accent',group.tone);
      host.style.setProperty('--az',angle+'deg');
      buttons[i].setAttribute('aria-pressed','true');
      center.replaceChildren(el('b','',group.term),el('small','',group.total+' nodes'));
      changed(group,panel,event?.isTrusted===true,previous<i?1:-1);
      if(event?.isTrusted)read();
    }
    groups.forEach((c,i)=>{
      const b=el('button','he-mark');
      b.type='button';
      b.dataset.chakra=c.id;
      b.setAttribute('aria-pressed','false');
      b.setAttribute('aria-label',c.term+' · '+c.total+' nodes');
      b.disabled=!c.rows.length;
      b.style.setProperty('--light',c.tone);
      const theta=i*2*Math.PI/m;
      b.style.setProperty('--x',50+Math.sin(theta)*38.6+'%');
      b.style.setProperty('--y',50-Math.cos(theta)*38.6+'%');
      b.innerHTML=c.glyph;
      b.append(el('span','',c.term));
      b.addEventListener('click',event=>choose(i,event));
      b.addEventListener('keydown',e=>{
        const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
        if(!d||e.metaKey||e.ctrlKey||e.altKey)return;
        e.preventDefault();e.stopPropagation();
        const n=(i+d+m)%m;buttons[n].focus({preventScroll:true});choose(n,e)
      });
      buttons.push(b);dial.append(b);
    });
    choose(Math.max(0,groups.findIndex(c=>c.id===opening&&c.rows.length)));
    return {read,reset,select(id){
      const i=groups.findIndex(x=>x.id===id);
      if(i>=0)choose(i,null,true)
    }}
  }
  function guide(parent,opening=6){
    const stage=document.createElement('section');
    parent.after(stage);
    const data={groups:books,kind:'guide',ring:atlasDesign.ring(true),opening};
    wheel(stage,data,(c,box,manual,dir)=>{
      const example=examples().find(n=>n.id===c.start);
      const key=example?.recording,n=starById.get(c.start);
      box.querySelectorAll('video').forEach(v=>v.pause());
      box.innerHTML=`<div class="he-entrance"><span class="he-brow">${esc(c.term)} &nbsp; / &nbsp; ${esc(n.name)}</span>
        <h3 aria-live="polite">${esc(example.purpose)}</h3>
        ${key?`<div class="pr-live"><button type="button" class="or-screen" data-show="${key}" data-for="${n.id}" aria-label="Watch ${esc(n.name)}">
          ${picture(key,example.description)}<span aria-hidden="true">▶ &nbsp; ${Number(deckData[key].seconds).toFixed(1)} s &nbsp; / &nbsp; Enlarge</span></button></div>`:''}
        <p>${esc(key?example.description:n.summary)}</p>
        <div class="he-links"><a href="${n.href}">Open ${esc(n.name)} ↗</a><a href="${example.evidence}">Project history ↗</a></div></div>`;
      filmWake();if(manual)mapSounds.read(c.id+2,dir)
    });
    return stage
  }
  function record(wheel,sky,send,mount,compare,navigate,card,activityPair,turnFilter,filterTree){
    const slot=document.querySelector('#contribution');
    if(!slot||slot.querySelector('.he-shell'))return;
    const el=(tag,cls,body='')=>{
      const x=document.createElement(tag);x.className=cls;x.textContent=body;return x
    };
    const stage=el('section','');
    const note=el('div','he-label');
    note.id='he-history';note.tabIndex=-1;
    const link=el('a','he-locate','Explore by Chakra ↓');
    link.href='#he-history';slot.querySelector('.cr-nav')?.prepend(link);
    slot.append(note,stage);
    const sheet=mount({el,stage,note,slot,link,sky,send,compare,navigate,card,activityPair,turnFilter,filterTree,trace:(...args)=>trace(...args)});
    const nf=n=>Number(n).toLocaleString('en-US');
    const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const fmt=month=>months[+month.slice(-2)-1]+' '+month.slice(0,4);
    const trace=(node,container)=>{
      const m=node.months,known=node.requests,reply=node.replies;
      if(known===null||!m){
        container.append(el('p','he-history','The project record has no monthly breakdown.'));return
      }
      if(known===0){
        const text=reply?nf(reply)+' '+(reply===1?'exchange names':'exchanges name')+' this tool only in replies.':'The project catalog documents this tool.';
        container.append(el('p','he-history',text));return
      }
      const dated=Object.keys(m).filter(d=>/^\d{4}-\d\d$/.test(d)&&m[d]>0).sort();
      const summary=el('div','he-total');
      summary.append(el('b','',nf(known)),el('span','',known===1?'request':'requests'));
      if(m.undated)summary.append(el('small','',nf(m.undated)+' undated'));
      container.append(summary);
      if(!dated.length)return;
      const index=t=>+t.slice(0,4)*12+Number(t.slice(-2))-1;
      const start=index(dated[0]),end=index(dated.at(-1));
      const grid=el('div','he-grid');
      grid.setAttribute('role','list');grid.setAttribute('aria-label','Dated requests by month, scaled to this tool');
      const high=Math.max(...dated.map(k=>m[k]));
      // Sparse months contain no named requests within this measured set.
      // An incomplete or future interval gets labelled values only.
      const span=end-start;
      const labels=span<=35?Array.from({length:span+1},(_,i)=>{
        const t=start+i;
        return Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0')
      }):dated;
      const ticks=el('div','he-ticks');
      const describe=el('span','he-readout',labels.length===1?'':'Monthly counts');
      const show=(desc)=>{describe.textContent=desc};
      const bars=[];
      for(const [i,date] of labels.entries()){
        const value=m[date]||0;
        const label=fmt(date)+' · '+nf(value);
        const bar=el('div','he-bar');
        bar.setAttribute('role','listitem');bar.setAttribute('aria-label',label);
        bar.title=label;
        bar.style.setProperty('--level',100*value/high+'%');
        bar.style.setProperty('--order',String(i));
        bar.tabIndex=i?-1:0;
        bar.append(el('i',''));
        bar.addEventListener('focus',()=>show(label));
        bar.addEventListener('pointerenter',()=>show(label));
        bar.addEventListener('pointerdown',()=>show(label));
        bar.addEventListener('keydown',ev=>{
          if(ev.key!=='ArrowRight'&&ev.key!=='ArrowLeft')return;
          const next=bars[(i+(ev.key==='ArrowRight'?1:-1)+bars.length)%bars.length];
          ev.preventDefault();bar.tabIndex=-1;next.tabIndex=0;next.focus({preventScroll:true})
        });
        bars.push(bar);grid.append(bar)
      }
      const peak=dated.find(t=>m[t]===high);
      ticks.append(el('span','',fmt(dated[0])),describe,el('span','',dated.length>1?fmt(dated.at(-1)):''));
      show(fmt(peak)+' · '+nf(high));
      container.append(grid,ticks)
    };
    const remembered=new Map();
    const control=wheel(stage,{groups:sky.examples,ring:sky.ring,opening:sheet.opening,kind:'profile'},(c,b,manual)=>{
      if(sheet.enter(c,b,manual))return;
      const label=el('label','he-brow',c.term+'  /  Choose a tool');label.htmlFor='he-select';
      const picker=el('select','he-choice');picker.id='he-select';
      for(const n of c.rows)picker.add(new Option(n.name,n.id));
      picker.value=sheet.chosen(c)||remembered.get(c.id)||c.start;
      const info=el('div','he-result');
      b.replaceChildren(label,picker,info);
      function drawNode(gesture){
        const n=c.rows.find(row=>row.id===picker.value);
        if(!n)return;
        remembered.set(c.id,n.id);
        const index=el('div','he-entrance');
        const msg=el('p','he-purpose',n.summary);
        msg.setAttribute('aria-live','polite');index.append(msg);trace(n,index);
        const controls=el('div','he-links');
        const action=(type,label)=>{
          const button=el('button','he-open',label);
          button.type='button';button.addEventListener('click',e=>{
            if(e.isTrusted)send(type,{id:n.id})
          });
          controls.append(button)
        };
        if(n.action)action('watch','▶ Watch demo');
        action('history','Project history ↗');
        action('star','Open star ↗');
        index.append(controls);info.replaceChildren(index);
        sheet.work(n,index,gesture);
        if(gesture)send('picked',{id:n.id})
      }
      picker.addEventListener('change',e=>drawNode(e.isTrusted));
      drawNode(manual)
    });
    sheet.ready(control)
  }
  return {wheel,record,guide,examples,groups:books}
})();
