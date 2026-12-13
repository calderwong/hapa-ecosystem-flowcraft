// Hapa Protocol and Cards · one continuous reading, with two front doors.
// All text and source references also travel without this renderer.
const primerReader=(()=>{
  const book=JSON.parse(document.getElementById('hapa-primer').textContent);
  const chapters=book.chapters;
  const current=route=>chapters.find(c=>c.route===route);
  const owns=route=>route===book.westPier.excerptRoute||route===book.index||route===book.sourceIndex||!!current(route);
  const title=route=>route===book.westPier.excerptRoute?'The West Pier lyric':current(route)?.name||(route===book.sourceIndex?'Sources and agent edition':book.title);
  const accent={sharpening:'#f2c879',memory:'#cba4ff',passes:'#86d8ef',campfires:'#ffac6e',
    history:'#92c6ff',cards:'#d7bbff',nodes:'#71e9c0'};
  function edition(id){
    const result=JSON.parse(JSON.stringify(book));
    if(id===undefined)return result;
    const c=result.chapters.find(c=>c.id===id);
    if(!c)throw new RangeError('Unknown chapter ID');
    result.chapters=[c];delete result.ending;
    const only=(table,ids)=>Object.fromEntries(ids.map(k=>[k,table[k]]));
    result.sources=only(result.sources,c.sources);
    result.protocolCards=only(result.protocolCards,c.cards);
    result.footage=only(result.footage,[...(c.figure.movies||[]),...(c.showcases||[]).map(s=>s[0])]);
    if(!['memory','history','cards'].includes(id))delete result.westPier;
    return result
  }
  // A copy of the reading only. No keys, no action dispatcher, no dependency on a server.
  Object.defineProperty(window,'hapaPrimer',{value:Object.freeze({read:edition})});
  const ring=(r,opacity=.5,extra='')=>`<circle fill="none" cx="0" cy="0" r="${r}" opacity="${opacity}" ${extra}/>`;
  const diamond=(x,y,r)=>`<path transform="translate(${x} ${y}) scale(${r})" d="M0 -1 Q.06 -.06 1 0 Q.06 .06 0 1 Q-.06 .06 -1 0 Q-.06 -.06 0 -1Z" fill="currentColor" stroke="none"/>`;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const icon=(kind)=>{
    const line={
      protocol:'M12 2L20 7V17L12 22L4 17V7ZM4 7L12 11L20 7M12 11V22M8 5L16 9',
      cards:'M8 4L3 5L5 19L7 18M9 5L19 3L22 18L12 20ZM15 8L18 11L16 15L13 12Z',
      star:'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
      up:'M5 12L12 5L19 12M12 5V20',
      sound:'M3 10V14M7 7V17M11 3V21M15 6V18M19 10V14M22 11V13',
      book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20'
    }[kind];
    return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${line}"/></svg>`
  };
  const doors=()=>`<div class="pr-doors"><a href="#protocol">${icon('protocol')} Hapa Protocol <span>↗</span></a><a href="#cards">${icon('cards')} Hapa Cards <span>↗</span></a></div>`;
  const cardLink=`<a class="jump" href="#cards">How Hapa Cards work <span>↗</span></a>`;
  function heavens(seed,width,height,n){
    let seq=seed;
    const rand=()=>((seq=seq*16807%2147483647)/2147483647);
    return repeat(n,i=>{
      const x=(rand()*width).toFixed(2),y=(rand()*height).toFixed(2),r=(.27+rand()*.92).toFixed(2);
      return `<circle cx="${x}" cy="${y}" r="${r}" opacity="${(.16+rand()*.73).toFixed(2)}"/>`+
        (i%21===0?diamond(x,y,Number(r)*3.7):'')
    })
  }
  function orbits(){
    return `<svg class="pr-orbits" aria-hidden="true" viewBox="-320 -245 640 490" fill="none">
    <g transform="translate(-320 -245)" fill="#fff6ce" color="#ffda99">${heavens(138,640,490,198)}</g>
    <g stroke="currentColor" stroke-width=".7">${ring(163,.29)}${ring(202,.32)}${ring(212,.15)}
    ${ring(236,.44,'stroke-dasharray="1 7"')}
    ${repeat(96,i=>`<path opacity="${i%4?.28:.8}" transform="rotate(${3.75*i})" d="M0 -211v${i%4?4:10}"/>`)}
    <g opacity=".34">${repeat(4,i=>`<ellipse rx="297" ry="117" transform="rotate(${i*40-60})"/>`)}</g>
    <g stroke="#83dcf7" opacity=".33">${repeat(4,i=>`<ellipse rx="308" ry="106" transform="rotate(${-14+i*2.2})"/>`)}</g></g>
    <g class="pr-glimmer">${[[-273,-44,10],[-252,104,7],[0,-211,11],[272,50,8],[211,-129,9],[-149,182,5],[165,195,8],[10,212,6]].map(p=>diamond(...p)).join('')}</g>
    </svg>`
  }
  function engraving(){
    return `<svg class="pr-filigree" aria-hidden="true" fill="none" viewBox="0 0 244 342" preserveAspectRatio="none" stroke="currentColor" stroke-width="1">
      <path d="M20 7 H104 L109 10 H135 L140 7 H224 Q224 20 237 20 V322 Q224 322 224 335 H20 Q20 322 7 322 V20 Q20 20 20 7Z"/>
      ${repeat(4,i=>`<g transform="translate(${i%2?244:0} ${i>1?342:0}) scale(${i%2?-1:1} ${i>1?-1:1})"><path d="M4 38V13Q13 13 13 4H38M10 44Q12 24 24 24Q24 12 44 10M10 27Q24 12 27 10" opacity=".8"/>${diamond(20,20,5)}</g>`)}
      <path d="M95 319H111L122 325L133 319H149" opacity=".8"/>${diamond(122,318,5)}
    </svg>`
  }
  const protocolArt=(verb,caption,cls)=>`<div class="pr-tarot hapa-card ${cls}" data-card-type="protocol" data-granularity="mini" data-state="idle" data-priority="2">
    ${engraving()}<span class="pr-tarot-type">${verb}</span>
    <span class="hc-art pr-art-${verb.toLowerCase()}"></span><span class="pr-tarot-name">${caption}</span>
    </div>`;
  const library=()=>`<div class="pr-plate pr-fan" role="img" aria-label="Illustrations from the Hapa Protocol Card Library. Sharpen, Record and Align.">
    ${orbits()}<div class="pr-deck">
    ${protocolArt('RECORD','Roll the Tapes','pr-left') }
    ${protocolArt('ALIGN','Protocol Spine','pr-right')}
    ${protocolArt('SHARPEN','Continuous<br>Sharpening','pr-front')}</div>
  </div>`;

  // Original atlas illustration for the fictional West Pier study.
  function pier(){
    const lamp=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">
      <path d="M-7 -12Q-8 -34 0 -34T7 -12M-12 -12L-8 12H8L12 -12" stroke="#f4c989" stroke-width="1.5" fill="none"/>
      <circle r="68" fill="url(#pr-glow)" class="pr-light"/>
      <path d="M-8 -9Q-10 10 0 11Q10 10 8 -9Z" fill="#ffdd86"/>
      <path d="M-13 -11L-5 -19H5L13 -11ZM-9 12H9L12 16H-12Z" fill="#392746" stroke="#ffde9e" stroke-width=".7"/>
      <path d="M0 -8Q-10 7 0 9Q7 5 0 -8" fill="#fffee1"/>${diamond(0,1,5)}
    </g>`;
    return `<svg viewBox="0 0 340 358" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
      <linearGradient id="pr-twilight" x2="0" y2="1">
        <stop stop-color="#0a1229"/><stop offset=".35" stop-color="#384189"/><stop offset=".56" stop-color="#d584a0"/><stop offset=".60" stop-color="#ffbe8d"/><stop offset=".61" stop-color="#524d83"/><stop offset=".78" stop-color="#182c51"/><stop offset="1" stop-color="#071227"/>
      </linearGradient>
      <radialGradient id="pr-glow"><stop stop-color="#fffde4"/><stop offset=".15" stop-color="#ffda83" stop-opacity=".88"/><stop offset=".5" stop-color="#ed8d39" stop-opacity=".2"/><stop offset="1" stop-color="#e8783b" stop-opacity="0"/></radialGradient>
      <linearGradient id="pr-gold" x2="1" y2="0"><stop stop-color="#b38559"/><stop offset=".35" stop-color="#fff1ab"/><stop offset="1" stop-color="#dda170"/></linearGradient></defs>
      <rect width="340" height="358" fill="url(#pr-twilight)"/>
      <g color="#ffdda0" fill="#ffe7cd">${heavens(92,340,172,119)}</g>
      <g transform="translate(166 92)" stroke="#ffe5a8" stroke-width=".6">
      ${ring(58,.42)}${ring(65,.32)}${ring(79,.3,'stroke-dasharray="2 6"')}
      ${repeat(32,i=>`<path d="M0 -64V${i%4?-58:-49}" transform="rotate(${11.25*i})" opacity=".48"/>`)}
      <path d="M9 -34 A36 36 0 1 0 32 16 A33 33 0 0 1 9 -34" fill="#ffdfaa"/>
      ${diamond(14,-7,13)}</g>
      <path d="M0 131L34 154L52 152L119 188L164 177L184 189L236 162L241 165L288 136L340 145V217H0Z" fill="#342950" opacity=".7"/>
      <path d="M0 137L78 181L99 184L163 212L218 193L282 177L340 152V216H0Z" fill="#161d40"/>
      <g fill="#0e1835">${repeat(60,i=>{
        const x=i*5.9,y=218-Math.abs(x-171)*.24,h=8+(i*37%29);
        return `<path d="M${x} ${y-h}l-8 ${h}h16Z"/>`
      })}</g>
      <path fill="#0e1835" d="M0 169L172 214L340 171V216H0Z"/>
      <g stroke-linecap="round">${repeat(83,i=>`<path d="M${i*73%334} ${219+i*43%138}h${4+i*17%56}" stroke="#acb5ec" opacity="${.09+i%5*.038}"/>`)}
      ${repeat(44,i=>`<path d="M${143+(i*19)%35} ${218+i*2.6}h${3+i*13%30}" stroke="#ffe4a6" opacity="${.75-i*.014}" stroke-width="1.7"/>`)}
      </g><path d="M0 264L90 244L106 254L0 298Z" fill="#070d21" stroke="#ce9f81"/>
      <path d="M41 277V357M96 248V283" stroke="#0d1329" stroke-width="9"/>
      <path d="M29 275V102L76 108M307 291V125L262 132" stroke="#0e1326" stroke-width="8" fill="none"/>
      <path d="M33 265V103L76 109M303 291V126L262 132" stroke="url(#pr-gold)" stroke-width="1.7" fill="none"/>
      <path d="M66 108V131M273 131V156" stroke="#ffdc91" fill="none"/>
      <path d="M29 105Q167 205 307 126" stroke="#bea48a" fill="none" opacity=".68"/>
      <path d="M208 245Q241 251 270 242L257 257H226Z" fill="#080f20" stroke="#e1b788"/>
      <g stroke="#e8ac79" class="pr-tides">${repeat(21,i=>`<path d="M${48+i*9%29} ${275+i*3.8}h${7+i*7%20} M${253+i*4%28} ${267+i*4}h${8+i*11%25}" opacity="${.8-.032*i}"/>`)}</g>
      <g color="#fffcbe">${lamp(66,165,1.1)}${lamp(273,183,.82)}</g>
    </svg>`
  }
  const songCard=()=>`<div class="pr-plate pr-waters">
    ${orbits()}<button type="button" class="pr-tarot pr-song hapa-card" data-card-type="media" data-granularity="standard" data-state="idle" data-priority="2" aria-label="Two Lights · Play the eight-second West Pier instrumental chorus" aria-pressed="false">
    ${engraving()}<span class="pr-tarot-type">VI &nbsp; ✧ &nbsp; Song Card</span><span class="hc-art">${pier()}</span>
    <span class="pr-tarot-name">${esc(chapters[5].figure.title)}</span><span class="pr-song-text">“${esc(book.westPier.chorus[0])}”</span>
    <span class="pr-listen">▶ &nbsp; Play instrumental · 8 s</span>
    </button><span class="pr-score-status" role="status"></span></div>`;

  function fire(){
    return `<svg class="pr-fire" aria-hidden="true" viewBox="0 0 360 126" fill="none">
      <g transform="translate(180 82)" stroke="#fcc58f" stroke-width=".8">
        ${ring(37,.39)}${ring(47,.17)}${ring(59,.34,'stroke-dasharray="1 5"')}
        ${repeat(3,i=>`<ellipse rx="${53+i*13}" ry="${6+3*i}" cy="19" opacity="${.6-.17*i}"/>`)}
        <path d="M-160 18H-82M82 18H160M-137 18L-111 1L-92 18M92 18L111 1L137 18" opacity=".56"/>
        <path class="pr-flame" d="M-4 9Q-34 1 -18 -33Q-16 -22 -12 -21C-15 -35 9 -42 -2 -61Q21 -44 11 -22Q19 -24 21 -36Q34 4 -4 9Z" fill="#ef763b55"/>
        <path d="M0 9Q-17 0 -6 -18Q-5 -11 -2 -10Q5 -17 3 -27Q21 2 0 9Z" fill="#ffd17a"/>
        <path d="M-22 24L23 10M-23 10L22 24" stroke-width="3"/>
      </g>
      <g color="#ffcb80" fill="#f6ce92">${heavens(41,360,91,39)}</g></svg>`
  }
  const paragraph=s=>`<p>${esc(s)}</p>`;
  const mark=s=>`<div class="pr-label">${esc(s)}</div>`;
  function links(c){
    return `<div class="pr-links">${c.links.map(([name,href])=>`<a href="${esc(href)}">${esc(name)} <span aria-hidden="true">↗</span></a>`).join('')}</div>`
  }
  function pointList(points,variant=''){
    return `<dl class="pr-list ${variant}">${points.map(([key,text,code])=>`<div><dt>${esc(key)}</dt><dd>${esc(text)}${code?`<code>${esc(code)}</code>`:''}</dd></div>`).join('')}</dl>`
  }
  function opening(c){
    return `<div class="pr-kicker"><span>${major[chapters.indexOf(c)+1]}</span> ${esc(c.name)}</div>
      <h2 tabindex="-1">${esc(c.title)}</h2>${body(c)}`
  }
  const body=c=>`<p class="pr-lead">${esc(c.lead)}</p>${c.paragraphs.map(paragraph).join('')}`;
  function reading(c){
    return `<details class="pr-note"><summary>${icon('book')} For agents &amp; sources <span aria-hidden="true">+</span></summary>
      <div>${paragraph(c.agent)}
        ${c.cards.length?`<div class="pr-refs">${c.cards.map(k=>`<a href="#protocol/sources" data-ref="card-${k}">${esc(k)} · ${esc(book.protocolCards[k].title)} ↗</a>`).join('')}</div>`:''}
        <ul>${c.sources.map(k=>`<li><a href="#protocol/sources" data-ref="${k}">${esc(book.sources[k].title)} ↗</a></li>`).join('')}</ul>
        <button type="button" class="pr-extract" data-chapter="${c.id}">Save this chapter as JSON <span aria-hidden="true">↓</span></button>
      </div></details>`
  }
  function film(k,live=false){
    const ref=book.footage[k],clip=deckData[k];
    if(!clip||ref.star!==clip.appId||ref.sha256!==clip.digest){
      return `<a href="#star/${esc(ref.star)}">Current app details ↗</a>`
    }
    const blocks=live?picture(k,clip.description):`<img loading="lazy" alt="" src="${posterURL(k)}">`;
    return `<button class="pr-film ${live?'pr-live':''}" type="button" aria-label="Watch ${esc(ref.title)}" data-show="${esc(k)}" data-for="${esc(ref.star)}">
       ${blocks}<span class="pr-play" aria-hidden="true">▶ &nbsp; ${live?'Enlarge':'Watch'}</span></button>`
  }
  function examples(c){
    return `<div class="pr-examples">
      <div class="pr-subline">${mark('In the apps')}<span>Separate recordings</span></div>
      <div class="pr-showcase">${c.showcases.map(([k,tool,action,result])=>`<figure>${film(k)}
        <figcaption><a href="#star/${esc(book.footage[k].star)}">${esc(tool)} <span aria-hidden="true">↗</span></a>
        <h4>${esc(action)}</h4>${paragraph(result)}</figcaption></figure>`).join('')}</div></div>`
  }
  function station(c,detail){
    return `<section id="pr-${c.id}" data-pr-section="${c.route}" class="pr-section pr-${c.id}" style="--pr-accent:${accent[c.id]}">
      <div class="pr-width">${detail}</div></section>`
  }
  function chapter(c){
    const f=c.figure;

    if(c.id==='passes')return station(c,`<div class="pr-tall">${opening(c)}</div>
      <div class="pr-subline">${mark(f.kicker)}<span>${esc(f.title)}</span></div>
      <div class="pr-sequence">${f.points.map(([heading,text,result],i)=>`<div>
        <div class="pr-emblem">${passArt(i)}<b>${c.cards[i]}</b></div><h3>${esc(heading)}</h3>${paragraph(text)}<p class="pr-effect">${esc(result)}</p></div>`).join('')}</div>
      <p class="pr-final">${esc(f.caption)}</p>${readingFooter(c)}`);
    if(c.id==='cards')return cards(c);
    if(c.id==='nodes')return nodes(c);
    const top=()=>mark(f.kicker)+`<h3>${esc(f.title)}</h3>`+(f.text?paragraph(f.text):'');
    let scene='';
    if(c.id==='sharpening')scene=film(f.movies[0],true)+top()+pointList(f.points);
    if(c.id==='memory')scene=mark(f.kicker)+`<div class="pr-lyric">${wave()}<blockquote>“${esc(f.title)}”</blockquote></div>`+
      paragraph(f.text)+pointList(f.points);
    if(c.id==='campfires')scene=fire()+top()+pointList(f.points);
    if(c.id==='history')scene=top()+pointList(f.points,'pr-lineage');
    return station(c,`<div class="pr-spread">
      <div class="pr-copy">${opening(c)}${readingFooter(c)}</div>
      <figure class="pr-illustration">${scene}<figcaption>${esc(f.caption)}</figcaption>
        ${c.id==='memory'?measure():c.id==='history'?dialogue(true):''}</figure>
      </div>`)
  }
  function dialogue(history=false){
    const w=book.westPier;
    const rows=w.lines.filter(line=>/^T1[678] /.test(line)===history).map(line=>{
      const [who,words]=line.split(' | ');
      return `<div><dt>${esc(who)}</dt><dd>${esc(words)}</dd></div>`
    }).join('');
    return `<details class="pr-dialogue" id="${history?'pr-dispute':'pr-words'}">
      <summary>${history?'Read the three original turns':'Behind the lyric · West Pier'}<span aria-hidden="true">+</span></summary>
      <div>${mark('Excerpt from the fictional conversation')}<dl>${rows}</dl>
        ${history?'':`<div class="pr-excerpt"><div>${mark('From the lyrics')}
          <blockquote>“${w.chorus.map(esc).join('<br>')}”</blockquote>
          ${paragraph('A later verse changes the tiller to a wheel.') }
          <blockquote>“${esc(w.bridge)}”</blockquote></div>
          <div>${mark('The original short note for an AI')}<samp>${esc(w.cue)}</samp></div></div>`}
      </div></details>`
  }
  function measure(){
    const s=book.westPier.measure,t=s.tokens;
    return `<div class="pr-measure"><div>${[['Dialogue',t.full],['Lyrics',t.song],['AI note',t.cue]].map(([k,n])=>
      `<span><strong>${n}</strong> ${k}</span>`).join('')}</div>
      Counts in tokens, the pieces of text an AI reads, on ${esc(s.model)}. Other models count differently.</div>`
  }
  function wave(){
    // A decorative score, not an audio meter.
    return `<svg aria-hidden="true" class="pr-wave" viewBox="0 0 376 62" stroke="currentColor" fill="none">
      ${repeat(9,i=>`<path opacity=".34" d="M1 31Q40 ${31-i*3} 94 31T188 31T282 31T375 31"/>`)}
      ${repeat(61,i=>{
        const n=i+1,k=(.5+Math.abs(Math.sin(n*1.63)*Math.sin(n*.31))*27)*Math.sin(n/62*Math.PI);
        return `<path d="M${n*6+2} ${31-k}v${2*k}" stroke-linecap="round" stroke-width="2" opacity=".78"/>`
      })}</svg>`
  }
  function passArt(i){
    const pattern=[`<path d="M-21 15L23 -16L12 6L5 -1L-21 15M23 -16L1 -12L5 -1" stroke-width="1.5"/><path d="M-26 3L1 -12M-9 20L12 6" opacity=".52"/>`,
      `<path d="M-24 0H22M-18 0C-1 0 -7 -19 18 -19M-18 0C-1 0 -7 19 18 19" stroke-width="1.4"/>${diamond(18,-19,5)}${diamond(22,0,5)}${diamond(18,19,5)}`,
      `${repeat(6,j=>`<ellipse rx="7" ry="24" transform="rotate(${j*30})"/>`)}${diamond(0,0,14)}`][i];
    return `<svg viewBox="-47 -47 94 94" stroke="currentColor" fill="none" aria-hidden="true">
       ${ring(36,.42)}${ring(41,.6,'stroke-dasharray="1 5"')}${pattern}${diamond(0,-36,4)}${diamond(0,36,4)}</svg>`
  }
  function cards(c){
    const f=c.figure,[visual,song,storage]=c.features;
    return station(c,`<div class="pr-spread pr-card-head">
      <div class="pr-copy">
        <div class="pr-card-preface"><div class="pr-kicker"><span>VI</span> A portable interface</div>
        <h2 tabindex="-1" class="pr-display">Hapa <i>Cards</i></h2>
        <p class="pr-card-question">${esc(c.title)}</p>
        <p class="pr-lead">${esc(c.lead)}</p></div>
        <div class="pr-card-context">${c.paragraphs.map(paragraph).join('')}
          <a class="pr-next" href="#star/role-cards">Hapa Cards on the star map <span>↗</span></a></div>
      </div>${songCard()}
      </div>
      <div class="pr-subline">${mark(f.kicker)}<span>${esc(f.caption)}</span></div>
      <div class="pr-travel">${f.points.map(([k,text],i)=>`<div>${icon(['book','star','sound'][i])}
        <h3>${esc(k)}</h3>${paragraph(text)}</div>`).join('')}</div>
      ${dialogue()}
      <div class="pr-features"><div>
        <h3>${esc(visual.title)}</h3>${paragraph(visual.text)}
        <div class="pr-types">${visual.points.map(([kind,meaning])=>`<span data-card-type="${esc(kind.toLowerCase())}"><b>${esc(kind)}</b>${esc(meaning)}</span>`).join('')}</div>
        <h3>${esc(song.title)}</h3>${paragraph(song.text)}
        <a href="#sound/0" class="pr-next">${icon('sound')} Full West Pier study <span>↗</span></a>
        </div><div><h3>${esc(storage.title)}</h3>${paragraph(storage.text)}${pointList(storage.points,'pr-lineage')}
        <div class="pr-chain">${icon('cards')} Origin <span>→</span> Overwind <span>→</span> Other apps</div></div>
      </div>
      ${examples(c)}${readingFooter(c)}`)
  }
  function readingFooter(c){return links(c)+reading(c)}
  function network(data){
    const star=i=>{
      const [id,name,task]=data.actors[i],node=getStar(id);
      return `<a href="#star/${esc(id)}" style="--pr-node:${tone(node.center)}">${lotus(node.center,tone(node.center))}
        <b>${esc(name)}</b><span>${esc(task)}</span></a>`
    };
    return `<div class="pr-service">
      <div>${mark(data.label)}<h3>${esc(data.title)}</h3>${paragraph(data.summary)}<small>${esc(data.caption)}</small></div>
      <div class="pr-sharing" role="group" aria-label="Writers’ Room and Hapa Versus could both reach Second Brain through Harness">
        <div>${star(0)}${star(1)}</div>
        <svg viewBox="0 0 320 42" aria-hidden="true" preserveAspectRatio="none"><path d="M80 1C80 27 160 12 160 38M240 1C240 27 160 12 160 38M156 33L160 39L164 33"/></svg>
        ${star(2)}
        <svg viewBox="0 0 320 30" aria-hidden="true"><path d="M160 0V26M156 21L160 27L164 21"/></svg>
        ${star(3)}
      </div>
    </div>`
  }
  function nodes(c){
    const f=c.figure;
    return station(c,`<div class="pr-spread">
      <div class="pr-copy">${opening(c)}</div>
      <figure class="pr-illustration">
        <div class="pr-spine"><span class="pr-art-align" role="img" aria-label="One light connects three interfaces in the Protocol Spine illustration"></span>
        <div>${mark(f.kicker)}<h3>${esc(f.title)}</h3></div></div>
        ${paragraph(f.text)}${pointList(f.points)}<figcaption>${esc(f.caption)}</figcaption>
      </figure>
      </div><div class="pr-features">${c.features.map(f=>`<div><h3>${esc(f.title)}</h3>${paragraph(f.text)}</div>`).join('')}</div>
      ${network(c.network)}${examples(c)}${readingFooter(c)}`)
  }

  const sourceItem=(id,label,detail,owner,path,hash,extra='')=>`<details id="pr-ref-${esc(id)}" class="pr-biblio">
    <summary>${esc(label)} <span>${esc(owner)}</span></summary>
    ${paragraph(detail)}<code>${esc(path)}</code><small>SHA-256 · ${esc(hash)}</small>${extra}</details>`;
  function sources(){
    return `<section id="pr-sources" data-pr-section="#protocol/sources" class="pr-section pr-source-section">
     <div class="pr-width">
     <div class="pr-kicker">Reading notes</div>
     <h2 tabindex="-1">Sources and agent edition</h2>
     <div class="pr-spread">
      <div>${paragraph(book.origin)}
       <p>The Hapa Protocol Card Library supplies the three opening illustrations and the action words. These chapters explain seven ideas. A single Card can inform several of them.</p>
      </div>
      <div class="pr-save"><p>The JSON includes the full text, worked examples, source paths, Card identifiers and article names. It opens offline.</p>
       <button type="button" class="pr-download">Save the reading as JSON <span aria-hidden="true">↓</span></button>
       <small>Hapa Protocol and Cards · ${esc(book.edition)}</small></div>
     </div>
     <div class="pr-source-grid"><div>
       <h3>Protocol Cards</h3>${Object.entries(book.protocolCards).map(([v,f])=>sourceItem('card-'+v,v+' · '+f.title,
         'Second Brain article · '+f.secondBrainSlug,'Wiki',f.path,f.sha256,`<code>Card · ${esc(f.id)}</code>`)).join('')}
       <h3>West Pier</h3><p>${esc(book.westPier.context)}</p>
       <a href="#sound/0" class="pr-next">Listen to the study <span>↗</span></a>
       <details class="pr-biblio"><summary>Text lengths and sources</summary>
       ${measure()}<code>${esc(book.westPier.id)}</code><small>Source · ${esc(book.westPier.sha256)}</small>
       <small>Model revision · ${esc(book.westPier.measure.revision)}</small></details>
       <h3>Recordings in these pages</h3>
       ${Object.entries(book.footage).map(([k,f])=>`<a href="#star/${esc(f.star)}" class="pr-footage">${esc(f.title)} <span aria-hidden="true">↗</span></a>`).join('')}
       <h3>Read from the app</h3><p>The same text is in the <code>hapa-primer</code> JSON script inside this page. In a browser, <code>window.hapaPrimer.read()</code> returns a copy. With the repository, use the read-only command below.</p>
       <code class="pr-command">python3 -B tools/atlas.py primer</code>
       <p>For a smaller context, request just one chapter and its sources. For example, <code>window.hapaPrimer.read('nodes')</code> returns the same reading as</p>
       <code class="pr-command">python3 -B tools/atlas.py primer nodes</code>
       <p>Chapter IDs</p><code>${chapters.map(c=>esc(c.id)).join(' · ')}</code>
      </div><div><h3>Guides and implementations</h3>
      ${Object.entries(book.sources).map(([k,s])=>sourceItem(k,s.title,s.why,s.owner,s.path,s.sha256)).join('')}
      </div></div>
      <div class="pr-bottom"><a href="#protocol">↑ &nbsp; Hapa Protocol</a><a href="#cards">Hapa Cards ↗</a><a href="#sky">Star map ↗</a></div>
     </div></section>`
  }
  function contents(){
    const menu=chapters.map((c,i)=>`<a href="${c.route}"><span>${major[i+1]}</span>${esc(c.label)}</a>`).join('');
    return `<div class="pr-track" role="navigation" aria-label="Seven ideas">
      <div class="pr-width"><a class="pr-home" href="#sky">${icon('star')} Star map</a>
      <button class="pr-toggle" aria-expanded="false" aria-controls="pr-chapters"><span>Seven ideas</span><b aria-hidden="true">⌄</b></button>
      <div class="pr-menu" id="pr-chapters">${menu}</div>
      <a class="pr-source" href="#protocol/sources" aria-label="Sources and agent edition">${icon('book')} <span>Sources</span></a>
      <a class="pr-top" href="#protocol" aria-label="Top of Hapa Protocol">${icon('up')}</a>
      </div></div>`
  }
  function article(){
    return `<article class="pr-doc" aria-label="Hapa Protocol and Hapa Cards">
     <div class="pr-hero" id="pr-top"><div class="pr-width">
      <div class="pr-declaration">${mark('The Hapa philosophy   ✦   Seven ideas')}
        <h1 tabindex="-1" class="pr-display">Hapa <i>Protocol</i></h1>
        <p class="pr-question">${esc(book.subtitle)}</p>
        ${paragraph(book.introduction)}${paragraph(book.purpose)}
        <div class="pr-start"><a href="#protocol/sharpening" class="pr-next">Read the seven ideas <span>↓</span></a><a href="#cards">What is a Hapa Card? ↗</a></div>
      </div>${library()}
     </div></div>
     ${contents()}${chapters.map(chapter).join('')}
     <div class="pr-afterword">${lotus(8)}<h2>${esc(book.ending.title)}</h2>${paragraph(book.ending.text)}
       <p class="pr-close">${esc(book.ending.closer)}</p>
       <a href="#sky" class="pr-next">Explore the star map <span>↗</span></a> <a href="#loop/avatar/0" class="pr-next">Follow the learning loop <span>↗</span></a></div>
     ${sources()}</article>`
  }

  // Chapter links are reading positions, not steps that must be completed.
  let view,ref;
  // One explicit play of the same PCM as the atlas score. Share the music
  // context with Resonance. Never start a soundtrack on navigation or hover.
  function songExcerpt(root,opt){
    const button=root.querySelector('.pr-song'),status=root.querySelector('.pr-score-status');
    const label=button.querySelector('.pr-listen'),idle=label.innerHTML;
    let clip=null;
    function finish(){
      if(!clip)return;
      clip.onended=null;
      if(clip.context.state!=='closed'&&clip.buffer)clip.stop();
      clip.disconnect();clip=null;
      button.dataset.state='idle';button.setAttribute('aria-pressed','false');
      label.innerHTML=idle
    }
    function unavailable(){
      finish();leaveScore();status.textContent='Audio unavailable. The lyric is printed on the Card.'
    }
    button.onclick=()=>{
      if(clip){finish();return}
      status.textContent='';
      try{
        const {fromSeconds,seconds}=book.westPier.audio;
        const rate=24000,passage=pcm.subarray(rate*fromSeconds,rate*(fromSeconds+seconds));
        ctx=ctx||new AudioContext();
        const audio=ctx;
        if(audio.state==='suspended')audio.resume().catch(()=>{if(ctx===audio)unavailable()});
        const b=audio.createBuffer(1,passage.length,rate),samples=b.getChannelData(0);
        for(let i=0;i<samples.length;i++){
          const envelope=Math.min(1,i/(rate*.025),(samples.length-1-i)/(rate*.2));
          samples[i]=passage[i]*envelope*.68
        }
        clip=audio.createBufferSource();clip.buffer=b;clip.connect(audio.destination);
        const playing=clip;
        clip.onended=()=>{if(clip===playing)finish()};
        clip.start();
        button.dataset.state='active';button.setAttribute('aria-pressed','true');
        label.textContent='■  Stop instrumental'
      }catch{unavailable()}
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()},opt);
    window.addEventListener('pagehide',finish,opt);
    document.addEventListener('click',e=>{if(e.target.closest('[data-show],#edit'))finish()},opt);
    return finish
  }
  function become(root){
    const ac=new AbortController(), opt={signal:ac.signal};
    const stopExcerpt=songExcerpt(root,opt);
    const bar=root.querySelector('.pr-track'),button=bar.querySelector('.pr-toggle');
    const sections=[...root.querySelectorAll('[data-pr-section]')];
    const markers=[...bar.querySelectorAll('.pr-menu a,.pr-source')];
    const headings=[...document.querySelectorAll('header nav a')];
    const preferred=matchMedia('(prefers-reduced-motion:reduce)');
    const reduced=()=>root.classList.toggle('pr-still',calm||preferred.matches);
    reduced();
    preferred.addEventListener('change',reduced,opt);
    let last=null,frame;
    function highlight(){
      const position=bar.offsetHeight+Math.min(innerHeight*.21,158);
      const part=sections.filter(s=>s.getBoundingClientRect().top<=position).at(-1);
      const route=part?.dataset.prSection||book.index;
      if(route===last)return;
      last=route;
      const header=route===book.cardIndex?book.cardIndex:book.index;
      for(const a of [...markers,...headings]){
        const inHeader=headings.includes(a),on=a.hash===(inHeader?header:route);
        a.classList.toggle('on',on);
        if(on)a.setAttribute('aria-current',inHeader?'page':'location');
        else a.removeAttribute('aria-current')
      }
      const c=current(route);
      button.querySelector('span').textContent=c?major[chapters.indexOf(c)+1]+' · '+c.label:'Seven ideas';
    }
    const toggle=open=>{
      button.setAttribute('aria-expanded',String(open));
      bar.classList.toggle('pr-open',open)
    };
    function scroll(){
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;highlight()})
    }
    window.addEventListener('scroll',scroll,{...opt,passive:true});
    window.addEventListener('resize',scroll,opt);
    button.onclick=()=>{
      toggle(!bar.classList.contains('pr-open'));
      if(bar.classList.contains('pr-open')&&bar.getBoundingClientRect().top>0)bar.scrollIntoView({block:'start'})
    };
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&bar.classList.contains('pr-open')){toggle(false);button.focus({preventScroll:true})}
    },opt);
    document.addEventListener('focusin',e=>{if(!bar.contains(e.target))toggle(false)},opt);
    document.addEventListener('click',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button)return;
      if(!button.contains(e.target))toggle(false);
      const a=e.target.closest('a[href^="#"]');
      if(!a||!owns(a.hash))return;
      ref=a.dataset.ref;
      if(a.hash===location.hash){e.preventDefault();prior=null;originBox=null;go(a.hash,true)}
    },opt);
    root.querySelector('.pr-download').onclick=()=>download('Hapa-Protocol-and-Cards.json',window.hapaPrimer.read());
    root.querySelectorAll('.pr-extract').forEach(btn=>btn.onclick=()=>{
      const id=btn.dataset.chapter;
      download('Hapa-'+id+'.json',edition(id))
    });
    function go(route,focus){
      stopExcerpt();
      const key=route===book.westPier.excerptRoute?root.querySelector('#pr-words'):ref&&route===book.sourceIndex?document.getElementById('pr-ref-'+ref):null;
      ref=null;
      if(key)key.open=true;
      const block=sections.find(s=>s.dataset.prSection===route);
      const target=key||block;
      const top=target?scrollY+target.getBoundingClientRect().top-bar.offsetHeight-(key?17:0):0;
      window.scrollTo({left:0,top:Math.max(0,Math.round(top)),behavior:'instant'});
      const heading=key?.querySelector('summary')||block?.querySelector('h2')||root.querySelector('h1');
      if(focus)heading.focus({preventScroll:true});
      document.title=title(route)+' · Hapa';
      $('#notice').textContent=document.title;
      highlight()
    }
    return {go,clear(){stopExcerpt();ac.abort();cancelAnimationFrame(frame);ref=null}};
  }
  function draw(route){
    if(!owns(route)){
      if(view){view.clear();view=null;window.scrollTo(0,0)}
      return false
    }
    active=13;
    if(!view){
      app.innerHTML=article();
      view=become(app.querySelector('.pr-doc'));
      filmWake()
    }
    view.go(route,true);return true
  }
  return {draw,owns,title,doors,cardLink}
})();
