// Navigation in the published records. The seven groups use exact node IDs.
const atlasJournal=(()=>{
  const $=s=>app.querySelector(s);
  const status=m=>m?.requests?'named':m?.replyOnly?'reply':m?'source':'unknown';
  const states=['named','reply','source','unknown'];
  function band(){
    const groups=field.centers.map(c=>{
      const list=field.nodes.filter(n=>n.center===c.id);
      const shape=list.map(n=>status(atlasTalents.snapshot(field,n.id))).sort((a,b)=>states.indexOf(a)-states.indexOf(b));
      const n=s=>shape.filter(x=>x===s).length;
      const info=`${c.name} · ${list.length} nodes. ${n('named')} named by Calder, ${n('reply')} in replies only, ${n('source')} from project evidence${n('unknown')?', '+n('unknown')+' unmeasured':''}.`;
      return `<button type="button" data-or-band="${c.id}" style="--tone:${tone(c.id)}" aria-pressed="false" title="${esc(info)}" aria-label="Filter by ${esc(info)}">
        <span>${lotus(c.id,tone(c.id))}${esc(c.name)} <b>${list.length}</b></span>
        <span class="h-stitches" aria-hidden="true">${shape.map(k=>`<i class="${k}"></i>`).join('')}</span></button>`
    }).join('');
    return `<div class="h-origins"><div class="h-legend">
      <strong>One mark per node</strong>
      <span><i class="named"></i>Named by Calder</span>
      <span><i class="reply"></i>Reply only</span>
      <span><i class="source"></i>Project evidence</span>
      ${field.nodes.some(n=>!atlasTalents.snapshot(field,n.id))?'<span><i class="unknown"></i>Unmeasured</span>':''}
      <span>Choose a Chakra to filter ↓</span></div>
      <div class="h-braid" role="group" aria-label="All mapped nodes by Chakra">${groups}</div></div>`
  }
  function mark(browser){
    const filter=browser?.querySelector('[data-or-filter="area"]');
    for(const el of app.querySelectorAll('[data-or-band]'))el.setAttribute('aria-pressed',String(filter?.value===el.dataset.orBand));
    if(!browser)return;
    for(const anchor of browser.querySelectorAll('.or-results a.or-entry[href^="#origins/project/"]')){
      const n=starById.get(anchor.hash.split('/')[2]);
      if(!n||!['role','capability'].includes(n.layer)||anchor.querySelector('.h-mini'))continue;
      anchor.style.setProperty('--tone',tone(n.center));
      const k=filmKey(n);
      const face=k&&mediaReels.poster[k]?`<img loading="lazy" decoding="async" alt="" src="${esc(posterURL(k))}">`:lotus(n.center,tone(n.center));
      anchor.insertAdjacentHTML('afterbegin',`<span class="h-mini" aria-hidden="true">${face}</span>`)
    }
  }
  function show(part,id){
    const page=$('.or-page');if(!page||$('.or-presentation'))return;
    const story=$('.or-heading')||$('.or-proof-header');
    if(story){
      story.classList.add('h-banner');
      const book=story.closest('.or-doc')?.dataset.book;
      const scene=['proof','library','learning'].includes(book)?'study':book==='agents'?'archive':
        ['projects','builds','work'].includes(book)?'observatory':'valley';
      if(!story.querySelector('.h-banner-loop'))
        story.insertAdjacentHTML('afterbegin',hapaLoop.markup(scene,'h-banner-loop'));
    }
    if(part==='nodes'){
      const browser=$('.or-browser');
      if(!browser)return;
      browser.insertAdjacentHTML('beforebegin',band());
      const facet=browser.querySelector('[data-or-filter="area"]');
      $('.h-braid').addEventListener('click',e=>{
        const btn=e.target.closest('[data-or-band]');if(!btn||!facet)return;
        facet.value=facet.value===btn.dataset.orBand?'':btn.dataset.orBand;
        facet.dispatchEvent(new Event('change',{bubbles:true}));
      });
      mark(browser)
    }
    const n=part==='project'?starById.get(id):null;
    if(n){
      const block=page.querySelector('.or-build');
      if(block){
        block.classList.add('h-project');
        block.style.setProperty('--tone',tone(n.center));
        block.querySelector('h1')?.insertAdjacentHTML('beforebegin',`<a class="h-sigil" href="#cluster/${n.center}">${lotus(n.center,tone(n.center))} ${esc(centers.find(c=>c.id===n.center).term)} ↗</a>`)
      }
    }
    page.classList.add('h-reveal')
  }
  return {mark,show}
})();
