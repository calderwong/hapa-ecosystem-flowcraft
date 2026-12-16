// Keep the demonstrated app separate from the illustrated exchange.
// The reader, the memory trail and the animated diagram share this packet.
const atlasLearning=(()=>{
 const paths=/* LEARNING */null;
 const group=['avatar-builder','role-npc','harness','second-brain-node','dreamer'];
 function read(key='avatar'){
   if(!Object.hasOwn(paths,key))throw Error('Unknown learning path');
   return structuredClone(paths[key])
 }
 function beat(k,i){
   const src=field.cycles[k].beats[i],step=paths[k].steps[i];
   return {...src,title:step.title,meaning:step.reason,example:step.change,output:step.output,
     captions:step.exchanges.map(x=>x.action),step}
 }
 function link(id){
   const n=getStar(id);
   return '<a style="--who:'+tone(n.center)+'" href="'+esc(n.href)+'">'+esc(n.name)+'</a>'
 }
 function status(x){
   return x.status==='proposed'?'Proposed':dataLabel[x.status]||'Unclassified'
 }
 function legAt(i){
   const step=paths[branch].steps[cursor],x=step.exchanges[i],row=$('.rl-path');
   if(!x||!row)return;
   const a=getStar(x.source),b=getStar(x.target);
   row.style.setProperty('--from',tone(a.center));row.style.setProperty('--to',tone(b.center));
   row.dataset.proof=x.status;
   row.innerHTML=link(x.source)+'<span class="rl-thread"><i aria-hidden="true">✧</i><b>'+esc(status(x))+' →</b></span>'+link(x.target);
   const control=$('.rl-next-leg'),count=step.exchanges.length;
   control.hidden=count===1;
   control.textContent='Link '+(i+1)+' of '+count+'  ↻';
   control.title='Show the next exchange in this step';
   control.onclick=()=>{
     const next=(i+1)%count,at=((cuts[next-1]||0)+cuts[next])/(2*cuts.at(-1));
     pauseOrbit();seekTo(stepStart(cursor+at),false)
   };
   if(!calm&&!scrubbing){
     const stamp=row.querySelector('i'),w=stamp.parentElement.clientWidth;
     stamp.animate([{transform:'translateX(0) rotateY(-50deg)'},{transform:'translateX('+w*.5+'px) rotateY(0deg) scale(1.2)'},{transform:'translateX('+w+'px) rotateY(50deg)'}],
       {duration:850,easing:'cubic-bezier(.18,.58,.27,1)',fill:'forwards'})
   }
 }
 function paint(s){
   const step=s.step,heading=$('.tracing .headline'),aside=$('#caption');
   if(!step||!heading||!aside)return;
   let box=$('.rl-story');
   if(!box){
     box=document.createElement('section');box.className='rl-story';box.setAttribute('aria-label','Follow the example');
     box.innerHTML='<div class="rl-actions"><button type="button" aria-label="Previous illustrated step">←</button><h2></h2><button type="button" aria-label="Next illustrated step">→</button></div><div class="rl-path"></div><div class="rl-change"></div>';
     heading.append(box);
     const linkStep=document.createElement('button');
     linkStep.className='rl-next-leg';linkStep.type='button';
     $('#passage').after(linkStep);
     box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>goBeat(cursor+(i?1:-1)));
   }
   box.style.setProperty('--accent',tone(getStar(s.route.at(-1)).center));
   box.querySelector('h2').textContent=pill(cursor+1)+' / 08 · '+step.title;
   box.querySelector('.rl-change').innerHTML='<b>'+esc(step.input)+' → '+esc(step.output)+'</b><span>'+esc(step.change)+'</span>';
   box.querySelector('h2').setAttribute('aria-live',running?'off':'polite');
   const asideMenu=aside.querySelector('.castTitle');
   aside.querySelector('.scene').textContent=step.exchanges.map(x=>x.action).join(' ');
   const story=paths[branch],clip=step.recording;
   const label=clip.kind==='verified'?'Recorded action':clip.kind==='related_proof'?'Related recording':'Recorded preview';
   const screen=aside.querySelector('.screenNote');
   screen.innerHTML='<b>'+label+' · '+esc(getStar(clip.app).name)+'</b> '+esc(s.screen);
   const extra=document.createElement('details');extra.className='rl-source';
   extra.innerHTML='<summary>Which links have evidence?</summary><p>Second Brain keeps the original. The moving Card represents the example. Each recording shows one app.</p>'+
     step.exchanges.map(x=>'<div>'+link(x.source)+' → '+link(x.target)+'<strong>'+esc(status(x))+'</strong><p>'+esc(x.action)+'</p><small>'+esc(x.reference)+' · '+esc(story.source+'#'+x.pointer)+'</small></div>').join('')+
     '<a href="#origins/agents?stars='+group.join(',')+'">Read the memory trail →</a>';
   asideMenu.before(extra);
 }
 return {read,beat,legAt,paint,group}
})();
