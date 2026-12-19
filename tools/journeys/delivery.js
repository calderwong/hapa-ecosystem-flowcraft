// A plain data envelope keeps optional records available under file: and HTTPS.
// The stylesheet only defines numbered strings on a temporary, hidden element.
const atlasDelivery=(()=>{
  const active=new Map();
  const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const failure=()=>Error('Check that the Blocks folder from this edition is next to index.html');
  async function read({block,size,integrity}){
    if(!/^[a-f0-9]{64}$/.test(block)||!Number.isInteger(size)||size<1||size>8388608||
       !/^sha256-[A-Za-z0-9+/]{43}=$/.test(integrity))throw failure();
    const link=document.createElement('link'),host=document.createElement('div');
    host.id='hp-'+block;host.hidden=true;
    link.rel='stylesheet';link.href='Blocks/'+block+'.css';
    if(location.protocol!=='file:')link.integrity=integrity;
    let timer;
    try{
      await new Promise((resolve,reject)=>{
        link.onload=resolve;link.onerror=()=>reject(failure());
        timer=setTimeout(link.onerror,30000);
        document.body.append(host);document.head.append(link)
      });
      const css=getComputedStyle(host),length=4*Math.ceil(size/3),parts=[];
      for(let i=0;i<Math.ceil(length/65536);i++){
        const part=css.getPropertyValue('--b'+i).trim();
        if(!/^"[a-zA-Z0-9+/=]+"$/.test(part))throw failure();
        parts.push(part.slice(1,-1))
      }
      const data=decode(parts.join(''));
      if(data.length!==size||!crypto.subtle)throw failure();
      const hash=await crypto.subtle.digest('SHA-256',data);
      if([...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')!==block)throw failure();
      return data
    }finally{clearTimeout(timer);link.remove();host.remove()}
  }
  async function bytes(ref){
    if(typeof ref==='string')return decode(ref);
    if(!active.has(ref.block)){
      active.set(ref.block,read(ref).finally(()=>active.delete(ref.block)))
    }
    // decodeAudioData takes ownership of its buffer.
    return (await active.get(ref.block)).slice()
  }
  const profiles=new Map();
  async function profile(ref){
    if(!ref.block)return ref;
    if(!profiles.has(ref.block))profiles.set(ref.block,(async()=>{
      const stream=new Blob([await bytes(ref)]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Response(stream).json()
    })().catch(err=>{profiles.delete(ref.block);throw err}));
    return profiles.get(ref.block)
  }
  return Object.freeze({bytes,profile})
})();
