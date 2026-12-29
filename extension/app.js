'use strict';
const demo=typeof simulator==='function';
const $=s=>document.querySelector(s), I=icon;
const main=$('#main'), dlg=$('#dialog'), menu=$('#menu');
const esc=x=>String(x??'').replace(/[<>"'&]/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const host=m=>new URL(m.url).hostname.replace(/^www\./,'');
const types=['Building2','BriefcaseBusiness','ShoppingBag','Layers','Megaphone','Globe2'];
const mark=m=>`<span class="mark c${WT.groups.indexOf(m.group)}">${I(types[WT.groups.indexOf(m.group)],21)}</span>`;
const time=t=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const interval=n=>n<60?n+' min':n<1440?n/60+' hr':'1 day';
const cadence=n=>n===1440?'Daily':'Every '+interval(n);
const when=t=>{
  const mins=Math.floor((Date.now()-t)/60000);
  if(mins<=0)return 'Just now';
  return mins<60?mins+' min ago':mins<1440?Math.floor(mins/60)+' hr ago':Math.floor(mins/1440)+'d ago';
};
const count=(n,label)=>`${n} ${label}${n===1?'':'s'}`;
const find=id=>s.monitors.find(m=>m.id===id);
const getStatus=m=>m.paused?'Paused':m.error?'Needs attention':'Active';
const status=m=>`<span class="status ${m.paused?'paused':m.error?'error':''}" title="${esc(m.error||getStatus(m))}">${getStatus(m)}</span>`;
const nameCell=m=>`${mark(m)}<span><span class="title">${esc(m.name)}</span><span class="sub">${esc(host(m))}</span></span>`;
const btn=(a,ic,label,cls='btn',attrs='')=>`<button type="button" class="${cls}" data-act="${a}" ${attrs}>${ic?I(ic,17):''}${label}</button>`;
const ib=(a,ic,label,attr='',size=18)=>`<button type="button" class="iBtn" data-act="${a}" title="${esc(label)}" aria-label="${esc(label)}" ${attr}>${I(ic,size)}</button>`;
const select=(key,values,v,label,ic='')=>`<span class="select ${key}">${ic?I(ic,16):''}<select aria-label="${esc(label)}" name="${key}">${values.map(option=>{
  const [value,name]=Array.isArray(option)?option:[option,option];
  return `<option value="${esc(value)}"${String(value)===String(v)?' selected':''}>${esc(name)}</option>`;
}).join('')}</select>${I('ChevronDown',15)}</span>`;
const freq=v=>select('interval',WT.intervals.map(n=>[n,cadence(n)]),v,'Check interval');
const sw=(key,label,v,info='')=>`<label class="toggle"><span>${label}${info?`<span class="hint">${info}</span>`:''}</span><input name="${key}" type="checkbox" role="switch" ${v?'checked':''}></label>`;
let s,tab='Monitors',search='',filter='All statuses',sort='Default order',logFilter='All changes',logGroup='',logDays='0',detailId='',timer,openedBy,isBusy=false;
async function request(action,data={}){
  if(demo)return simulator({action,...data});
  const result=await chrome.runtime.sendMessage({action,...data});
  if(!result||result.error)throw Error(result?.error||'Watchtower did not respond. Reload the page.');
  return result.data;
}
function toast(text,bad=false){
  const node=$('#toast');
  node.textContent=text;node.className=bad?'bad':'';node.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>node.hidden=true,4200);
}
function report(err){
  if(dlg.open){
    let el=$('#form-error');
    if(!el){el=document.createElement('div');el.className='errorbox';el.id='form-error';el.role='alert';dlg.querySelector('.body').append(el)}
    el.hidden=false;el.textContent=err.message;el.scrollIntoView({block:'nearest'});
  }else toast(err.message,true);
}
function modal(title,content,actions='',wide=false){
  hideMenu();
  dlg.className=wide?'wide':'';
  dlg.innerHTML=`<div class="section-head"><h2 id="modal-title">${esc(title)}</h2>${ib('close','X','Close')}</div>${content}${actions?`<div class="actions end">${actions}</div>`:''}`;
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
}
function close(){if(dlg.open)dlg.close();detailId=''}
function hideMenu(){menu.hidden=true;openedBy?.setAttribute('aria-expanded','false')}
function renderTop(){
  const unread=WT.unread(s);
  $('#top').innerHTML=`<button class="brand" data-act="home"><img src="icons/mark.svg" alt=""><span><small>LKNZMZD</small>Watchtower</span></button>
    <nav aria-label="Workspace">${['Monitors','Activity','Settings'].map((name,i)=>`<button data-act="nav" data-to="${name}" ${tab===name?'aria-current="page" class="active"':''}>${I(['LayoutGrid','History','Settings'][i],17)}${name}</button>`).join('')}</nav>
    <div class="right">${btn('help',demo?'FlaskConical':'HardDrive',demo?'Demo mode':'Local mode','pill')}<span class="sep"></span>
    ${ib('help','CircleHelp','How Watchtower works','',20)}
    <button class="iBtn" data-act="alerts" title="${unread} unread changes" aria-label="${unread} unread changes">${I('Bell',20)}${unread?'<span class="dot"></span>':''}</button></div>`;
  $('#foot').textContent=demo?'Offline demo · Sample data only · Checks are simulated':`LKNZMZD Watchtower ${chrome.runtime.getManifest?.().version||''} · Stored in this Chrome profile`;
}
function chart(m){
  const now=new Date(),ticks=Array.from({length:7},(_,i)=>new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+i).getTime());
  const values=ticks.map((t,i)=>m.events.filter(e=>e.at>=t&&e.at<(ticks[i+1]||Infinity)).length);
  const pts=values.map((n,i)=>[i*13+1,23-n*19/Math.max(2,...values)]);
  let d='M'+pts[0].join(' ');
  for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i];d+=` C${x-6.5} ${pts[i-1][1]},${x-6.5} ${y},${x} ${y}`;
  }
  return `<svg width="80" height="28" viewBox="0 0 80 28" aria-hidden="true"><path fill="currentColor" opacity=".08" d="${d} V27H1Z"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/></svg>`;
}
function matches(m){
  return [m.name,m.url,m.group].join(' ').toLowerCase().includes(search.trim().toLowerCase());
}
function empty(icon,title,desc,action=''){
  return `<div class="empty"><span class="iconbox">${I(icon,30)}</span><h2>${title}</h2><p class="hint">${desc}</p>${action}</div>`;
}
function rows(){
  const list=s.monitors.filter(m=>matches(m)&&(filter==='All statuses'||(filter==='Unread'?m.events.some(e=>!e.read):getStatus(m)===filter)));
  if(sort==='Name A–Z')list.sort((a,b)=>a.name.localeCompare(b.name));
  if(sort==='Last checked')list.sort((a,b)=>b.checked-a.checked);
  if(sort==='Most changes')list.sort((a,b)=>b.events.length-a.events.length);
  if(sort==='Newest first')list.sort((a,b)=>b.created-a.created);
  if(!s.monitors.length)return empty('MousePointerClick','Choose your first section','Open a website and click the Watchtower extension, then choose Select section. You can also enter a URL and CSS selector here.',btn('add','Plus','New monitor','btn primary'));
  if(!list.length)return empty('Search','No matching monitors','Try a different search or status.',btn('clearFilters','','Clear filters'));
  return `<div class="row head"><span>Monitor</span><span>Status</span><span>Frequency</span><span>Last checked</span><span title="Total saved changes and the last 7 days">Changes</span><span></span></div>`+
    list.map(m=>`<div class="row item" data-id="${m.id}" data-act="detail">
      <button class="name" title="${esc(m.name)}" data-act="detail">${nameCell(m)}</button>
      ${status(m)}<div class="cell">${I('Clock3',15)}${cadence(m.interval)}</div>
      <div class="cell last" title="${esc(time(m.checked))}">${when(m.checked)}</div>
      <div class="change ${m.paused||!m.events.length?'muted':''}" title="${count(m.events.length,'saved change')} · chart shows the last 7 days"><b class="${m.events.some(e=>!e.read)?'fresh':''}">${m.events.length}</b>${chart(m)}</div>
      <div class="rowtools">${ib('pause',m.paused?'Play':'Pause',(m.paused?'Resume ':'Pause ')+m.name,'',15)}${ib('menu','Ellipsis','More actions for '+m.name,'aria-haspopup="true" aria-expanded="false"',19)}</div>
    </div>`).join('')+`<div class="footline"><span>Showing ${list.length} of ${count(s.monitors.length,'monitor')}</span><span>Change trends · Last 7 days</span></div>`;
}
function searchbox(what){return `<label class="search">${I('Search',18)}<input type="search" aria-label="Search ${what}" id="search" placeholder="Search ${what}…" value="${esc(search)}"></label>`}
function overview(){
  const active=s.monitors.filter(m=>!m.paused&&!m.error).length, paused=s.monitors.filter(m=>m.paused).length;
  const stats=[['Radio','Active monitors',active,'Active'],['Bell','Unread changes',WT.unread(s),'Unread'],['CirclePause','Paused',paused,'Paused']];
  return `<section aria-label="Monitoring overview" class="overview">${stats.map(([ic,k,v,value])=>`<button class="stat" data-act="stat" data-value="${value}" aria-pressed="${filter===value}"><span class="statlabel">${I(ic,19)}${k}</span><b>${v}</b></button>`).join('')}</section>`;
}
function render(){
  renderTop();
  const can=s.monitors.some(m=>!m.paused);
  if(tab==='Monitors'){
    const errors=s.monitors.filter(m=>m.error&&!m.paused).length;
    main.innerHTML=`<div class="heading"><h1>Monitors</h1><div class="actions">${btn('all','RefreshCw',isBusy?'Checking…':'Check all','btn',!can||isBusy?'disabled':'')}${btn('add','Plus','New monitor','btn primary')}</div></div>
      ${overview()}${errors?`<div class="errorbox between" style="margin-top:16px">${count(errors,'monitor')} ${errors===1?'needs':'need'} attention. <div class="actions">${btn('errors','','Review','link')}${demo?'':btn('retry','RefreshCw','Retry failed','btn small',isBusy?'disabled':'')}</div></div>`:''}
      <section class="panel monitors" aria-label="Your monitors">
      <div class="tools">${searchbox('monitors')}<div class="actions">${select('filter',['All statuses','Active','Paused','Needs attention','Unread'],filter,'Filter by status','ListFilter')}${select('sort',['Default order','Newest first','Name A–Z','Most changes','Last checked'],sort,'Sort monitors','ArrowUpDown')}</div></div>
      <div id="results">${rows()}</div></section>`;
  }else if(tab==='Activity')activity();
  else settings();
}
function compare(e){
  const lines=WT.delta(e.before,e.after);
  return lines.map(([start,mid,end],i)=>`<div class="${i?'new':'old'}"><b>${i?'After':'Before'}</b>${esc(start)} ${mid?`<mark>${esc(mid)}</mark>`:''} ${esc(end)}</div>`).join('');
}
function entry(m,e,full=true){
  return `<article class="entry" data-id="${m.id}"><div class="between">
    ${full?`<button class="name" data-act="detail">${nameCell(m)}</button>`:`<h3>${time(e.at)}</h3>`}
    <div class="actions">${full?`<time>${time(e.at)}</time>`:''}${e.read?'':btn('seen','Check','Mark read','link',`data-event="${e.id}"`)}</div></div>${compare(e)}</article>`;
}
function logs(){
  const events=WT.activity(s.monitors,{search,state:logFilter,group:logGroup,days:Number(logDays)});
  const filtered=!!(search.trim()||logGroup||Number(logDays)||logFilter!=='All changes');
  const unread=events.filter(({e})=>!e.read).map(({e})=>e.id);
  const markRead=$('[data-act=seenAll]');
  markRead.disabled=!unread.length;
  markRead.innerHTML=I('CheckCheck',17)+(filtered?'Mark shown read':'Mark all read');
  markRead.dataset.events=JSON.stringify(unread);
  $('#logCount').textContent=count(events.length,'change')+' · '+unread.length+' unread';
  $('#resetLog').hidden=!filtered;
  return events.map(({m,e})=>entry(m,e)).join('')||empty('Inbox',filtered?'No matching changes':'No changes yet',filtered?'Try another search, category or time range.':'Text changes will appear here after a successful check.');
}
function activity(){
  main.innerHTML=`<div class="heading"><h1>Activity</h1>${btn('seenAll','CheckCheck','Mark all read')}</div>
    <section class="panel" aria-label="Change history">
      <div class="tools logtools">${searchbox('activity')}
      ${select('logFilter',['All changes','Unread','Read'],logFilter,'Filter activity','ListFilter')}
      ${select('logGroup',[['','All categories'],...WT.groups],logGroup,'Activity category')}
      ${select('logDays',[['0','All time'],['1','Last 24 hours'],['7','Last 7 days'],['30','Last 30 days']],logDays,'Activity time range')}
      </div>
      <div class="between logsummary"><span role="status" id="logCount"></span><button class="link" id="resetLog" data-act="resetLog">Clear filters</button></div>
      <div id="results"></div>
    </section>`;
  $('#search').placeholder='Search monitors or saved text…';
  $('#results').innerHTML=logs();
}
function settings(){
  const v=s.settings;
  main.innerHTML=`<div class="heading"><h1>Settings</h1></div><div class="stack">
    <form class="panel settingsbody" id="settings">
    <h2>Monitoring preferences</h2>
    <div class="between"><div><h3>Default frequency</h3><span class="hint">Applies to new monitors.</span></div>${freq(v.interval)}</div>
    ${sw('desktop','Desktop notifications',v.desktop,demo?'The offline demo simulates notifications.':'Chrome displays the monitor name when the selected text changes.')}
    ${sw('badge','Unread badge',v.badge,'Show the unread count on the extension icon.')}
    <div class="between"><div><h3>Change history</h3><span class="hint">Reducing this limit removes older entries when saved.</span></div>${select('keep',[3,6,12].map(k=>[k,'Last '+k+' per monitor']),v.keep,'History limit')}</div>
    <div class="actions end">${btn('test','Bell','Test notification')}<button class="btn primary" type="submit">Save settings</button></div>
    </form><div class="panel settingsbody"><h2>Local data</h2>
    <p class="hint">${demo?'This offline demo stores sample monitors in this browser when local storage is available. No pages are fetched.':'Your URLs, CSS selectors, saved text and changes stay in this Chrome profile. Public checks send a request to the selected URL without cookies. Open tab checks read the loaded page without refreshing it.'} Exports include all saved text. Keep them private.</p>
    <div class="actions">${btn('export','Download','Export JSON')}${btn('clear','Trash2','Clear history','btn dangertext')}${demo?btn('reset','RotateCcw','Reset demo'):''}</div></div></div>`;
}
function edit(m,draft){
  const v=m||draft||{},editing=!!m;
  const title=editing?'Edit monitor':'New monitor';
  const address=esc(v.url||'');
  modal(title,`<form id="editor" class="body">
    ${editing?`<p class="hint">To watch a different section or change how it’s checked, create a separate monitor.</p>`:
    `<div class="note">${demo?'Try a sample monitor. Checks will simulate changes without visiting the URL.':draft?'Review the selected text and check method before granting site access.':'To select visually, go to the website and click Watchtower → Select section. Or enter a URL and unique CSS selector below.'}</div>`}
    <label class="field">Monitor name<input name="name" required maxlength="80" placeholder="e.g. Apartments in Berlin" value="${esc(v.name||'')}"></label>
    ${editing?'':`<label class="field">Page URL<input type="url" name="url" required maxlength="2048" placeholder="https://example.com/listings" value="${address}" ${draft?'readonly':''}></label>
    <label class="field">CSS selector<input name="selector" maxlength="512" required placeholder="#listings" value="${esc(v.selector||(demo?'#listings':''))}" ${draft?'readonly':''}></label>
    ${draft?`<div class="sample"><strong>Selected text</strong>${esc(v.value)}</div>`:''}
    <label class="field">Check method${select('mode',[['public','Public page · background request'],['tab','Open tab · live page text']],v.mode||'public','Check method')}</label>
    <p id="method" class="hint"></p>`}
    <div class="pair"><label class="field">Category${select('group',WT.groups,v.group||'Other','Category')}</label><label class="field">Frequency${freq(v.interval||s.settings.interval)}</label></div>
    ${sw('notify','Desktop alerts',v.notify??true,s.settings.desktop?'':'Desktop alerts are off in Settings.')}
    <div class="errorbox" role="alert" id="form-error" hidden></div></form>`,
    btn('close','','Cancel')+`<button class="btn primary" form="editor" type="submit">${editing?'Save changes':'Start monitoring'}</button>`);
  const form=$('#editor');
  if(!editing){
    const explain=()=>$('#method').textContent=form.elements.mode.value==='public'?'Checks the HTML without cookies or page scripts. The tab can be closed. Chrome must be running.':'Keep this exact page open. Watchtower reads its current text without refreshing. Use for live updates or signed-in pages.';
    form.elements.mode.onchange=explain;explain();
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    const input=Object.fromEntries(new FormData(form));input.notify=form.elements.notify.checked;
    const submit=dlg.querySelector('[type=submit]');
    const label=submit.textContent;
    try{
      submit.disabled=true;
      if(editing)await request('edit',{id:m.id,input});
      else{
        const values=WT.fields(input);
        try{document.createDocumentFragment().querySelector(values.selector)}catch{throw Error('Use a valid CSS selector.')}
        submit.textContent='Checking…';
        if(!demo&&!await chrome.permissions.request({origins:[WT.origin(values.url)]}))throw Error('Allow access to this site to start monitoring.');
        await request('add',{input:values,expected:draft?.value});
      }
      close();search='';filter='All statuses';
      await reload();toast(editing?'Monitor updated.':demo?'Sample monitor added.':'Monitoring started. The first snapshot is saved.');
    }catch(err){report(err)}
    finally{submit.disabled=false;submit.textContent=label}
  };
}
function details(m){
  if(!m){close();return}
  detailId=m.id;
  const next=WT.next(m), url=esc(m.url), other=demo?url:`<a target="_blank" rel="noopener noreferrer" href="${url}">${url}</a>`;
  const options=btn('edit','Pencil','Edit','btn small')+btn('pause',m.paused?'Play':'Pause',m.paused?'Resume':'Pause','btn small')+(m.paused?'':btn('check','RefreshCw',isBusy?'Checking…':'Check now','btn small primary',isBusy?'disabled':''));
  modal('Monitor details',`<div data-id="${m.id}"><div class="body">
    <div class="between"><div class="name">${nameCell(m)}</div>${status(m)}</div>
    ${m.error?`<div class="errorbox" role="status"><strong>${count(m.failures||1,'failed check')} in a row</strong>
        <p>${esc(m.error)}</p><p>${esc(WT.recovery(m))}</p>
        ${!m.paused&&m.error.startsWith('Site permission')?btn('grant','','Allow access','link'):''}</div>`:''}
    <div class="detailgrid"><div><span class="smallcap">Last successful check</span>${time(m.success)}</div><div><span class="smallcap">Next check</span>${m.paused?'Paused':demo?'Simulated on demand':next>Date.now()?time(next):'Due shortly'}</div>
    <div><span class="smallcap">Method</span>${m.mode==='public'?'Public page':'Open tab'} · ${cadence(m.interval)}</div>
    <div><span class="smallcap">Desktop alerts</span>${m.notify&&s.settings.desktop?'On':'Off'}</div>
    <div class="full"><span class="smallcap">Page URL</span>${other}</div><div class="full"><span class="smallcap">Selector</span><code>${esc(m.selector)}</code></div></div>
    <div class="sample"><strong>${m.error?'Last successful text':'Current text'}</strong>${esc(m.value)}</div><div class="actions">${options}${ib('delete','Trash2','Delete monitor')}</div>
    <div class="between"><h3>Change history</h3>${m.events.some(e=>!e.read)?btn('seenMonitor','CheckCheck','Mark all read','link'):''}</div>
    ${m.events.length?'':'<p class="hint">No changes saved for this monitor yet.</p>'}
    </div>${m.events.map(e=>entry(m,e,false)).join('')}</div>`,'',true);
}
function help(){
  const hints=demo?[
    ['Explore the demo','These are fictional snapshots. Check all simulates one change. Choose Check now on any active monitor to simulate a change there.'],
    ['Compare the text','Select a row or open Activity to compare before and after text. The bell filters unread changes.'],
    ['Use real websites','Extract the Chrome ZIP, open chrome://extensions, turn on Developer mode and choose Load unpacked. Select the folder containing manifest.json.'],
    ['Choose a section','On a website, click Watchtower → Select section, click some text, then Continue. Choose a method and allow access to that site.']
  ]:[
    ['Pick a section','Open the page, click Watchtower → Select section, then click some text. Widen includes the surrounding section. Press Esc to cancel.'],
    ['Choose a method','Public page checks server HTML without cookies. Open tab reads the current page without refreshing it. Keep the exact URL open for this mode.'],
    ['Review changes','Select a row for the current text and saved differences. The bell shows unread changes. Failed checks keep the last successful text.'],
    ['Know the limits','Chrome must be running and awake. Checks may be delayed. Choose sections without private data, frequently changing counters or forms. Only monitor pages you are allowed to check.']
  ];
  modal(demo?'Watchtower demo':'How Watchtower works',`<div class="body">${hints.map(([title,desc],i)=>`<div class="helpstep"><span class="mark">${i+1}</span><div><h3>${title}</h3><p class="hint">${desc}</p></div></div>`).join('')}</div>`,btn('close','','Got it','btn primary'));
}
function confirmAction(action,m){
  const [title,desc,label]={
    delete:['Delete monitor?',`This permanently removes “${m?.name}” and its saved changes from this device.`,'Delete monitor'],
    reset:['Reset demo?','Restore the original samples and discard your changes in this demo.','Reset demo'],
    clear:['Clear change history?','All saved comparisons will be removed. Current snapshots and schedules will stay in place.','Clear history']
  }[action];
  modal(title,`<div class="body"><p>${esc(desc)}</p></div>`,btn('close','','Cancel')+btn('confirm','',label,'btn danger',`data-command="${action}" data-id="${m?.id||''}"`));
}
function showMenu(button,m){
  if(!menu.hidden&&openedBy===button){hideMenu();return}
  hideMenu();openedBy=button;button.setAttribute('aria-expanded','true');
  menu.dataset.id=m.id;
  menu.innerHTML=btn('detail','Eye','View details','')+(m.paused?'':btn('check','RefreshCw','Check now',''))+btn('edit','Pencil','Edit monitor','')+(demo?'':btn('open','ArrowUpRight','Open page',''))+btn('delete','Trash2','Delete monitor','dangertext');
  menu.hidden=false;
  const r=button.getBoundingClientRect();
  menu.style.left=Math.max(6,r.right-menu.offsetWidth)+'px';
  menu.style.top=(r.bottom+menu.offsetHeight+12>innerHeight?Math.max(4,r.top-menu.offsetHeight-5):r.bottom+5)+'px';
  menu.firstChild.focus();
}
async function reload(){
  s=await request('state');
  render();
  if(dlg.open&&detailId)details(find(detailId));
}
function navigate(name,unread=false){
  close();search='';filter='All statuses';logFilter=unread?'Unread':'All changes';logGroup='';logDays='0';tab=name;
  render();window.scrollTo(0,0);
}
async function check(m,failedOnly=false){
  if(isBusy)return;
  isBusy=true;
  const view=detailId;
  if(view)details(m);else render();
  let result;
  try{result=m?await request('check',{id:m.id}):await request(failedOnly?'retry':'all')}
  finally{isBusy=false;await reload()}
  if(m&&view&&dlg.open){
    if(!result.error&&detailId===view){
      const label=document.createElement('p');label.className='note';label.textContent=result.skipped?'Check skipped because the monitor changed.':
        (result.recovered?'Monitoring recovered. ':'')+(result.changed?'Change detected. Compare the text below.':'Check complete. No text changes.')+
        (result.alertFailed?' Desktop notification unavailable.':'');
      dlg.querySelector('.body').prepend(label);
    }
    return;
  }
  let message=m?(result.error||(result.skipped?'Monitor paused.':result.changed?'Change detected. Open Activity to compare.':'No text changes.')):`Checked ${count(result.count,'monitor')} · ${count(result.changes,'change')}${result.errors?' · '+result.errors+' failed':''}`;
  if(result.recovered)message+=m?' Monitoring recovered.':' · '+result.recovered+' recovered';
  if(result.alertFailed)message+=' Desktop notification unavailable.';
  toast((demo?'Demo · ':'')+message,!!result.error);
}
function exportData(){
  const data=JSON.stringify({version:1,demo,exportedAt:new Date().toISOString(),...s},null,2);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download='Watchtower-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
async function act(button){
  const action=button.dataset.act,id=button.closest('[data-id]')?.dataset.id,m=find(id);
  if(action!=='menu')hideMenu();
  switch(action){
    case 'menu':return showMenu(button,m);
    case 'home':return navigate('Monitors');
    case 'nav':return navigate(button.dataset.to);
    case 'alerts':return navigate('Activity',WT.unread(s)>0);
    case 'close':return close();
    case 'help':return help();
    case 'add':return edit();
    case 'edit':return edit(m);
    case 'open':return window.open(m.url,'_blank','noopener,noreferrer');
    case 'detail':return details(m);
    case 'stat':
      filter=filter===button.dataset.value?'All statuses':button.dataset.value;
      search='';render();$('[data-act=stat][data-value="'+button.dataset.value+'"]').focus();return;
    case 'resetLog':navigate('Activity');$('#search').focus();return;
    case 'retry':return check(null,true);
    case 'errors':search='';filter='Needs attention';return render();
    case 'clearFilters':search='';filter='All statuses';return render();
    case 'pause':await request('pause',{id,paused:!m.paused});await reload();if(!dlg.open)toast(m.paused?'Monitor resumed.':'Monitor paused.');return;
    case 'grant':
      if(!await chrome.permissions.request({origins:[WT.origin(m.url)]}))throw Error('Permission was declined.');
      return check(m);
    case 'all':return check();
    case 'check':return check(m);
    case 'seenAll':
      await request('read',{events:JSON.parse(button.dataset.events)});return reload();
    case 'seen':case 'seenMonitor':
      await request('read',{id,event:button.dataset.event});return reload();
    case 'delete':case 'reset':case 'clear':return confirmAction(action,m);
    case 'confirm':await request(button.dataset.command,{id});close();await reload();toast('Local data updated.');return;
    case 'export':return exportData();
    case 'test':await request('test');toast(demo?'Demo · Sample section changed.':'Test notification requested. Check Chrome and system notification settings.');return;
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-act]');
  if(button)act(button).catch(report);
  else if(!menu.contains(e.target))hideMenu();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){hideMenu();openedBy.focus()}});
document.addEventListener('focusin',e=>{if(!menu.hidden&&!menu.contains(e.target)&&e.target!==openedBy)hideMenu()});
window.addEventListener('scroll',hideMenu);window.addEventListener('resize',hideMenu);
dlg.addEventListener('cancel',()=>detailId='');
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
main.addEventListener('input',e=>{if(e.target.id==='search'){search=e.target.value;$('#results').innerHTML=tab==='Activity'?logs():rows()}});
main.addEventListener('change',e=>{
  const {name,value}=e.target;
  if(name==='filter'){
    filter=value;
    for(const button of main.querySelectorAll('[data-act=stat]'))button.setAttribute('aria-pressed',String(filter===button.dataset.value));
  }
  else if(name==='sort')sort=value;
  else if(name==='logFilter')logFilter=value;
  else if(name==='logDays')logDays=value;
  else if(name==='logGroup')logGroup=value;
  else return;
  $('#results').innerHTML=tab==='Activity'?logs():rows();
});
main.addEventListener('submit',async e=>{
  if(e.target.id!=='settings')return;
  e.preventDefault();
  const input=Object.fromEntries(new FormData(e.target));
  try{
    await request('settings',{input});
    await reload();toast('Settings saved.');
  }catch(err){report(err)}
});
async function init(){
  const hash=location.hash.slice(1);
  const createFromSite=hash==="new";
  if(hash==='settings')tab='Settings';
  if(hash==='activity')tab='Activity';
  await reload();
  if(!demo){
    if(createFromSite){history.replaceState(null,"",location.pathname);edit()}
    if(hash.startsWith('draft-')){
      history.replaceState(null,'',location.pathname);
      edit(null,await request('draft',{key:hash}));
    }else if(hash.startsWith('monitor-'))details(find(hash.slice(8)));
    chrome.storage.onChanged.addListener((changes,area)=>{
      if(area==='local'&&changes.workspace&&!isBusy&&!dlg.open&&tab!=='Settings'&&!main.contains(document.activeElement))reload().catch(report);
    });
    window.addEventListener('focus',()=>{if(!dlg.open&&tab!=='Settings'&&!isBusy)reload().catch(report)});
  }
  setInterval(()=>{
    if(tab==='Monitors'&&!dlg.open&&!document.hidden&&menu.hidden&&!main.contains(document.activeElement)&&!isBusy)reload().catch(report);
  },60000);
}
init().catch(report);
