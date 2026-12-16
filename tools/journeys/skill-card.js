// A visitor's selection, never an owner-issued credential or a new profile.
// Only the already visible portrait, plate, glyphs and aggregates reach canvas.
function skillCard({tree,sky,compare,card,areaBy,subjectOf,el,tag,div,button,how,
    fmt,readSet,openWork,openSkill,navigate,sync,send,groupFor,brief}){
  const stage=el('dialog','sk-catalog sc-stage');
  stage.setAttribute('aria-labelledby','sc-title');
  document.body.append(stage);
  const head=el('h3','','Character card');head.id='sc-title';
  const end=button('Close ×','sk-text',()=>stage.close());
  const canvas=el('canvas','sc-canvas');
  canvas.width=960;canvas.height=1440;canvas.setAttribute('role','img');
  const reverse=el('canvas','sc-reverse');
  reverse.width=canvas.width;reverse.height=canvas.height;reverse.setAttribute('aria-hidden','true');
  const paper=el('span','sc-paper'),faces=el('span','sc-faces'),caption=div('sc-caption');
  faces.append(canvas,reverse);paper.append(faces);
  const flip=button('','sc-turn',()=>{
    back=!back;face();send('picked',{id:groupFor(match?.area||doc.skills[0].chakra).start})
  });
  const tip=el('span','sc-tip');
  flip.append(paper,tip);flip.disabled=true;
  const field=el('select','sk-filter');
  field.id='sc-project';
  const which=el('label','sk-tag','Feature a matching project');which.htmlFor=field.id;
  const distribution=el('small','sc-distribution');
  const choice=div('sc-choice',which,field,distribution),info=div('sc-info');
  const entries=div('sc-entries');
  const save=button('Save PNG ↓','sk-primary',()=>{
    const token=version,side=back?'Work':'Portrait';
    const selected=back?reverse:canvas;
    selected.toBlob(blob=>{
      if(!blob||version!==token||!stage.open)return;
      const url=URL.createObjectURL(blob),a=el('a','');a.href=url;
      a.download='Hapa-Calder-'+doc.skills.map(s=>s.id).join('-')+'-'+(match?.key||'none')+'-'+side+'.png';
      a.click();setTimeout(()=>URL.revokeObjectURL(url),4000)
    },'image/png')
  });
  const json=button('Card data ↓','sk-text',()=>brief(cardData(),'Character'));
  const status=el('small','sc-status');status.setAttribute('role','status');
  const area=div('sc-right',caption,choice,entries,info,div('sc-buttons',save,json),status);
  stage.append(div('sc-header',head,end),div('sc-body',flip,area));
  let doc,match,assets,opener,back=false,version=0;
  function face(){
    flip.classList.toggle('sc-flipped',back);
    flip.dataset.side=back?'work':'portrait';
    canvas.setAttribute('aria-hidden',String(back));reverse.setAttribute('aria-hidden',String(!back));
    tip.textContent=back?'↶   Turn to portrait':match?'↻   Turn to project details':'↻   Turn to skill dates';
    flip.setAttribute('aria-label',tip.textContent.slice(1).trim());
    save.textContent=(back?'Save back':'Save front')+' PNG ↓';
    save.setAttribute('aria-label',save.textContent.replace('↓','').trim());
    sync({card:match?.key||'none',face:back?'work':'portrait'})
  }
  function leave(fn){
    opener=null;stage.close();fn()
  }
  const size=n=>n.toLocaleString('en-US');
  function cardData(){
    return card(doc,match?.key)
  }
  function artwork(){
    const load=src=>{const img=new Image();img.src=src;return img.decode().then(()=>img)};
    const vector=(s,dim)=>load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
      s.replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" `).replaceAll('currentColor',s===sky.ring?'#ffcf80':'currentColor')));
    const plate=getComputedStyle(document.documentElement).getPropertyValue('--plate-observatory').match(/data:image\/webp;base64,[a-zA-Z0-9+/=]+/)[0];
    return Promise.all([load(sky.portrait),load(plate),vector(sky.ring,680),...tree.areas.map(a=>vector(sky.glyphs[a.id],128))])
  }
  function paint([portrait,plate,ring,...flowers],work=false){
    const x=(work?reverse:canvas).getContext('2d'),W=960,H=1440,m=W/2,ivory='#fff5df',gilt='#f6cf8d',fog='#bfd1e8',night='#071124';
    const font='Georgia,serif',small='-apple-system,system-ui,sans-serif',mono='Menlo,monospace';
    const hue=s=>areaBy(s.chakra).color,primary=hue(doc.skills[0]);
    function text(s,h,v,w,color=ivory,face=font,align='center',weight=400,max=800){
      x.fillStyle=color;x.textAlign=align;x.textBaseline='middle';
      x.font=weight+' '+w+'px '+face;
      const measured=x.measureText(s).width;
      if(measured>max)x.font=weight+' '+Math.floor(w*max/measured)+'px '+face;
      x.fillText(s,h,v)
    }
    function line(x1,y1,x2,y2,color,width=1){
      x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.strokeStyle=color;x.lineWidth=width;x.stroke()
    }
    function circle(cx,cy,r){x.beginPath();x.arc(cx,cy,r,0,Math.PI*2)}
    function gem(h,v,r,c){
      x.fillStyle=c;x.beginPath();x.moveTo(h-r,v);x.lineTo(h,v-r);x.lineTo(h+r,v);x.lineTo(h,v+r);x.fill()
    }
    function rule(v){
      line(68,v,456,v,'#d5b07494',1.5);line(504,v,892,v,'#d5b07494',1.5);
      gem(m,v,11,gilt);gem(m,v,7,night);gem(m,v,4,ivory)
    }
    function lines(value,top,width,px,limit,lineHeight,ink,face=small){
      let rows;
      do{
        x.font='400 '+px+'px '+face;
        rows=[''];
        for(const word of value.split(/\s+/)){
          const i=rows.length-1,trial=(rows[i]+' '+word).trim();
          if(rows[i]&&x.measureText(trial).width>width){rows.push(word);continue}
          rows[i]=trial
        }
        if(rows.length<=limit||px<=17)break;
        px--
      }while(true);
      if(rows.length>limit)rows.splice(limit-1,rows.length-limit+1,rows.slice(limit-1).join(' '));
      if(rows.length>1){
        const measure=row=>x.measureText(row).width;
        for(let z=0;z<limit;z++)for(let i=rows.length-1;i>0;i--){
          const words=rows[i-1].split(' ');
          if(words.length<2)continue;
          const longer=words.pop()+' '+rows[i],shorter=words.join(' ');
          if(measure(longer)<=width&&Math.abs(measure(longer)-measure(shorter))<Math.abs(measure(rows[i])-measure(rows[i-1]))){
            rows[i]=longer;rows[i-1]=shorter
          }
        }
      }
      rows.forEach((row,i)=>text(row,m,top+lineHeight*i,px,ink,face,'center',400,width))
    }
    function workFace(){
      const data=cardData(),t=match?.requests;
      const group=areaBy(match?.area)||areaBy(doc.skills[0].chakra);
      const color=group.color,cy=161;
      const glow=x.createRadialGradient(m,cy,30,m,cy,275);
      glow.addColorStop(0,color+'80');glow.addColorStop(1,color+'00');
      x.fillStyle=glow;x.fillRect(81,39,798,480);
      x.drawImage(ring,m-149,cy-149,298,298);
      circle(m,cy,89);x.fillStyle=night;x.fill();x.strokeStyle=gilt;x.stroke();
      x.drawImage(flowers[tree.areas.indexOf(group)],m-84,cy-84,168,168);
      text('H A P A',66,79,30,gilt,font,'left',700);
      text('W O R K',894,79,23,gilt,mono,'right',600);
      const veil=x.createLinearGradient(0,211,0,610);
      veil.addColorStop(0,'#06102500');veil.addColorStop(.4,'#061025a8');veil.addColorStop(1,'#0610258a');
      x.fillStyle=veil;x.fillRect(0,211,960,400);
      text(match?match.area.toUpperCase()+'   /   FEATURED PROJECT':'PERSONAL RECORD',m,328,23,color,mono,'center',650);
      text(match?.name||'Individual skills',m,395,60,ivory,font,'center',500,817);
      const n=doc.skills.length;
      const description=match?.description||(n===1?
        'This skill appears in Calder’s conversations. It has no direct project link in this edition.':
        'Each of these skills appears in Calder’s conversations. No project links them all.');
      lines(description,464,785,30,4,34,fog);
      rule(606);
      text(match?how(t,'input')+(t===1?' names':' name')+' this project · All roles':'First appearance across all roles',m,650,29,ivory,small,'center',600);
      text('SKILL',75,708,22,gilt,mono,'left',600);
      text(match?(doc.evidenceScope?.name.toUpperCase()||'MATCHING')+' INPUTS':'FIRST SEEN · ALL ROLES',884,708,22,gilt,mono,'right',600);
      const gap=326/n;
      doc.skills.forEach((s,i)=>{
        const y=732+gap*(i+.5),tone=hue(s),value=match?.hits.find(h=>h.id===s.id)?.requests;
        x.fillStyle=tone+'10';x.fillRect(62,y-gap/2+4,836,gap-8);
        x.drawImage(flowers[tree.areas.findIndex(g=>g.name===s.chakra)],74,y-41,82,82);
        text((s.chakra+' / '+s.action).toUpperCase(),171,y-28,21,tone,mono,'left',600);
        text(subjectOf(s).name,171,y+5,34,ivory,font,'left',500,match?530:422);
        if(match){
          text(size(value),870,y-6,44,ivory,font,'right',500);
          line(171,y+36,870,y+36,tone+'37',4);line(171,y+36,171+699*value/t,y+36,tone,5)
        }else text(s.first?fmt(s.first):'Undated',870,y,30,ivory,small,'right',500,230);
        if(n===1)text(subjectOf(s).purpose,m,y+102,26,fog,small,'center',400,795)
      });
      text(match?'One input can involve several skills.':'Dates follow the recorded human inputs.',m,1096,25,fog,small);
      rule(1140);
      const choice=data.decisions[0];
      const heading=choice?'RELATED DECISION   ·   '+fmt(choice.date).toUpperCase():match?'ACROSS THE PORTFOLIO':'PROJECT COVERAGE';
      const rest=doc.coverage.all,others=doc.coverage.some;
      const below=match?how(rest,'project')+(rest===1?' lists ':' list ')+(n>1?'all '+n+' skills':'this skill')+
        (others?', with '+how(others,'partial match','partial matches')+'.':'.'):
        how(doc.coverage.projectsWithLeading,'project')+' have skill links out of '+how(doc.coverage.projects,'record')+'.';
      text(heading,m,1189,22,gilt,mono,'center',600);
      lines(choice?.title||below,1241,773,35,2,41,ivory,font)
    }
    x.fillStyle=night;x.fillRect(0,0,W,H);
    const w=785*plate.width/plate.height;
    x.drawImage(plate,(W-w)*.59,0,w,785);
    const shade=x.createLinearGradient(0,0,0,751);
    for(const [where,color] of [[0,'#060d20f4'],[.24,'#07142663'],[.5,'#0518302e'],[.68,'#07112496'],[.88,night],[1,night]])shade.addColorStop(where,color);
    x.fillStyle=shade;x.fillRect(0,0,W,785);
    for(let i=0;i<115;i++){
      const r=i%13?1.5:4;
      gem(43+i*379%875,70+i*i*193%515,r,i%7?ivory+'86':primary)
    }
    if(work)workFace();
    else faceArt();
    function faceArt(){
      const y=337;
      const glow=x.createRadialGradient(m,y,105,m,y,334);
      glow.addColorStop(0,primary+'ab');glow.addColorStop(1,primary+'00');
      x.fillStyle=glow;x.fillRect(109,18,742,665);
      x.drawImage(ring,m-318,y-318,636,636);
      x.save();circle(m,y,178);x.clip();
      const sw=portrait.width*.295;
      x.drawImage(portrait,portrait.width*.066,portrait.height*.025,sw,sw,m-178,y-178,356,356);
      x.restore();
      for(const r of [178,185]){circle(m,y,r);x.strokeStyle=r===178?primary:gilt;x.lineWidth=2;x.stroke()}
      const active=new Set(doc.skills.map(s=>s.chakra));
      tree.areas.forEach((a,i)=>{
        const angle=Math.PI*2*i/7,xx=m+232*Math.sin(angle),yy=y-232*Math.cos(angle),lit=active.has(a.name),r=lit?51:38;
        circle(xx,yy,r-5);x.fillStyle=night;
        x.shadowBlur=lit?32:0;x.shadowColor=a.color;x.fill();
        x.strokeStyle=lit?a.color:'#d2c7ac75';x.stroke();x.shadowBlur=0;
        x.globalAlpha=lit?1:.73;x.drawImage(flowers[i],xx-r,yy-r,2*r,2*r);x.globalAlpha=1
      });
      text('H A P A',66,79,30,gilt,font,'left',700);
      text('H U M A N',894,79,23,gilt,mono,'right',600);
      x.shadowBlur=20;x.shadowColor='#010917';
      text('Calder Wong',m,642,80);x.shadowBlur=0;
      const n=doc.skills.length,load=doc.preset?.name||how(n,'skill')+' equipped';
      text(load,m,709,34,primary,small,'center',550);
      rule(759);
      for(const [word,h] of [[doc.evidenceScope?doc.evidenceScope.name.toUpperCase()+'  /  SKILL':'ALL WORK  /  SKILL',75],[tree.activity?'INPUTS':'EXCHANGES',642],[doc.evidenceScope?'ALL CHATS':'CONVERSATIONS',884]])text(word,h,803,22,gilt,mono,h===75?'left':'right',600);
      const gap=326/n;
      doc.skills.forEach((s,i)=>{
        const y=828+gap*(i+.5),color=hue(s),a=tree.areas.findIndex(g=>g.name===s.chakra);
        const tint=x.createLinearGradient(64,0,896,0);
        tint.addColorStop(0,color+'20');tint.addColorStop(1,color+'04');x.fillStyle=tint;
        x.fillRect(62,y-gap/2+5,836,gap-10);line(63,y-gap/2+5,63,y+gap/2-5,color,3);
        x.drawImage(flowers[a],76,y-41,82,82);
        text((s.chakra+' / '+s.action).toUpperCase(),168,y-22,21,color,mono,'left',600);
        text(subjectOf(s).name,168,y+15,36,ivory,font,'left',500,339);
        text(size(s.selectedInputs??s.exchanges),637,y,42,ivory,font,'right');
        text(size(s.conversations),878,y,42,ivory,font,'right');
        if(n<3)text(s.first?'First seen · all roles '+fmt(s.first):'First date unrecorded',169,y+55,22,fog,small,'left')
      });
      const total=doc.coverage.all;
      text(match?'FEATURED PROJECT':'PROJECT RECORDS',m,1198,23,gilt,mono,'center',600);
      text(match?.name||(n===1?'No linked project listed':'No shared project listed'),m,1251,44,ivory,font,'center',400,780);
      text(total?how(total,'project')+(total===1?' lists ':' list ')+(n===1?'this skill':'all '+n+' skills'):'No match in the skill links for '+doc.coverage.projectsWithLeading+' projects',
        m,1297,25,fog,small);
    }
    rule(1334);
    text('HAPA LIVING RÉSUMÉ   ·   '+doc.asOf+'   ·   '+doc.source.revision.slice(0,9),m,1373,21,fog,mono,'center',500);
    for(const r of [15,27,36]){
      x.strokeStyle=r===27?gilt:'#c39b6199';x.lineWidth=r===27?2:1;
      x.beginPath();x.roundRect(r,r,W-2*r,H-2*r,Math.max(42-r,7));x.stroke()
    }
    for(const xx of [36,W-36])for(const yy of [36,H-36]){
      gem(xx,yy,18,gilt);gem(xx,yy,14,night);gem(xx,yy,8,primary)
    }
  }
  async function redraw(){
    const token=++version,packet=cardData();
    canvas.hidden=true;save.disabled=flip.disabled=true;status.textContent='Preparing the portrait…';
    const children=doc.skills.map(s=>{
      const text=el('span','',(doc.evidenceScope?.name||'Overall')+' · '+how(s.selectedInputs??s.exchanges,tree.activity?'input':'exchange')+' · '+how(s.conversations,'conversation')+(doc.evidenceScope?' across all roles':''));
      const hit=button('','sc-entry',()=>leave(()=>openSkill(s.id)));
      hit.style.setProperty('--hue',areaBy(s.chakra).color);
      hit.append(el('b','',s.name+' ↗'),text);
      if(match)hit.append(el('small','',how(match.hits.find(h=>h.id===s.id).requests,doc.evidenceScope?doc.evidenceScope.name+' input':'input')+' here'));
      else hit.append(el('small','',s.first?'First seen · all roles '+fmt(s.first):'First date unrecorded'));
      return hit
    });
    entries.replaceChildren(...children);
    info.replaceChildren();
    if(match){
      distribution.textContent=how(match.requests,'input')+(match.requests===1?' names':' name')+' this project across all roles. Each can involve several skills.';
      const b=button('Inspect project →','sk-text',()=>leave(()=>openWork(match.key)));
      info.append(el('p','sk-body',match.description),b);
      const decision=packet.decisions[0];
      if(decision)info.append(button('Decision · '+decision.title+'\u00a0↗','sk-text sc-decision',
        ()=>leave(()=>navigate('practice-'+decision.date))));
      if(!field.childElementCount||field.value!==match.key)field.value=match.key
    }else info.append(el('p','sk-body','No project links to this entire selection. You can save the individual observations together.'));
    canvas.setAttribute('aria-label',packet.record+' · '+doc.skills.map(s=>s.name).join(' / ')+' · '+(match?.name||'No matching project'));
    face();
    try{
      const images=await (assets??=artwork());
      if(token!==version||!stage.open)return;
      paint(images);paint(images,true);
      canvas.hidden=false;save.disabled=flip.disabled=false;
      status.textContent='960 × 1440 PNG   ·   '+doc.asOf+'   ·   '+doc.source.revision.slice(0,9)
    }catch{
      status.textContent='The portrait could not load. Card data is still available.'
    }
  }
  function show(key,trigger,side){
    if(!readSet().length||stage.open)return false;
    doc=compare(tree,readSet());
    const exact=doc.matches.filter(w=>w.all);
    try{match=card(doc,key).project}catch{return false}
    caption.replaceChildren(tag(how(doc.coverage.all,'matching project')),el('h4','',doc.preset?.name||'Equipped skills'));
    choice.hidden=!match;
    field.replaceChildren(...exact.map(w=>new Option(w.name,w.key)));
    stage.style.setProperty('--accent',areaBy(doc.skills[0].chakra).color);
    back=side==='work';
    opener=trigger||document.querySelector('.sc-open');
    stage.showModal();redraw();
    return true
  }
  field.onchange=()=>{match=doc.matches.find(w=>w.all&&w.key===field.value);redraw();send('picked',{id:groupFor(doc.skills[0].chakra).start})};
  stage.onclose=()=>{
    if(stage.open)return;
    version++;sync();canvas.hidden=true;
    if(opener?.isConnected)opener.focus();
    opener=null
  };
  stage.onclick=e=>{
    if(e.target!==stage)return;
    const r=stage.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)stage.close()
  };
  return show
}
