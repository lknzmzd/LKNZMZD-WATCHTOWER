/* Shared by the service worker, dashboard and offline simulator. */
const WT = (() => {
  const intervals = [5,15,30,60,180,360,720,1440];
  const groups = ['Housing','Jobs','Shopping','Business','Announcements','Other'];
  const defaults = () => ({monitors:[], settings:{interval:30,desktop:true,badge:true,keep:12}});
  const size = text => new TextEncoder().encode(text).length;
  function url(input) {
    let u;
    try { u = new URL(input) } catch { throw Error('Enter a full URL starting with https:// or http://.') }
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.href.length > 2048)
      throw Error('Use an HTTP or HTTPS address without embedded credentials, up to 2,048 characters.');
    return u.href;
  }
  const origin = input => {const u=new URL(url(input)); return u.protocol+'//'+u.hostname+'/*'};
  function fields(input) {
    const name=String(input.name||'').trim(), selector=String(input.selector||'').trim();
    if(!name || name.length>80) throw Error('Give this monitor a name of up to 80 characters.');
    if(!selector || selector.length>512) throw Error('Choose a shorter, unique CSS selector.');
    const interval=Number(input.interval), group=input.group, mode=input.mode;
    if(!intervals.includes(interval)||!groups.includes(group)||!['public','tab'].includes(mode)) throw Error('Check the monitor settings.');
    return {name,url:url(input.url),selector,interval,group,mode,notify:!!input.notify};
  }
  function options(s) {
    if(!intervals.includes(+s.interval)||![3,6,12].includes(+s.keep)) throw Error('Invalid settings.');
    return {interval:+s.interval,keep:+s.keep,desktop:!!s.desktop,badge:!!s.badge};
  }
  function sample(text) {
    if(typeof text!=='string') throw Error('Unable to read text from this section.');
    text = text.replace(/\s+/gu,' ').trim();
    if(!text) throw Error('This section has no readable text. Choose a section that contains text.');
    if(size(JSON.stringify(text))>6000) throw Error('This section is too long. Select a smaller area (up to 6 KB).');
    return text;
  }
  function make(input,initial,id,time=Date.now()) {
    return {...fields(input),id,created:time,checked:time,success:time,revision:0,paused:false,
      value:sample(initial),events:[],error:'',failures:0,series:[0]};
  }
  function update(m, text, error, now, keep, eventId) {
    m.checked=now;
    if(error){
      m.error=error.slice(0,240); m.failures++;
      return false;
    }
    const next=sample(text), different=next!==m.value;
    m.error=''; m.failures=0; m.success=now;
    m.series=[...m.series,Number(different)].slice(-24);
    if(!different) return false;
    m.events.unshift({id:eventId,at:now,before:m.value,after:next,read:false});
    m.events=m.events.slice(0,keep);
    m.value=next;
    return true;
  }
  function next(m){
    const delay=m.interval*Math.pow(2,Math.min(4,Math.max(0,m.failures-1)));
    return m.checked+Math.min(delay,1440)*60000;
  }
  function unread(s){return s.monitors.reduce((n,m)=>n+m.events.filter(e=>!e.read).length,0)}
  function activity(monitors,{search='',state='',group='',days=0},now=Date.now()){
    const query=search.trim().toLowerCase();
    const since=days?now-Number(days)*86400000:-Infinity;
    const contains=value=>value.toLowerCase().includes(query);
    const entries=[];
    for(const m of monitors){
      if(group&&m.group!==group)continue;
      const match=!query||[m.name,m.url,m.group].some(contains);
      for(const e of m.events){
        if(e.at<since||(state==='Unread'&&e.read)||(state==='Read'&&!e.read))continue;
        if(match||contains(e.before)||contains(e.after))entries.push({m,e});
      }
    }
    return entries.sort((a,b)=>b.e.at-a.e.at);
  }
  function recovery(m){
    if(!m.error)return '';
    if(m.paused)return 'Resume this monitor before retrying.';
    if(/^Site permission/.test(m.error))return 'Check the hostname below, then choose Allow access to retry.';
    if(/^Waiting|page changed/i.test(m.error))return 'Open the saved URL in this profile, wait for it to load, then choose Check now.';
    if(/^HTTP 429/.test(m.error))return 'The site is limiting requests. Increase the interval in Edit and wait for the next check.';
    if(/^HTTP (401|403)/.test(m.error))return 'The site refused the public request. If you have access, open the page and set up an Open tab monitor.';
    if(/^HTTP 5/.test(m.error))return 'The server reported a problem. Wait for the next scheduled check or retry later.';
    if(/section|selector/i.test(m.error))return 'Review the saved selector on the page. If the layout changed, select a new section and verify its baseline before deleting this monitor.';
    return 'Check that the saved URL loads, then try Check now. Your last successful text is still saved.';
  }
  function delta(a,b) {
    const x=a.split(' '), y=b.split(' ');
    let i=0, j=0;
    while(i<x.length && i<y.length && x[i]===y[i]) i++;
    while(j<x.length-i && j<y.length-i && x[x.length-j-1]===y[y.length-j-1]) j++;
    return [x,y].map(v=>[v.slice(0,i).join(' '),v.slice(i,v.length-j).join(' '),v.slice(v.length-j).join(' ')]);
  }
  function mutate(s,q) {
    const m=s.monitors.find(x=>x.id===q.id);
    if(q.id&&!m) throw Error('That monitor no longer exists.');
    switch(q.action){
      case 'add':
        if(s.monitors.length>=30) throw Error('This workspace holds 30 monitors. Remove one to add another.');
        if(s.monitors.some(x=>x.url===q.monitor.url && x.selector===q.monitor.selector && x.mode===q.monitor.mode)) throw Error('This section is already monitored in this mode.');
        s.monitors.unshift(q.monitor); break;
      case 'edit':
        Object.assign(m,fields({...q.input,url:m.url,mode:m.mode,selector:m.selector}));
        m.revision++; break;
      case 'pause': m.paused=!!q.paused; m.revision++; break;
      case 'delete': s.monitors=s.monitors.filter(x=>x!==m); break;
      case 'read':
        // A filtered view may be stale. Leave newly arrived and hidden events unread.
        if(q.events!==undefined&&!Array.isArray(q.events))throw Error('Invalid event selection.');
        for(const target of m?[m]:s.monitors) for(const e of target.events)
          if((!q.event||q.event===e.id)&&(!q.events||q.events.includes(e.id)))e.read=true;
        break;
      case 'clear': for(const target of s.monitors) target.events=[]; break;
      case 'settings':
        s.settings=options(q.input);
        for(const target of s.monitors) target.events=target.events.slice(0,s.settings.keep);
        break;
      default: throw Error('Unknown action.');
    }
    return s;
  }
  return {fields,options,url,origin,intervals,groups,defaults,sample,make,update,next,unread,mutate,delta,activity,recovery};
})();
if(typeof module!=='undefined') module.exports=WT;
