// A reversible, seekable shot. Positions are CSS pixels relative to the lens.
// Only the timeline samples time. The renderer owns no timers or media.
const chapterClouds=new Map(); // Seven 504 × 322 textures maximum, shared on repeat visits.
function chakraLight(canvas, c) {
  'use strict';
  const {PI, cos, sin, sqrt, abs, max, min, floor, pow, hypot} = Math;
  const tau = PI*2, amber = '#ffcb76', silk = '#fff0ce', pearl = '#f6f6ff';
  const tint = tone(c);
  const accent = ['','#ffb15b','#ff788f','#fff3a6','#50d2e8','#759bff','#d486ff','#ff8ccf'][c];
  const shade = ['','#9f4268','#a85636','#a87728','#169578','#246baf','#5051b7','#8446ba'][c];
  const ctx = canvas.getContext('2d', {alpha:true});
  const rng = seeded(47587 + c*37);
  const clamp = x => max(0,min(1,x));
  const lerp = (a,b,f) => a+(b-a)*f;
  function ease(a,b,u) { const f=clamp((u-a)/(b-a)); return f*f*(3-2*f) }
  function gauss() {return rng()+rng()+rng()-1.5}
  const points = Array.from({length:1180},()=>({
    x:rng()*2-1, y:rng()*2-1, z:rng(), t:rng()*tau, l:rng(), m:rng(), g:gauss()
  }));
  const rolls = Array.from({length:2600},()=>[rng(),rng(),rng(),rng()]);
  const layer=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const lamps=new Map();
  function sprite(color) {
    if (lamps.has(color)) return lamps.get(color);
    const bmp=layer(128), b=bmp.getContext('2d');
    const g=b.createRadialGradient(64,64,0,64,64,64);
    for(const [r,a] of [[0,'ff'],[.025,'e7'],[.082,'82'],[.18,'46'],[.32,'24'],[.55,'0e'],[1,'00']])
      g.addColorStop(r,color+a);
    b.fillStyle=g;b.fillRect(0,0,128,128);lamps.set(color,bmp);
    return bmp;
  }
  const lamp=(x,y,r,col,a=1)=>{
    if(a<.002 || r<.05) return;
    ctx.globalAlpha=clamp(a);ctx.drawImage(sprite(col),x-r,y-r,r*2,r*2);
  };
  function dot(x,y,r,col,a=1) {
    if(r<.12 || a<.007) return;
    ctx.globalAlpha=clamp(a);ctx.fillStyle=col;
    if(r<.83) {ctx.fillRect(x-r,y-r,2*r,2*r);return}
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
  }
  function gem(x,y,r,col,a=1,turn=0) {
    if (a<.005) return;
    lamp(x,y,r*5,col,a);
    ctx.save();ctx.translate(x,y);ctx.rotate(turn);ctx.globalAlpha=clamp(a);
    ctx.fillStyle=pearl;
    ctx.beginPath();ctx.moveTo(0,-r*1.32);
    for(let j=0;j<4;j++){
      ctx.quadraticCurveTo(0,0,r,0);
      ctx.rotate(PI/2);
    }
    ctx.fill();ctx.restore();
  }
  function line(pts,col,a,width=1,paint=0,close=false) {
    if (a<.002 || !pts.length) return;
    ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
    for(let j=1;j<pts.length;j++) ctx.lineTo(pts[j][0],pts[j][1]);
    if(close) ctx.closePath();
    if(paint){ctx.globalAlpha=clamp(paint);ctx.fillStyle=col;ctx.fill()}
    ctx.globalAlpha=clamp(a);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();
  }
  function ellipse(x,y,w,h,rot,col,alpha,pen=1,from=0,to=tau) {
    if(alpha<.002||w<=0||h<=0)return;
    ctx.beginPath();ctx.ellipse(x,y,w,h,rot,from,to);
    ctx.strokeStyle=col;ctx.lineWidth=pen;ctx.globalAlpha=clamp(alpha);ctx.stroke();
  }
  // Small deterministic, ridged noise texture. Reprojected during camera moves.
  // Never a photograph, frame of the reference movie, or captured UI.
  function clouds(){
    const w=504,h=322, sky=layer(w,h), b=sky.getContext('2d'), im=b.createImageData(w,h);
    const table=Float32Array.from({length:16384},()=>rng());
    const color=[1,3,5].map(i=>parseInt(shade.slice(i,i+2),16));
    const edge=[1,3,5].map(i=>parseInt(accent.slice(i,i+2),16));
    function noise(x,y){
      const i=floor(x),j=floor(y),s=ease(0,1,x-i),t=ease(0,1,y-j),a=(i+128*j)&16383;
      return lerp(lerp(table[a],table[(a+1)&16383],s),
        lerp(table[(a+128)&16383],table[(a+129)&16383],s),t);
    }
    function layers(x,y) {
      let a=.54,v=0;
      for(let k=0;k<6;k++) {
        v+=a*noise(x,y);
        const z=x*1.71-y*1.19+7.1;y=y*1.71+x*1.19+1.5;x=z;a*=.52;
      }
      return v;
    }
    let i=0;
    for(let j=0;j<h;j++){
      const y=2*j/h-1;
      for(let k=0;k<w;k++){
        const x=2*k/w-1,u=x*3,v=y*2.6,d=layers(u+4.7,v+6),m=layers(u+3*d,v-2*d);
        const z=layers(2*u-1.1*m,2*v+d-.5);
        const bow=y-.42*sin(3*x+c*.63)-.6*(m-.5)-.35*(z-.4);
        const cloud=Math.exp(-bow*bow*5.1)*(.32+d);
        const dust=clamp((.82*m+.45*z-.45)*2);
        const mix=.45*pow(dust,2)*cloud;
        const rim=pow(clamp((z-.4)*1.8),2)*cloud*.077;
        for(let k=0;k<3;k++)im.data[i++]=color[k]*mix+edge[k]*rim+1.4*rng();
        im.data[i++]=255;
      }
    }
    b.putImageData(im,0,0);
    return sky;
  }
  let nebulaTexture, W,H,dpr,R,X,Y,A,phase,open,settle,surge,idle,T,reach;
  let vX,vY,vZ,rX,rY,rZ;
  function rotate(yaw,pitch,roll=0){
    vX=cos(yaw);rX=sin(yaw);vY=cos(pitch);rY=sin(pitch);vZ=cos(roll);rZ=sin(roll);
  }
  function project(x,y,z=0) {
    const u=x*vX+z*rX, q=z*vX-x*rX, v=y*vY-q*rY, depth=y*rY+q*vY, f=4.5/(4.5-depth);
    return [X+R*f*(u*vZ-v*rZ),Y+R*f*(u*rZ+v*vZ),depth,f];
  }
  function path(n,fn){
    const list=[];
    for(let i=0;i<=n;i++) list.push(fn(i/n));
    return list;
  }
  function grain(pts,n,col,opacity=1,haze=.015,start=0) {
    for(let j=0;j<n;j++){
      const [u,v,w,z]=rolls[(j+start)%rolls.length],p=pts[floor(u*pts.length)];
      const l=(.52+.48*sin(tau*z+T*(.5+z*2)))**2;
      const size=(.22+.68*w+.57*l)*max(.73,min(1.32,R/220));
      const x=p[0]+R*haze*(v-.5),y=p[1]+R*haze*(w-.5);
      if(v>.9)lamp(x,y,8.8*size,col,opacity*(.15+.6*l));
      dot(x,y,size,v>.7?silk:col,opacity*(.35+.64*l));
    }
  }
  function sky(x,y,p,t,alpha,travel) {
    if(alpha<=0)return;
    const spread=reach, lens=spread*(1.35+travel*.15);
    ctx.globalCompositeOperation='lighter';
    ctx.save();ctx.translate(x,y);ctx.rotate(.17*open+.014*sin(t*.35));
    ctx.globalAlpha=alpha*(.52+.4*surge);
    ctx.drawImage(nebulaTexture,-lens*.55,-lens*.32,lens*1.1,lens*.64);ctx.restore();
    lamp(x,y,spread*.84,shade,alpha*(.66+.44*surge));
    const twist=.16*open+.018*sin(t*.21),co=cos(twist),si=sin(twist);
    for(let j=0;j<points.length;j++){
      const o=points[j], d=1.25-(o.z+travel*.66)%1, k=.84/d;
      const u=(o.x*co-o.y*si)*spread*.78*k,v=(o.y*co+o.x*si)*spread*.59*k;
      const sx=x+u,sy=y+v;
      if(sx<0||sx>W||sy<0||sy>H)continue;
      const fade=clamp((1.25-d)*6),intensity=(.64+.36*sin(o.t+t*(.35+o.m*1.92)));
      const power=alpha*fade*intensity, r=(.17+o.l**5*.87)*k;
      if (surge>.08&&o.m>.22) line([[sx-u*.073*surge,sy-v*.073*surge],[sx,sy]],tint,power*.68,max(.45,r*.94));
      if(o.l>.975)gem(sx,sy,r*2.45,tint,power*.85,o.t*.05);
      else dot(sx,sy,max(.31,r),o.m>.75?amber:o.m<.5?pearl:tint,power);
    }
  }
  function dial(radius,steps,turn,alpha,dashed=false) {
    const r=R*radius;
    if(dashed)ctx.setLineDash([1.5,6]);
    ellipse(X,Y,r,r,0,tint,.31*alpha,.72);
    ctx.setLineDash([]);
    ctx.beginPath();
    for(let i=0;i<steps;i++) {
      const q=i*tau/steps+turn,x=cos(q),y=sin(q),l=i%6?.009:.042;
      ctx.moveTo(X+x*r,Y+y*r);ctx.lineTo(X+x*(r-l*R),Y+y*(r-l*R));
    }
    ctx.globalAlpha=alpha*.51;ctx.strokeStyle=amber;ctx.lineWidth=.76;ctx.stroke();
    for(let k=0;k<4;k++){
      const q=turn+k*PI/2,x=X+cos(q)*r,y=Y+sin(q)*r;
      gem(x,y,min(5,R*.018),amber,alpha,q);
    }
  }
  // All geometries use the same perspective lens. A glowing thread connects
  // the sky, the signature and the gold seal on the back of the physical card.
  function lotusBloom(){
    rotate(.12*cos(T*.63),-.86*(1-open)+.25*cos(T*.56),T*.081+.48*open);
    for(let level=0;level<3;level++) {
      const n=[16,12,8][level],h=1.03-level*.206;
      const unfold=ease(.04+level*.07,.98,open);
      const width=PI/n*(1.28+level*.09);
      for(let i=0;i<n;i++){
        const q=i*tau/n+level*PI/n+sin(level*2+T*.43)*.16;
        const col=level===1?accent:i%2?tint:'#a8baff';
        function surface(u,s) {
          const fl=sin(PI*u), edge=pow(u,.53);
          const f=q+width*s*pow(fl,.7)+.12*fl+.07*level*edge;
          const r=h*(.086+.937*edge)*(.18+.82*unfold)*(1-.15*fl*s*s);
          const z=(1-unfold)*.84*u+h*(.26*fl*(1-s*s)-.31*edge+.11*s*s*fl)+level*.12;
          return project(r*cos(f),r*sin(f),z);
        }
        const petal=path(66,u=>surface(u<.5?2*u:2-2*u,u<.5?1:-1));
        const lit=A*(.85+.14*sin(T*1.7+q*3));
        line(petal,col,lit*.75,1.05,lit*.041,true);
        line(petal,col,lit*.08,4.1);
        for(let k=-3;k<=3;k++)line(path(26,u=>surface(u,k/4)),k===0?silk:col,lit*(k===0?.36:.19),.61);
        for(let k=1;k<8;k++)line(path(12,u=>surface(k/8,u*2-1)),col,lit*.134,.52);
        grain(petal,32,silk,lit,.047,i*39+level*731);
        const [x,y]=surface(1,0);
        lamp(x,y,R*.094,col,.45*lit);
        gem(x,y,R*.012,col,.9*lit,q);
      }
    }
  }
  function iris(){
    rotate(.3*sin(T*.44),-.2+.12*cos(T*.48),-.18+.13*sin(T*.51));
    const openEye=.18+.82*open;
    for(let j=0;j<2;j++){
      const side=j?1:-1;
      for(let i=0;i<31;i++){
        const y=i/30, b=path(100,u=>{
          const amp=pow(sin(u*PI),.84), swing=.07*sin(3*tau*u+T*.75+2*y);
          return project((u-.5)*(2.85-.29*y),side*amp*openEye*(.53+.55*y+.25*y*swing),
            .38*amp*(1-y)+.23*cos(tau*u+y*6+T*.83));
        });
        line(b,i%6===0?accent:tint,A*(i===0?.8:i%6===0?.41:.16),i===0?1.2:.68);
        grain(b,14,tint,A*.91,.04,120*i+73*j);
      }
    }
    const r=R*.546*openEye;
    ctx.save();ctx.globalCompositeOperation='source-over';dot(X,Y,r*.865,'#090f25',A*.85);ctx.restore();
    for(let j=0;j<200;j++){
      const q=j*tau/200+T*.18;
      const pts=path(15,u=>{
        const angle=q+sin(u*4+T*.5)*.033;
        const b=openEye*(.17+.32*u+.05*rolls[j][0]);
        return project(b*cos(angle),b*sin(angle),.27*(1-u));
      });
      line(pts,j%6?j%3?accent:tint:silk,A*(.24+.56*rolls[j][2]),.65+rolls[j][1]);
      const b=pts[floor(rolls[j][1]*14)];
      dot(b[0],b[1],.85,pearl,A*.77);
    }
    dial(.55*openEye,96,-T*.1,A);dial(.182*openEye,48,T*.3,A);
    for(let k=0;k<3;k++)ellipse(X,Y,R*(.66+.08*k),R*(.145+.068*k),T*.18+k*PI/3,pearl,A*.38,.8);
    gem(X+r*.3,Y-r*.53,6,silk,A);
  }
  function wave(){
    rotate(-.21*sin(T*.63),.21*sin(T*.77),-.13);
    for(let i=0;i<72;i++){
      const d=i/71,v=tau*d,f=.96+.03*cos(v*2+T*.7);
      const pts=path(132,u=>{
        const x=(u-.5)*3.23, env=pow(sin(u*PI),.7);
        const theta=v+x*5.25-T*2.25, amp=.52+.32*cos(x*3-T*1.36);
        const y=env*(.29*sin(x*5-T*1.9)+amp*.87*cos(theta)*f);
        const z=env*(amp*.84*sin(theta)+.12*cos(3*x+T));
        return project(x,y*open,z*open);
      });
      const col=i<7?amber:d>.54?tint:accent;
      line(pts,col,A*(i%9?.16:.65),i%9?.74:1.28);
      grain(pts,27,col,A,.066,49*i);
      if(i%9===0) {
        const [x,y]=pts[floor(((T*.45+d)%1)*131)];
        gem(x,y,5,col,A);
      }
    }
    for(const s of [-1,1]){
      const [x,y]=project(s*1.615,0);
      for(let j=0;j<6;j++) {
        const d=(T*.61+j/6)%1;
        ellipse(x,y,R*(.02+.13*d),R*(.03+.48*d),.08,tint,A*.85*(1-d),1.1);
      }
      gem(x,y,R*.052,tint,A);
    }
  }
  function lattice(){
    rotate(.4*cos(T*.77)+1.1*(1-open),.32*sin(T*1.1),-.31*open+.13*T);
    const vertices=[];
    for(let j=0;j<2;j++){
      for(let i=0;i<3;i++){
        const q=(j*PI/3+i*tau/3)-PI/2;
        vertices.push([cos(q)*.96,sin(q)*.96,j?.28:-.28]);
      }
      vertices.push([0,0,j?-1.23:1.23]);
    }
    for(let i=0;i<8;i++) {
      const v=vertices[i], [x,y,z]=project(...v);
      for(let k=i+1;k<8;k++) {
        if((k<4)!==(i<4))continue;
        const end=vertices[k];
        for(let j=-4;j<=4;j++){
          const pts=path(44,u=>{
            const r=(j/4)*sin(u*PI), w=.12*r*cos(T+u*tau);
            return project(lerp(v[0],end[0],u)+w,lerp(v[1],end[1],u)+r*.08,lerp(v[2],end[2],u)+r*.34);
          });
          line(pts,i<4?tint:accent,A*(j===0?.92:.29),j===0?1.46:.6);
          if(!j) {
            const f=(T*.56+i*.35+k*.19)%1;
            for(let l=0;l<8;l++) {
              const a=(f-l*.018+1)%1, q=pts[floor(a*(pts.length-1))];
              lamp(q[0],q[1],(1-l/9)*14,amber,A*(1-l/10));
            }
            grain(pts,42,tint,A,.034,42*k+i*71);
          }
        }
      }
      line([[X,Y],[x,y]],silk,A*.51,.72);
      const f=(T*.74+i*.22)%1;
      gem(lerp(x,X,f),lerp(y,Y,f),4.4,amber,A);
      lamp(x,y,.171*R,tint,A*(.68+.22*z));gem(x,y,6+z*2,silk,A);
    }
    for(let j=0;j<4;j++){
      const a=j*PI/2+T*.27;
      const beam=path(74,u=>{
        const q=a+u*1.8, r=.4+1.57*u;
        return project(r*cos(q),r*sin(q),.42*sin(u*PI));
      });
      line(beam,tint,A*.46,.85);
      grain(beam,117,tint,A,.11,j*100);
    }
  }
  function compass(){
    const bearing=-PI*.32-.058*cos(T*.92)-2.75*(1-open);
    rotate(.33*(1-open),.19+.61*(1-open),0);
    dial(.83,120,0,A);dial(.645,48,-T*.043,A*.7);
    dial(.28,30,T*.08,A*.85);
    for(let i=0;i<24;i++){
      const a=i*tau/24-PI/2, big=i%3===0;
      const selected=i===3;
      const col=big?amber:tint;
      const w=big?.142:.06;
      const h=selected?1.25:big?1:.729;
      const r=.302;
      const profile=[[a-w,r],[a,h],[a+w,r],[a,.18]];
      const pts=profile.map(([t,k])=>project(cos(t)*k,sin(t)*k));
      line(pts,col,A*(big?.69:.46),big?1.02:.76,A*(selected?.19:big?.084:.022),true);
      for(let q=-3;q<=3;q++) {
        const beam=path(10,u=>{
          const b=a+q/3*w*pow(1-u,2),d=lerp(r,h,u);
          return project(cos(b)*d,sin(b)*d,q/16*sin(u*PI));
        });
        line(beam,q===0?pearl:amber,A*(selected?.68:.27),.65);
      }
      const [x,y]=pts[1];
      if(big)gem(x,y,selected?9:4,col,A);
      grain([pts[0],pts[1],pts[2]],11,silk,A*.7,.1,i*29);
    }
    for(let j=0;j<15;j++){
      const pts=path(70,u=>{
        const r=.05+u*1.47;
        const a=bearing+(1-u)**2*(j/10+.27)*cos(u*PI*2+T*.56)+j*.008;
        return project(cos(a)*r,sin(a)*r,.21*sin(u*PI));
      });
      line(pts,silk,A*.48,j?.6:1.7);grain(pts,38,silk,A,.074,33*j);
    }
  }
  function fan(){
    rotate(.18*sin(T*.73),-.39*(1-open)+.15*cos(T),.05*sin(T*.88));
    for(let j=0;j<13;j++){
      const i=j%2?(j+1)/2-7:6-j/2, q=i*.321*open, g=cos(q),f=sin(q);
      const u=sin(q*.49+T*1.22),z=.14*u+.27*(1-abs(i)/6);
      const pos=(x,y)=>project(x*g-y*f, x*f+y*g+.36,z+.09*x*5*u);
      const h=-1.5+.044*u,b=-.65,w=.26;
      const face=[pos(-w,h),pos(w,h),pos(w,b),pos(-w,b)];
      const col=i%2?accent:tint;
      line(face,col,A*.75,1.05,.047*A,true);
      const inner=[pos(-w+.022,h+.025),pos(w-.022,h+.025),pos(w-.022,b-.025),pos(-w+.022,b-.025)];
      line(inner,silk,A*.66,.56,0,true);
      for(const s of [-1,1]) {
        const p=pos(s*(w-.067),h+.071);
        gem(p[0],p[1],2.9,amber,A*.97,q);
        line([pos(s*w,b),pos(s*.08,-.1),pos(s*.49,.48)],col,A*.34,.72);
      }
      const mid=(h+b)/2;
      for(let k=0;k<3;k++){
        line(path(64,t=>{
          const r=.125+.062*cos(t*tau*6+k*.85),a=t*tau;
          return pos(cos(a)*r,mid+sin(a)*r);
        }),k?col:silk,A*.67,.83);
      }
      const [x,y]=pos(0,mid);
      gem(x,y,5,col,A,q);
      const thread=path(61,u=>pos(w*2*(u-.5),h));
      grain(thread,30,silk,A,.066,135*j);
    }
    for(let i=0;i<32;i++){
      const pts=path(90,u=>{
        const f=u*2-1, q=i/31, a=3*f+T*.56+q;
        return project(f*1.77, .49*f*f+.17*sin(5*f+T+q*4)+.12+.06*sin(a),sin(f*5-q+T)*.51);
      });
      line(pts,i%3?tint:accent,A*.313,.8);
      grain(pts,16,amber,A,.059,47*i);
    }
  }
  const terrain = [];
  // A fictional planet sampled uniformly in area. The meridians and coast
  // points share the globe's rotation and a common front/back horizon.
  if(c===1) {
    for(let j=0;j<9200;j++){
      const v=j*2/9200-1,q=2.39996323*j,x=sqrt(1-v*v)*cos(q),z=sqrt(1-v*v)*sin(q);
      const coast=sin(6*x+cos(z*4))+sin(5*z+1.9*sin(v*6))+.83*cos(9*v+x)
        +.33*sin(17*x+v*9)+.23*sin(22*v-z*6)+.16*sin(x*55+z*22)+.28*gauss();
      if(coast>-.08)terrain.push([x,v,z,coast]);
    }
  }
  function globe(){
    rotate(T*.31+.76*open,.31,-.2);
    const r=.87;
    const edge=r*R/sqrt(1-(r/4.5)**2);
    ctx.save();ctx.globalCompositeOperation='source-over';
    const g=ctx.createRadialGradient(X,Y,edge*.12,X,Y,edge);
    g.addColorStop(0,'#070f24');g.addColorStop(.79,'#1d1931');g.addColorStop(1,'#8b4359');
    ctx.fillStyle=g;ctx.globalAlpha=A*.86;ctx.beginPath();ctx.arc(X,Y,edge,0,tau);ctx.fill();ctx.restore();
    for(let j=0;j<22;j++){
      const u=j*tau/22;
      const meridian=path(62,t=>{
        const y=PI*(t-.5),h=r*cos(y);
        return project(h*cos(u),r*sin(y),h*sin(u));
      });
      line(meridian,tint,A*.25,.66);
    }
    for(let j=1;j<17;j++){
      const u=PI*(j/17-.5),h=r*cos(u);
      line(path(80,t=>project(h*cos(t*tau),r*sin(u),h*sin(t*tau))),accent,A*.28,.67);
    }
    for(let i=0;i<terrain.length;i++){
      const [u,v,w,d]=terrain[i],[x,y,z]=project(u*r,v*r,w*r);
      if(z<.17)continue;
      const a=A*(.57+.25*cos(u*16+v*28+T*2));
      dot(x,y,(d<.21?1.17:.64)*min(1.7,R/169),d<.21?silk:tint,a);
      if(i%61===0)lamp(x,y,R*.054,accent,a);
    }
    ellipse(X,Y,edge,edge,0,pearl,A*.91,1.46);
    for(let i=0;i<6;i++){
      const q=tau*i/6+.17*T;
      const path3=path(100,t=>{
        const a=t*2.15+q,s=sin(t*PI),h=r+.36*s;
        return project(h*cos(a),(.6*sin(4*q)+.51*t-.24)*h,h*sin(a));
      });
      line(path3,amber,A*.62,.97);grain(path3,38,tint,A,.03,113*i);
      const [x,y,z]=path3[floor((T*.5+i*.37)%1*100)];
      gem(x,y,6.4,amber,A*clamp(z+.52));
    }
    for(let j=0;j<12;j++){
      ellipse(X,Y,R*(1.48+.01*j),R*(.25+.007*j),-.29,j%3?tint:amber,A*.34,.8,0,PI);
      ellipse(X,Y,R*(1.48+.01*j),R*(.25+.007*j),-.29,j%3?tint:amber,A*.34,.8,PI,PI+.9);
      ellipse(X,Y,R*(1.48+.01*j),R*(.25+.007*j),-.29,j%3?tint:amber,A*.34,.8,tau-.9,tau);
    }
    lamp(X+.39*edge,Y-.92*edge,.62*edge,amber,A);
    gem(X+.39*edge,Y-.92*edge,.093*edge,amber,A);
  }
  const shape = {globe,fan,compass,weave:lattice,wave,iris,lotus:lotusBloom}[chakraBook[c].form];
  function radial(cx,cy,r,c1,a){
    const k=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
    k.addColorStop(0,c1);k.addColorStop(1,c1+'00');
    ctx.globalAlpha=clamp(a);ctx.fillStyle=k;ctx.fillRect(cx-r,cy-r,r*2,r*2);
  }
  function trail(pathTo, t, life, col, energy=1, amount=6) {
    if(energy<.01)return;
    const [x,y]=pathTo(t);
    const p=path(33,u=>pathTo(max(0,t-life*(1-u))));
    line(p,col,.12*energy,5);line(p,col,.66*energy,.98);
    for(let j=0;j<amount;j++) {
      const s=(j/amount-.5)*1.45, k=s*life*56, q=3*s+.68*T;
      const pts=p.map(([x,y],i)=>[x+sin(i*.24+q)*k*sin(i*PI/33),y+cos(i*.257-q)*k*sin(i*PI/33)]);
      line(pts,col,energy*.34,.63);
    }
    grain(p,amount*15,col,energy,life*.234,38);
    lamp(x,y,R*.29,col,energy);gem(x,y,R*.042,amber,energy,T*.62);
  }
  function beacon(x,y,r,power) {
    if(power<.01)return;
    lamp(x,y,r*1.81,amber,power*.66);
    lamp(x,y,r*.79,pearl,power*.94);
    gem(x,y,r*.26,silk,power,T*.33);
    ctx.save();ctx.translate(x,y);ctx.scale(1,.024);
    lamp(0,0,r*3.5,silk,power*.87);ctx.restore();
  }
  function gather(source, sx, sy, pull) {
    const weight=ease(0,.076,phase)*(1-ease(.29,.414,phase));
    if(weight<.005)return;
    const heart=source.heart;
    const zoom=1+.78*pull;
    for(let i=0;i<source.stars.length;i++) {
      const s=source.stars[i],q=rolls[i][0]*.065;
      const power=weight*(.4+.6*ease(q,q+.04,phase))*(1-.86*ease(.222,.33,phase));
      const radius=min(1.45,R/120);
      const startX=sx+(s.x-heart.x)*zoom,startY=sy+(s.y-heart.y)*zoom;
      const wave=(s.y-heart.y)*.3+rolls[i][2]*96-48;
      const k=ease(.12+q,.343+q*.5,phase);
      const track=t=>[lerp(startX,sx,t)+sin(PI*t)*wave, lerp(startY,sy,t)-sin(PI*t)*(.25*(sx-startX)+wave)];
      const [x,y]=track(k);
      line(path(24,u=>track(k*u)),tint,.36*power,.73);
      if(k>0)line(path(13,u=>track(max(0,k-(1-u)*.276))),silk,.85*power,1.13);
      lamp(x,y,33*radius,tint,power*.83);
      gem(x,y,radius*(3+4.1*rolls[i][3]),tint,power);
    }
    for(let k=0;k<3;k++){
      const u=clamp((phase-k*.041)/.28),r=14+R*u*.97;
      ellipse(sx,sy,r,r,0,k===0?amber:tint,weight*(1-u)*.72,.9);
    }
    lamp(sx,sy,R*1.26,tint,weight*.79);
    beacon(sx,sy,R*(.25+.47*pull),weight);
  }
  function show(shapeAlpha){
    A=shapeAlpha;
    if(A<.004)return;
    dial(1.104,144,T*.056,A*.62,true);dial(1.254,84,-T*.046,A*.54);
    for(let j=0;j<38;j++) {
      const s=points[j], a=T*(.065+s.z*.075)+s.t, q=a+PI*.3;
      const r=R*(1.067+s.l*.31);
      ellipse(X,Y,r,r,.04,tint,.33*A,.68,a,q);
      dot(X+r*cos(q),Y+r*sin(q),s.m*1.36+.47,silk,.91*A);
    }
    shape();
    if(c!==1){
      lamp(X,Y,R*.62,tint,A*.72);
      beacon(X,Y,R*(.32+.074*cos(T*2)),A);
    }
    const halo=shapeAlpha*(1-settle);
    if(halo>.025) {
      const seek=ease(.189,.673,phase);
      const orbit=u=>{
        const a=2.81*PI*u-.71*PI, r=1.27*sin(PI*u);
        return [X+R*r*cos(a),Y+R*r*sin(a)*.916];
      };
      trail(orbit,seek,.185,silk,halo,13);
    }
  }
  function spread(stars, focus, flash) {
    const lit=ease(.62,.934,phase);
    if(lit<.003)return;
    // Connect to the measured buttons, even as they reflow after a resize.
    for(let j=0;j<stars.length;j++){
      const s=stars[j], hot=j===focus;
      const power=hot?1:.36;
      const q=ease(.637+j*.012,.877+j*.013,phase);
      const side=s.x>X?1:-1;
      const bend=(s.y-Y)*.49;
      const curve=u=>[lerp(X,s.x,u)+side*R*.091*sin(u*PI),
         lerp(Y,s.y,u)-sin(u*PI)*(bend+sin(.73*T+j)*.028*R)];
      const color=hot?amber:tint;
      const route=path(54,u=>curve(q*u));
      line(route,color,lit*power*.76,hot?1.29:.86);
      if(hot) {
        for(let k=0;k<7;k++) line(route.map(([x,y],i)=>[x,y+(k-3)*sin(PI*i/54)*4]),tint,lit*.34,.52);
        const u=flash<1?1-flash:.24+.76*((T*.34)%1);
        trail(curve,u,.129,amber,flash<1?lit:.69*lit*sin(u*PI),3);
      }
      const [x,y]=curve(q);
      lamp(x,y,(hot?54:32)*(1+.07*cos(j+T*2)),color,(.38+.5*power)*lit);
      gem(x,y,(hot?8:5)*(1+.19*sin(j+T*2)),color,lit);
    }
  }
  function paint(frame) {
    const {w,h,heart,stars,center,spread:buttons,index,flash=1}=frame;
    W=w;H=h;phase=clamp(frame.p);idle=frame.elapsed;
    settle=ease(.579,.88,phase);
    open=ease(.15,.492,phase);
    surge=ease(.12,.30,phase)*(1-ease(.31,.46,phase));
    T=phase*4.86+idle;
    const cinematic=phase<1;
    const showSky=ease(.058,.332,phase);
    const pull=ease(.09,.391,phase);
    const scX=lerp(heart.x,W*.5,pull),scY=lerp(heart.y,H*.42,pull);
    X=lerp(scX,center.x,settle);Y=lerp(scY,center.y,settle);
    reach=lerp(max(W,H*1.42),frame.span,settle);
    const radius=min(W*(c===5||c===2?.258:.33),H*.268);
    R=lerp(radius*(.45+.55*open)*(1+.063*sin((phase-.21)*4.93)),center.r,settle);
    dpr=min(frame.dpr||1,2,sqrt(2200000/max(1,W*H)));
    const width=max(1,Math.round(W*dpr)),height=max(1,Math.round(H*dpr));
    if(canvas.width!==width||canvas.height!==height) {canvas.width=width;canvas.height=height}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    if(!nebulaTexture){
      if(!chapterClouds.has(c))chapterClouds.set(c,clouds());
      nebulaTexture=chapterClouds.get(c);
    }
    if(phase===0 || W<1||H<1)return;
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=showSky;ctx.fillStyle='#050a18';ctx.fillRect(0,0,W,H);
    sky(X,Y,phase,T,showSky,.95*ease(.113,.39,phase)+.05*ease(.4,.92,phase));
    ctx.globalCompositeOperation='lighter';
    if(cinematic)gather(frame,scX,scY,pull);
    radial(X,Y,R*1.67,shade,showSky*(.12+.11*open-.074*settle));
    // Leave a breathing silhouette of the sculpture around the resting deck.
    show(ease(.254,.422,phase)*(1-(.725-.166*(frame.energy||0))*settle));
    if(frame.energy>0&&settle>0)lamp(X,Y,R*1.66,tint,frame.energy*.36*settle);
    const burst=(.44*surge+sin(PI*ease(.59,.747,phase))*.73);
    if(burst>.01)beacon(X,Y,min(H,W)*.318,burst);
    spread(buttons,index,flash);
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  return {paint};
}
