// One tab stop per Chakra. Keep the stars as native links for direct access,
// discovery and return focus. The dialog is an alternative to precision pointing.
const skyPicker=(()=>{
  const idOf=a=>a.dataset.star||a.dataset.role;
  const forPoint=a=>starById.get(idOf(a));
  const members=room=>[...room.querySelectorAll('a.speck')];
  let pop=null;
  function dismiss(){
    if(pop){const previous=pop;pop=null;previous.close();previous.remove()}
  }
  function open(room,center,source,near=[]){
    dismiss();hidePeek();
    const dlg=pop=document.createElement('dialog');
    dlg.className='hs-pick';dlg.setAttribute('aria-labelledby','hs-title');
    dlg.innerHTML='<div class="hs-top"><div><small>STAR MAP</small><h2 id="hs-title"></h2></div><button type="button" aria-label="Close star list" autofocus>×</button></div>'+
      '<div class="hs-groups" aria-label="Choose a Chakra" role="group"></div><div class="hs-list"></div>';
    const groups=dlg.querySelector('.hs-groups'),list=dlg.querySelector('.hs-list');
    const links=members(room);
    function draw(k,items=null){
      const shown=items||links.filter(a=>Number(a.dataset.center)===k).sort((a,b)=>forPoint(a).name.localeCompare(forPoint(b).name));
      dlg.style.setProperty('--tone',tone(k));
      dlg.querySelector('h2').textContent=items?'Which star?':C(k).term+' · '+house(k)[0];
      groups.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(!items&&Number(b.dataset.group)===k)));
      list.innerHTML=shown.map(el=>{
        const s=forPoint(el),role=s.layer==='role';
        return '<a style="--tone:'+tone(s.center)+'" href="'+esc(el.hash)+'"><span aria-hidden="true">'+(role?'◇':'✧')+'</span><span><b>'+esc(s.name)+'</b><small>'+esc(s.summary||s.question||C(s.center).term)+'</small></span><em>'+(role?'Role':C(s.center).term)+'</em></a>'
      }).join('');
      list.scrollTop=0;
    }
    for(const c of centers){
      const b=document.createElement('button');
      b.type='button';b.style.setProperty('--tone',c.color);b.textContent=c.term;b.dataset.group=c.id;
      b.onclick=()=>draw(c.id);
      groups.append(b);
    }
    draw(center,near.length?near:null);
    const close=()=>{
      dismiss();
      if(source?.isConnected){hoverPin=source;source.focus({preventScroll:true})}
    };
    dlg.querySelector('button').onclick=close;
    dlg.oncancel=e=>{e.preventDefault();close()};
    dlg.addEventListener('click',e=>{
      if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}
      if(e.target.closest('a'))dismiss()
    });
    dlg.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      const rows=[...list.querySelectorAll('a')],j=rows.indexOf(e.target);
      if(!rows.length)return;
      const d=e.key==='ArrowUp'?-1:1;
      e.preventDefault();rows[j<0?(d>0?0:rows.length-1):(j+d+rows.length)%rows.length].focus();
    };
    document.body.append(dlg);dlg.showModal();
  }
  function bind(room){
    const marks=members(room),flowers=[...room.querySelectorAll('.skyHeart')];
    const group=k=>flowers.find(el=>Number(el.dataset.center)===k);
    room.setAttribute('role','group');room.setAttribute('aria-label','Seven Chakras. Enter opens the journey. Use the arrow keys to visit stars in a group, Space for the list and Escape to return.');
    // Hover and focus never change the hit regions. Decorative halos cannot win a tap.
    flowers.forEach(el=>el.setAttribute('aria-keyshortcuts','ArrowRight ArrowLeft ArrowDown ArrowUp Space'));
    const button=app.querySelector('.horizon [data-stars]');
    if(button)button.onclick=()=>open(room,7,button);
    room.addEventListener('keydown',e=>{
      const a=e.target.closest('.skyHeart,.speck');
      if(!a||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
      const k=+a.dataset.center,items=marks.filter(el=>+el.dataset.center===k);
      if(e.key===' '){e.preventDefault();open(room,k,a);return}
      if(e.key==='Escape'&&a.matches('.speck')){
        e.preventDefault();hidePeek();hoverPin=group(k);group(k)?.focus({preventScroll:true});return;
      }
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)||!items.length)return;
      e.preventDefault();const i=items.indexOf(a),dir=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
      const j=e.key==='Home'?0:e.key==='End'?items.length-1:i<0?(dir>0?0:items.length-1):(i+dir+items.length)%items.length;
      items[j].focus({preventScroll:true})
    });
    const name=document.createElement('span');
    name.className='hs-key-label';name.hidden=true;name.setAttribute('aria-hidden','true');room.append(name);
    room.addEventListener('focusin',e=>{
      const a=e.target.closest('.speck:focus-visible');
      if(!a)return;
      name.style.setProperty('--x',a.style.left);name.style.setProperty('--y',a.style.top);
      name.style.setProperty('--tone',a.style.getPropertyValue('--tone'));
      name.textContent=a.getAttribute('aria-label');name.hidden=false
    });
    room.addEventListener('focusout',()=>{name.hidden=true});
    let finger=null;
    room.addEventListener('touchstart',e=>{
      const t=e.touches[0];
      finger=e.touches.length===1?{x:t.clientX,y:t.clientY,at:performance.now()}:null
    },{passive:true});
    room.addEventListener('touchcancel',()=>{finger=null},{passive:true});
    // Intercept before the main router records the origin of a navigation.
    // Read positions at click time, including after a rotation or scale change.
    const resolve=e=>{
      if(!room.isConnected||!room.contains(e.target)||e.button||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!e.detail)return;
      if(e.target.closest('.nameplate,.skyHeart,.hs-label'))return;
      const touch=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents;
      const xy=touch&&finger&&performance.now()-finger.at<850?finger:{x:e.clientX,y:e.clientY};finger=null;
      const near=[];
      for(const a of marks){
        const b=a.getBoundingClientRect(),d=Math.hypot(b.x+b.width/2-xy.x,b.y+b.height/2-xy.y);
        if(d<=(touch?21:15))near.push({a,d})
      }
      if(!near.length)return;
      near.sort((a,b)=>a.d-b.d);
      const first=near[0],crowded=near.length>1&&first.d>3&&near[1].d-first.d<(touch?8:3);
      if(!crowded&&first.a.contains(e.target))return;
      e.preventDefault();e.stopImmediatePropagation();
      if(crowded)open(room,+first.a.dataset.center,first.a,near.map(it=>it.a));
      else first.a.click();
    };
    window.addEventListener('click',resolve,true);
    return ()=>window.removeEventListener('click',resolve,true)
  }
  let off;
  return {clear(){dismiss();off?.();off=null},init(room){off=bind(room)}}
})();
