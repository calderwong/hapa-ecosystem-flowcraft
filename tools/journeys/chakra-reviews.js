// This compares a person's assessments. No model ever grades itself. A bundle
// is data, never evidence that a particular person or machine signed it.
const ChakraReviews=((S,F)=>{
  'use strict';
  const schema='hapa.chakra-review/1',book='hapa.chakra-review-set/1',max=24,limit=3*1024*1024;
  const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&
    S.json(Object.keys(x).sort())===S.json(keys.split(' '));
  const pin=v=>S.sha(S.json(v));
  const sum=(a,f)=>a.reduce((n,x)=>n+f(x),0);
  const score={no:0,partial:1,yes:2};
  function entries(item){
    if(item?.schema===book){
      S.insist(exact(item,'reviews schema')&&Array.isArray(item.reviews)&&item.reviews.length&&item.reviews.length<=max,
        'Open a set of one to '+max+' saved assessments.');
      return item.reviews
    }
    return [item]
  }
  async function inspect(c,v){
    S.insist(exact(v,'answer schema spec verdict')&&v.schema===schema,'Choose a saved assessment with its question and result.');
    const {spec,answer}=v,verdict=await F.checkVote(c,spec,answer,v.verdict);
    const checked=await F.verify(c,spec,answer);
    const sides=[];
    for(const [i,team] of spec.teams.entries()){
      const r=checked.sides[i],marks=verdict.reviews.find(x=>x.side===i);
      const id=await pin({edition:c.revision,program:spec.schema,team,worker:answer.runs[0].runtime});
      sides.push({id,team,data:{id,key:r.key,marks:marks.marks,points:marks.points,bytes:r.bytes,
        handoff:r.transfer,input:r.input,output:r.output,supportCut:r.calls.slice(0,-1).some(z=>z.truncated),
        answer:r.status,run:await pin(answer.runs.find(x=>x.key===r.key))}})
    }
    // Swapping the order of the parties and/or presentation must not create
    // a second observation. Keep changes to rubric, answers or marks visible.
    sides.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    const id=await pin(sides.map(x=>x.id)),data=sides.map(x=>x.data);
    const key=await pin(spec.task.normalize('NFC').replace(/\s+/gu,' '));
    const seen=await pin({data,criteria:spec.criteria});
    const reason=sides.length===1?'Solo review':checked.requests===1?'Same input on both sides':
      verdict.finding==='incomplete'?'Missing grade or incomplete answer':'';
    return {id,builds:sides.map(x=>({id:x.id,team:x.team})),key,seen,reason,
      criteria:spec.criteria,question:spec.task,data,program:spec.schema}
  }
  function finish(g){
    const valid=g.rows.filter(r=>!r.reason),n=valid.length;
    const add=(i,k)=>n?sum(valid,x=>x.data[i][k]):null;
    const sides=g.builds.map(({id,team},i)=>{
      const other=1-i;
      const wins=valid.filter(x=>x.data[i].points>x.data[other].points).length;
      const ties=valid.filter(x=>x.data[i].points===x.data[other].points).length;
      const comparable=valid.every(r=>{
        const me=r.data[i],rival=r.data[other];
        return me.marks.every((m,j)=>score[m]>=score[rival.marks[j]]&&score[m]>0)&&
          me.input<=rival.input&&me.input+me.output<=rival.input+rival.output
      });
      const total=add(i,'input')+add(i,'output');
      const cheaper=n>0&&add(i,'input')<add(other,'input')&&total<add(other,'input')+add(other,'output');
      return {id,team,wins:n?wins:null,ties:n?ties:null,losses:n?n-wins-ties:null,
        points:add(i,'points'),input:add(i,'input'),output:add(i,'output'),bytes:add(i,'bytes'),
        handoff:add(i,'handoff'),eligible:comparable&&cheaper}
    });
    const sources=valid.every(x=>x.data.every(d=>d.answer==='references found'&&!d.supportCut));
    const candidate=sides.findIndex(x=>x.eligible);
    const reason=sides.length<2?'A second configuration is needed.':
      n!==g.rows.length?'Review the unresolved questions before choosing a lower cost build.':
      n<2?'Compare at least two different questions with these same lineups.':
      !sources?'Check missing sources or incomplete handoffs before preferring a smaller build.':
      candidate<0?'Neither side preserved every assessed criterion while using fewer tokens.':'';
    return {id:g.id,program:g.program,rows:g.rows,sides,distinct:g.rows.length,compared:n,held:g.rows.length-n,
      pointsPossible:n?2*sum(valid,v=>v.criteria.length):null,candidate:reason?null:candidate,reason}
  }
  async function compare(c,list){
    S.insist(Array.isArray(list)&&list.length>0&&list.length<=max,'Choose one to '+max+' review files.');
    const source=list.flatMap(entries);
    S.insist(source.length<=max&&S.bytes(S.json(source))<=limit,'Compare up to '+max+' assessments and 3 MiB.');
    // Take a snapshot before the first await. Skip exact reimports.
    const incoming=structuredClone(source),groups=new Map(),items=[],seen=new Set();
    let repeated=0;
    for(const v of incoming){
      const {id,builds,key,reason,question,criteria,data,seen:obs,program}=await inspect(c,v);
      const unique=id+key+obs;
      if(seen.has(unique)){repeated++;continue}
      seen.add(unique);
      const index=items.length;items.push(v);
      if(!groups.has(id))groups.set(id,{id,builds,program,rows:[]});
      const {rows}=groups.get(id),same=rows.find(x=>x.key===key);
      if(same){
        same.reason='Conflicting assessments or changed responses';
        same.items.push(index);
        same.data=null
      }else rows.push({key,question,criteria,reason,data,items:[index]})
    }
    const sets=[...groups.values()].map(finish);
    return {schema:'hapa.chakra-review-summary/1',revision:c.revision,groups:sets,
      distinct:sum(sets,g=>g.distinct),compared:sum(sets,g=>g.compared),held:sum(sets,g=>g.held),
      submitted:source.length,duplicates:repeated,kept:items.length,items}
  }
  return {schema,book,max,limit,entries,compare}
})(...(typeof module!=='undefined'&&module.exports?[require('./chakra-source.js'),require('./chakra-field.js')]:[ChakraSource,ChakraField]));
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraReviews;
