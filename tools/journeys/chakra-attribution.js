// Compare source retention with what the reader actually attributed. The
// aggregate contains no queries, original text, references or generated text.
const ChakraAttribution=(S=>{
  'use strict';
  const schema='hapa.chakra-attribution/1';
  const arms=['full','prefix','directory','find'];
  const limit=64*1024,integer=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e8;
  const need=ok=>S.insist(ok,'Use an intact project attribution report from this edition.');
  const sum=values=>values.reduce((x,y)=>x+y,0);
  const fields=(v,keys)=>need(v&&typeof v==='object'&&!Array.isArray(v)&&
    S.json(Object.keys(v).sort())===S.json(keys.split(' ').sort()));
  const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
  const counts='available selected masked sizeOrFormat noLiteral overQuota cases';
  const measures='visible correct readVisible won lost falseHuman missedHuman ms bytes input output';
  function facts(m){
    const correct=sum(m.map((r,i)=>r[i]));
    const crossed=(mask,match)=>sum(m.map((r,i)=>sum(r.map((n,j)=>
      Boolean(i&mask)===match&&Boolean(j&mask)!==match?n:0))));
    return {correct,falseHuman:crossed(1,false),missedHuman:crossed(1,true)}
  }
  function row(v,id){
    fields(v,'self counts arms');need(v.self===id);
    const c=v.counts,n=c.cases;
    fields(c,counts+' labels');
    need(counts.split(' ').every(k=>integer(c[k]))&&c.available>=c.selected&&c.selected<=24&&
      c.cases+c.sizeOrFormat+c.noLiteral+c.overQuota===c.selected&&c.masked<=n&&
      Array.isArray(c.labels)&&c.labels.length===4&&c.labels.every(k=>integer(k)&&k<=4)&&sum(c.labels)===n);
    fields(v.arms,arms.join(' '));
    for(const name of arms){
      const a=v.arms[name],base=v.arms.full;
      fields(a,measures+' matrix');
      need(measures.split(' ').every(k=>integer(a[k]))&&a.visible<=n&&a.readVisible<=n&&a.input>=n&&a.output===n&&
        a.input<=8192*n&&a.bytes>=n&&a.bytes<=65536*n&&a.ms<=180000*n&&
        a.won<=n-base.correct&&a.lost<=base.correct&&a.correct===base.correct+a.won-a.lost);
      need(Array.isArray(a.matrix)&&a.matrix.length===4&&a.matrix.every((r,i)=>
        Array.isArray(r)&&r.length===4&&r.every(integer)&&sum(r)===c.labels[i]));
      for(const [k,n] of Object.entries(facts(a.matrix)))need(a[k]===n);
      need((name!=='full'||(!a.won&&!a.lost))&&(name==='prefix'||a.visible===n)&&
        Math.abs(a.correct-a.readVisible)<=n-a.visible)
    }
  }
  async function verify(c,v){
    fields(v,'schema model engine runtime revision edition draw areas digest');
    need(v.schema===schema&&v.model==='qwen4-35b-a3b-4bit'&&v.revision===c.revision&&
      v.edition===c.edition.activity&&hex(v.runtime)&&hex(v.digest)&&hex(v.draw)&&
      Array.isArray(v.areas)&&v.areas.length===c.selves.length);
    fields(v.engine,'mlx mlx-lm transformers');
    need(Object.values(v.engine).every(n=>typeof n==='string'&&/^\d[\d.a-z+-]{1,42}$/.test(n)));
    const {digest,...plain}=structuredClone(v);
    plain.areas.forEach((v,i)=>row(v,c.selves[c.selves.length-1-i].id));
    need(await S.sha(S.json(plain))===digest);
    return {...plain,digest}
  }
  function compare(v,area='all'){
    const rows=v.areas.filter(x=>area==='all'||x.self===area);
    need(rows.length);
    const total=f=>sum(rows.map(f)),four=fn=>Array.from({length:4},(_,i)=>fn(i));
    const totals=Object.fromEntries(counts.split(' ').map(k=>[k,total(x=>x.counts[k])]));
    const labels=four(i=>total(x=>x.counts.labels[i]));
    const results=Object.fromEntries(arms.map(key=>{
      const values=Object.fromEntries(measures.split(' ').map(k=>[k,total(x=>x.arms[key][k])]));
      const matrix=four(i=>four(j=>total(x=>x.arms[key].matrix[i][j])));
      return [key,{...values,matrix}]
    }));
    const eligible=arms.filter(k=>totals.cases&&results[k].visible===totals.cases&&
      !results[k].lost&&!results[k].falseHuman).sort((a,b)=>results[a].input-results[b].input);
    return {area,...totals,labels,results,cheapest:eligible[0]||null}
  }
  return {schema,arms,limit,verify,compare}
})(typeof module!=='undefined'&&module.exports?require('./chakra-source.js'):ChakraSource);
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraAttribution;
