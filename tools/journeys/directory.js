// The map indexes capabilities. The portfolio indexes projects, including earlier editions.
// An access label describes the cited snapshot. It never checks a visitor's credentials.
const atlasDirectory=(()=>{
  const titles={tools:'Explore tools',projects:'Project history'};
  const labels={public:'Public source',private:'Private source · access required',unlinked:'No repository linked',local:'Local project'};
  const access=n=>n.repo?(n.visibility==='private'?'private':n.visibility==='public'?'public':'unknown'):'unlinked';
  function item(n){
    const a=access(n),movie=n.demoCoverage==='action'&&n.clips?.length?filmKey(n):null;
    return {id:n.id,name:n.name,access:a,label:labels[a]||'Check source access',
      action:movie?'recording':n.demo?'demo':'explanation',recording:movie,route:n.href}
  }
  function history(p){
    const host=starById.get('ecosystem-flowcraft');
    const own=String(p.repoId)==='1477367327'&&String(host?.githubId)===String(p.repoId)&&host.visibility==='public';
    const a=own?'public':p.access;
    return {id:p.projectKey,name:p.name,access:a,label:labels[a]||'Check source access'}
  }
  function catalog(key,projects){
    if(!Object.hasOwn(titles,key))throw Error('Choose tools or projects');
    const rows=key==='tools'?field.nodes.map(item):projects.map(history);
    return {label:titles[key],population:key,total:rows.length,rows}
  }
  function target(key,q){
    const url=key==='tools'?'#index/nodes':'#origins/projects';
    return url+(q?'?'+new URLSearchParams({q}):'')
  }
  function update(host,key,q){
    const a=host.querySelector('[data-other-list]');
    if(!a)return;
    a.setAttribute('href',target(key,q));
    a.querySelector('small').textContent=q?'Keep this search':key==='tools'?'Find an app or service':'See earlier work and related projects'
  }
  function bridge(key){
    return '<a class="hd-switch" data-other-list href="'+target(key,'')+'"><span>'+titles[key]+' ↗</span><small></small></a>'
  }
  function actions(n){
    const {action,label,access}=item(n);
    const film=n.clips?.length?clipButton(n):'';
    const link=n.demo?offsite(n.demo,'Open demo','dirLink'):'';
    const home='<a class="dirLink" href="'+esc(n.href)+'">How it works →</a>';
    const proof=action==='recording'?film+link:link+(link?'':home)+film;
    return proof+(n.repo?offsite(n.repoLink,label,'dirLink hd-source hd-'+access):
      '<small class="hd-source">'+label+'</small>')
  }
  function sync(){
    const q=$('#query').value;
    update(app,'projects',q);
    if(!location.hash.startsWith('#index'))return;
    const base=location.hash.split('?')[0];
    const url=base+(q?'?'+new URLSearchParams({q}):'');
    if(location.hash!==url){
      try{historyReplace(url)}catch{}
    }
  }
  function historyReplace(url){
    window.history.replaceState(window.history.state,'',url);entryPage=url
  }
  return {item,history,catalog,bridge,update,actions,sync}
})();
