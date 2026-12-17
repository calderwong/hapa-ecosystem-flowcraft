// Inert memory allocation shared by the desktop, web reader and CLI.
// No source handles, access credentials or memory transport here.
const ChakraConsult=((S,W,F)=>{
  'use strict';
  const {insist}=S;
  const schema='hapa.chakra-consult/1',limit=131072;
  const names=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(' ')===keys;
  const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const policy=['standard','balance','protect'],layers=['inputs','replies','notes'];
  // No inter-Avatar transfer. Return unused shares to the same side in order.
  // Honor intentional per-member limits, including a fitted asymmetric lineup.
  function shares(team){
    const caps=team.members.map(m=>Math.min(m.budget,limit)),give=caps.map(()=>0);
    let left=team.budget;
    while(left){
      const seats=caps.map((n,i)=>n>give[i]?i:-1).filter(i=>i>=0);
      if(!seats.length)break;
      const amount=Math.max(1,Math.floor(left/seats.length));
      for(const i of seats){
        const inc=Math.min(left,caps[i]-give[i],amount);
        give[i]+=inc;left-=inc
      }
    }
    return give
  }
  // The matched control reserves the same number of original selections
  // per side regardless of its size. It never multiplies six by the team.
  const perMember=(limit,n)=>limit==='six'?6/n:limit;
  function prepare(c,spec,options={}){
    const v=F.normalize(c,spec);
    insist(S.json(v)===S.json(spec),'Use an exact, current question.');
    const settings={layers:'inputs',policy:'balance',limit:3,partners:'independent',...options};
    insist(names(settings,'layers limit partners policy')&&policy.includes(settings.policy)&&layers.includes(settings.layers)
      &&(integer(settings.limit,1,4)||settings.limit==='six'),'Choose one to four inputs per member or six per side, a layer and a memory policy.');
    const {partners,...filters}=settings;
    insist(['independent','widen','compare'].includes(partners),'Choose an available partner search.');
    const teams=v.teams.map(team=>{
      insist(team.budget<=limit*3,'Choose at most 384 KiB for a private question.');
      const bytes=shares(team);
      return {budget:team.budget,members:team.members.map((b,i)=>{
        insist(b.budget<=limit&&bytes[i]>=3072,'Set a 3–128 KiB limit for each member and allow at least 3 KiB per seat.');
        return W.request(c,{...b,budget:bytes[i]},v.task)
      })}
    });
    insist(new Set(teams.map(S.json)).size===teams.length,
      'Both sides receive the same context. Change a source, limit, strategy or member.');
    if(partners!=='independent'){
      const eligible=t=>t.members.slice(1).some(r=>!r.target&&r.mode!=='recent');
      insist(filters.limit!==1&&teams.some(eligible),'Choose two or more inputs and a second reader who can search by relevance.');
      if(partners==='compare'){
        insist(teams.length===1,'Choose just one party to compare both searches.');
        teams.push({...teams[0],widen:true})
      }else for(const team of teams)if(eligible(team))team.widen=true
    }
    return {schema,revision:c.revision,edition:c.edition.activity,task:v.task,...filters,teams}
  }
  function plan(request){
    return {revision:request.revision,layers:request.layers,policy:request.policy,limit:request.limit,
      teams:request.teams.map(t=>({budget:t.budget,widen:!!t.widen,perMember:perMember(request.limit,t.members.length),allocated:t.members.reduce((n,r)=>n+r.budget,0),
        members:t.members.map(r=>({who:r.who,mode:r.mode,bytes:r.budget,pinned:r.terms.length,project:r.target}))}))}
  }
  return {schema,integer,shares,perMember,prepare,plan}
})(...(typeof module!=='undefined'&&module.exports?[require('./chakra-source.js'),require('./chakra-workshop.js'),
  require('./chakra-field.js')]:[ChakraSource,ChakraWorkshop,ChakraField]));
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraConsult;
