function constellation(c){
 let a=region(c).concat(field.annotations.filter(n=>n.center===c)),feature=house(c)[2].split(' '),r=seeded(421+c*19);
 a=[...feature.map(getStar),...a.filter(n=>!feature.includes(n.id))];
 // Reserve a continuous band above the stars for the group and featured labels.
 const spots=[[333,0],[149,19],[254,56],[478,-46],[62,52],[433,40],[483,9],[94,1]];
 const ok=(x,y,gap)=>!spots.some(([u,v])=>Math.hypot(u-x,v-y)<gap)&&!(x<461&&y<4);
 for(const gap of [30,25,22])for(let k=0;k<3600&&spots.length<a.length;k++){
  const x=36+r()*460,y=(r()-.5)*165;
  if(ok(x,y,gap))spots.push([x,y])
 }
 if(spots.length<a.length)throw Error('star layout '+c);
 let lines='',html='';
 for(const [j,n]of a.entries()){
  const [u,v]=spots[j],x=ax(u,c),y=sy(c)+v;
  where.set(n.id,[x,y]);
  if(j){
   let [p,q]=spots.slice(0,j).sort(([m,f],[g,h])=>Math.hypot(m-u,f-v)-Math.hypot(g-u,h-v))[0];
   lines+=`<path d="M${ax(p,c)} ${sy(c)+q}L${x} ${y}" opacity="${j<8?.59:.27}"/>`
  }
  html+=`<a tabindex="-1" class="speck ${j<3?'major':''} ${j===0?'primaryStar':''}" ${n.layer==='role'?'data-role':'data-star'}="${n.id}" href="${n.href}" aria-label="${n.layer==='role'?'Role · ':'Node · '}${esc(n.name)} · ${C(c).term}"  style="--tone:${tone(c)};--d:${-r()*5}s;--size:${j===0?4:j<3?2.8:1.08+r()*.92}cqw;left:${x/11.8}%;top:${y/8}%">${n.layer==='role'?roleGem:dustIcon}${!j?`<span class="hs-label">${esc(n.name)}</span>`:''}</a>`
 }
 const s=c%2?1:-1,yy=sy(c),t=tone(c);
 let lace=Array.from({length:11},(_,i)=>`<path opacity="${i===5?.72:.26}" d="M${ax(333,c)} ${yy} C${ax(430,c)} ${yy-48+8*i},${ax(453,c)} ${yy+78-13*i},590 ${yy}"/>`).join('');
 lines=`<g stroke="${t}" stroke-width="1.15" fill="none">${lines}${lace}</g>`;
 html+=`<a class="skyHeart" style="--tone:${t};top:${yy/8}%" aria-label="Explore ${C(c).term}" href="#cluster/${c}">${lotus(c,t)}</a>
 <a href="#cluster/${c}" tabindex="-1" class="nameplate ${s<0?'rightSky':''}" style="--tone:${t};top:${(yy-77)/8}%"><b>${C(c).term}</b><sup>${region(c).length}</sup><small>${C(c).chakra} · ${house(c)[0]}</small></a>`;
 return {lines,html}
}
