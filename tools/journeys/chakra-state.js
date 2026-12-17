// Project a single versioned setting from an already authorized source.
// No network, implicit reads, model-derived permissions or changes to originals.
const ChakraState=(S=>{
  'use strict';
  const {insist,json,bytes,sha}=S;
  const exact=(v,fields)=>v&&typeof v==='object'&&!Array.isArray(v)&&
    fields.every(k=>Object.hasOwn(v,k))&&Object.keys(v).length===fields.length;
  const id=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=128&&!/[\u0000-\u001f\u007f]/.test(v);
  const int=v=>Number.isSafeInteger(v)&&v>=0;
  function stamp(v){
    return typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(v)&&
      Number.isFinite(Date.parse(v))&&new Date(v).toISOString().replace('.000Z','Z')===v
  }
  const recordKeys=['id','subject','field','scope','version','known','effective','until','state','values'];
  function validate(r){
    insist(exact(r,recordKeys)&&[r.id,r.subject,r.field,r.scope].every(id)&&int(r.version)&&r.version>0&&
      stamp(r.known)&&stamp(r.effective)&&(r.until===null||stamp(r.until)&&r.until>r.effective)&&
      ['set','pending','withdrawn'].includes(r.state)&&Array.isArray(r.values)&&r.values.length<=16&&
      (r.state==='set')===!!r.values.length,'Invalid setting record.');
    for(const v of r.values)insist(exact(v,['from','until','value'])&&int(v.from)&&
      (v.until===null||int(v.until)&&v.until>v.from)&&id(v.value),'Invalid option interval.')
  }
  function read(rows,q){
    insist(Array.isArray(rows)&&rows.length<=2048&&
      exact(q,['subject','field','scope','at','asOf','input'])&&[q.subject,q.field,q.scope].every(id)&&
      stamp(q.at)&&stamp(q.asOf)&&int(q.input),'Supply the subject, field, scope, time, observation cutoff and numeric input.');
    const seen=new Map(),candidates=[];
    for(const r of rows){
      validate(r);
      const copy=json(r);
      if(seen.has(r.id)){
        insist(seen.get(r.id)===copy,'One source ID names different events.');
        continue
      }
      seen.set(r.id,copy);
      if(q.subject===r.subject&&q.field===r.field&&q.scope===r.scope&&r.known<=q.asOf&&r.effective<=q.at)
        candidates.push(r)
    }
    const v=candidates.reduce((n,r)=>Math.max(r.version,n),0),latest=candidates.filter(r=>r.version===v);
    // Fail closed on concurrent opinions. A later hold or expiry cannot
    // silently revive a superseded value.
    const held=state=>({state,value:null});
    let result;
    if(!latest.length)result=held('missing');
    else if(latest.length!==1)result=held('conflict');
    else{
      const r=latest[0],viable=r.values.filter(o=>o.from<=q.input&&(o.until===null||q.input<o.until));
      result=r.state!=='set'?held(r.state):r.until!==null&&q.at>=r.until?held('expired'):
        viable.length===0?held('gap'):viable.length!==1?held('ambiguous'):{state:'set',value:viable[0].value}
    }
    return {latest:structuredClone(latest),version:v||null,result}
  }
  async function settings(rows,q,cap=2048){
    insist(int(cap)&&cap>0&&cap<=131072,'Invalid working limit.');
    const v=read(rows,q),source=json(rows),query=structuredClone(q);
    const body={schema:'hapa.chakra-setting/1',source:await sha(source),query,
      version:v.version,refs:v.latest.map(r=>r.id).sort(),result:v.result};
    const required=bytes(json(body)),report={required,cap,original:bytes(source)};
    return required<=cap?{...report,status:'packed',packet:structuredClone(body)}:{...report,status:'too_small'}
  }
  async function reopen(rows,packet){
    const saved=structuredClone(rows),expect=structuredClone(packet);
    const match=await settings(saved,expect.query,131072);
    insist(match.status==='packed'&&json(match.packet)===json(expect),'Source, request or projection changed.');
    return read(saved,expect.query).latest
  }
  return {read,settings,reopen}
})(typeof module!=='undefined'&&module.exports?require('./chakra-source.js'):ChakraSource);
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraState;
