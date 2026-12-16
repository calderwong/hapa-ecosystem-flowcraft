// An annotated spread of existing Hapa Avatar Builder Cards. No synthetic turns.
const atlasPlates=(()=>{
  'use strict';
  const book=/* PLATES_DATA */null;
  function text(i){
    const card=book.cards[i],node=starById.get(card.star);
    const target=node&&card.family!=='Skill'?node:starById.get('avatar-builder');
    return `<div class="h-inscription">
      <small>${esc(card.family)} Card <span> / </span> ${esc(card.number)}</small>
      <h3>${esc(card.purpose)}</h3><p>${esc(card.detail)}</p><p>${esc(card.lesson)}</p>
      <div class="h-paths">${target?`<a href="${target.href}">Explore ${esc(target.name)} ↗</a>`:''}
      <a href="${book.source}" target="_blank" rel="noopener noreferrer">Original set ↗</a></div></div>`
  }
  function deck(){
    return `<section class="h-cabinet" id="h-examples" aria-label="Four Card types from Avatar Builder">
      <div class="h-colophon"><div><span>Hapa Avatar Builder &nbsp; / &nbsp; ${esc(book.edition)}</span><h3>Four ways to keep what you learn</h3></div>
      <p>Choose a Card to read what it preserves. These four designs come from Avatar Builder’s proposed set.</p></div>
      <div class="h-exhibit">
        <div class="h-hand" role="group" aria-label="Choose a Card">${book.cards.map((c,i)=>`
        <button type="button" aria-pressed="${!i}" aria-controls="h-caption" data-plate="${i}" style="--index:${i};--plate:var(--plate-${c.art});--tone:${tone([5,3,4,7][i])}">
          <span class="h-face">${atlasDesign.ring()}<span class="h-family">${esc(c.family)}</span>
          <span class="h-picture" role="img" aria-label="${esc(c.alt)}"></span>
          <span class="h-name">${esc(c.title)}</span><i>${esc(c.number)}</i></span>
        </button>`).join('')}</div>
        <div id="h-caption" aria-live="polite" aria-atomic="true">${text(0)}</div>
      </div></section>`
  }
  document.addEventListener('click',e=>{
    if(e.target.closest?.('.h-read-hand')){
      const stage=document.getElementById('h-examples');
      stage.scrollIntoView({block:'start',behavior:calm?'instant':'smooth'});
      stage.querySelector('[aria-pressed=true]').focus({preventScroll:true});
      return
    }
    const button=e.target.closest?.('.h-hand button[data-plate]');
    if(!button||button.getAttribute('aria-pressed')==='true')return;
    const index=Number(button.dataset.plate);
    const prior=button.parentElement.querySelector('[aria-pressed=true]');
    prior.setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    document.getElementById('h-caption').innerHTML=text(index);
    if(e.isTrusted)mapSounds.read(index+3,index<Number(prior.dataset.plate)?-1:1)
  });
  return {deck,records:()=>structuredClone(book)}
})();
