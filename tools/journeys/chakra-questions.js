// Questions and confirmed evidence keys for scoring. The context compiler receives only the words of the question.
const ChakraQuestions=(()=>{
  'use strict';
  const sets={
    initial:{
      projects:['1305251138','1305251097','1258893332','1258875643','hapa-npc','echo-album','1468000013'],
      skills:['knowledge.research','math.explain','manuals.generate','code.build','direction.decide','design.generate','games.research'],
      actions:['research','explain','generate','build','decide','design','review']
    },
    next:{
      projects:['1258891345','1477656036','1258891665','1468501350','1260924564','audio-atlas','1477846889'],
      skills:['philosophy.explain','models.research','language.research','architecture.research','protocol.review','music.generate','economics.explain'],
      actions:['review','research','explain','debug','plan','generate','design']
    }
  };
  const labels={project:['Human mentions','Reply only'],activity:['Requests','Demonstrations'],skill:['Tagged inputs','Conversations']};
  const names={project:'Who mentioned a project?',activity:'Asked or demonstrated?',skill:'How often did a skill come up?'};
  function make(s,r,split){
    const name=r.name,extra=split==='next',action=r.id.split('.').at(-1);
    const q=r.kind==='project'?(extra?
      'For '+name+', separate human messages naming the project from exchanges where it appears only in replies. What are the two counts?':
      'How many human inputs named the project '+name+'? How many matches occurred only in responses?'):
      r.kind==='skill'?(extra?
      'For the skill '+name.replace(' · ',' in ')+', give the total inputs and the number of different conversations.':
      'How many tagged inputs and how many conversations are recorded for the skill '+name+'?'):
      (extra?'In '+s.name+', separate requests from demonstrations for the '+action+' activity. How many of each?':
      'For the '+s.name+' activity tagged '+action+', how many human inputs asked for it and how many demonstrated it?');
    return {id:split+'.'+s.id+'.'+r.kind,who:s.id,kind:r.kind,split,q,source:r.id}
  }
  function questions(c,split='initial'){
    const order=['soul','mind','voice','execution','self','creation','world'];
    if(!Object.hasOwn(sets,split)&&split!=='all')throw Error('Choose a question set.');
    return order.flatMap((id,i)=>{
      const s=c.selves.find(x=>x.id===id);
      const items=c.view(id);
      const group=sets[split];
      if(!group)return items.filter(r=>Object.hasOwn(labels,r.kind)&&(!r.primary||r.primary===id))
        .map(r=>({...make(s,r,split),id:'all.'+r.id}));
      const keys=['project:'+group.projects[i],'skill:'+group.skills[i],'activity:'+id+'.'+group.actions[i]];
      return keys.map(k=>{
        const r=items.find(v=>v.id===k);
        if(!r||(r.primary&&r.primary!==s.id))throw Error('Question needs review for '+k);
        return make(s,r,split)
      })
    })
  }
  return {questions,labels,names}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ChakraQuestions;
