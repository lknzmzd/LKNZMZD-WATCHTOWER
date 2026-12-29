'use strict';
importScripts('core.js');
const root=chrome.runtime.getURL('');
const uid=()=>crypto.randomUUID();
const load=async()=> (await chrome.storage.local.get('workspace')).workspace||WT.defaults();
let tail=Promise.resolve(), creating;
const inProgress=new Map();
async function badge(s){
  const n=WT.unread(s);
  await chrome.action.setBadgeBackgroundColor({color:'#007969'});
  await chrome.action.setBadgeText({text:s.settings.badge&&n?String(n):''});
}
// Serialize read-modify-write cycles, never hold the lock during network checks.
function commit(edit){
  const step=tail.then(async()=>{
    const s=await load(), result=await edit(s);
    await chrome.storage.local.set({workspace:s});
    await badge(s).catch(()=>{});
    return result;
  });
  tail=step.catch(()=>{});
  return step;
}
async function configure(){
  await chrome.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
  if(!await chrome.alarms.get('watchtower')) await chrome.alarms.create('watchtower',{periodInMinutes:1});
  await badge(await load());
}
async function parser(){
  if(!creating) creating=(async()=>{
    const contexts=await chrome.runtime.getContexts({contextTypes:['OFFSCREEN_DOCUMENT'],documentUrls:[root+'parse.html']});
    if(!contexts.length) await chrome.offscreen.createDocument({url:'parse.html',reasons:['DOM_PARSER'],justification:'Extract selected text from downloaded HTML without running page scripts.'});
  })().finally(()=>creating=null);
  await creating;
}
async function download(url){
  const signal=AbortSignal.timeout(18000);
  let r;
  try { r=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal}) }
  catch{throw Error('Page unavailable, redirected or timed out. Use the final page URL or Open tab mode.')}
  if(!r.ok) throw Error('HTTP '+r.status+'. Unable to read the selected page.');
  const content=r.headers.get('content-type')||'';
  if(!/^text\/html\b/i.test(content)||!r.body) throw Error('This URL did not return an HTML page.');
  let decoder;
  try{ decoder=new TextDecoder(/charset=[\s"']*([a-z0-9._-]+)/i.exec(content)?.[1]||'utf-8') }
  catch {decoder=new TextDecoder()}
  const source=r.body.getReader();
  let total=0,html='';
  while(true){
    const part=await source.read();
    if(part.done) break;
    total+=part.value.byteLength;
    if(total>3*1024*1024){await source.cancel();throw Error('Page exceeds 3 MB. Try Open tab mode.')}
    html+=decoder.decode(part.value,{stream:true});
  }
  return html+decoder.decode();
}
async function read(m){
  if(!await chrome.permissions.contains({origins:[WT.origin(m.url)]})) throw Error('Site permission missing. Open this monitor and allow access again.');
  let result;
  if(m.mode==='tab'){
    const tabs=await chrome.tabs.query({url:WT.origin(m.url)});
    const tab=tabs.find(t=>t.url===m.url&&!t.discarded&&t.status==='complete');
    if(!tab) throw Error('Waiting for this exact page to be open and loaded in Chrome.');
    const target={tabId:tab.id};
    await chrome.scripting.executeScript({target,files:['read.js']});
    const [frame]=await chrome.scripting.executeScript({target,func:(url,selector)=>{
      if(location.href!==url) return {error:'The page changed while checking.'};
      try{return {text:globalThis.watchtowerExtract(document,selector)}}catch(e){return {error:e.message}}
    },args:[m.url,m.selector]});
    result=frame?.result;
  } else {
    const html=await download(m.url);
    await parser();
    result=await chrome.runtime.sendMessage({target:'parser',html,selector:m.selector});
  }
  if(!result||result.error) throw Error(result?.error||'No section returned. Try selecting it again.');
  return WT.sample(result.text);
}
async function notify(id,name){
  await chrome.notifications.create(id,{type:'basic',iconUrl:root+'icons/128.png',title:'Watchtower • Change detected',message:name+' changed. Open Watchtower to compare the text.',priority:0});
}
async function run(id,scheduled,failedOnly){
  const m=(await load()).monitors.find(x=>x.id===id);
  if(!m||m.paused||(failedOnly&&!m.error)||(scheduled&&WT.next(m)>Date.now()))return {skipped:true};
  let text,error;
  try{text=await read(m)} catch(e){error=e.message||'Unable to check this page.'}
  const result=await commit(s=>{
    const current=s.monitors.find(x=>x.id===id);
    if(!current||current.paused||current.revision!==m.revision) return {skipped:true};
    const recovered=!!current.error&&!error;
    const changed=WT.update(current,text,error,Date.now(),s.settings.keep,uid());
    return {changed,error,recovered,alert:changed&&current.notify&&s.settings.desktop};
  });
  if(result.alert) {
    try{await notify(id,m.name)}catch{result.alertFailed=true}
  }
  return result;
}
function check(id,scheduled=false,failedOnly=false){
  if(!inProgress.has(id))inProgress.set(id,run(id,scheduled,failedOnly).finally(()=>inProgress.delete(id)));
  return inProgress.get(id);
}
async function batch(scheduled,failedOnly=false){
  const list=(await load()).monitors.filter(m=>!m.paused&&(!failedOnly||m.error)&&(!scheduled||WT.next(m)<=Date.now()));
  const results=[];
  async function lane(){
    while(list.length)results.push(await check(list.shift().id,scheduled,failedOnly));
  }
  await Promise.all([lane(),lane(),lane()]);
  return {count:results.filter(x=>!x.skipped).length,changes:results.filter(x=>x.changed).length,
    recovered:results.filter(x=>x.recovered).length,errors:results.filter(x=>x.error).length,alertFailed:results.some(x=>x.alertFailed)};
}
async function dashboard(hash=''){await chrome.tabs.create({url:root+'index.html'+hash})}
const webId='wt-companion';
const pairedOrigin=async()=> (await chrome.storage.local.get('companion')).companion||'';
function webOrigin(url){
  const u=new URL(WT.url(url));
  if(u.protocol!=='https:'||u.port)throw Error('Pair an HTTPS website on the standard port.');
  return u.origin;
}
async function setWebsite(q){
  const origin=webOrigin(q.origin);
  const target={tabId:q.tabId};
  const tab=await chrome.tabs.get(q.tabId);
  if(!tab.active||webOrigin(tab.url)!==origin)throw Error('Reopen the popup on the Watchtower website.');
  const old=await pairedOrigin();
  const existing=(await chrome.scripting.getRegisteredContentScripts({ids:[webId]})).length;
  if(q.action==='unlink'){
    if(old!==origin)throw Error('This website is not connected.');
    await chrome.storage.local.remove('companion');
    if(existing)await chrome.scripting.unregisterContentScripts({ids:[webId]});
    await chrome.scripting.executeScript({target,func:()=>{globalThis.watchtowerWebsiteStop?.()}}).catch(()=>{});
  }else{
    const pattern=WT.origin(origin);
    if(!await chrome.permissions.contains({origins:[pattern]}))throw Error('Allow access to this website in Chrome.');
    const config={id:webId,matches:[pattern],js:['website.js'],runAt:'document_idle',allFrames:false,persistAcrossSessions:true};
    if(existing)await chrome.scripting.updateContentScripts([config]);
    else await chrome.scripting.registerContentScripts([config]);
    await chrome.storage.local.set({companion:origin});
    await chrome.scripting.executeScript({target,files:['website.js']});
  }
  if(old&&(q.action==='unlink'||old!==origin))await releaseUnusedSite(await load(),old);
}
async function website(q,sender){
  if(!sender.tab||sender.frameId!==0||webOrigin(sender.url)!==await pairedOrigin())throw Error('This website is not connected.');
  if(!await chrome.permissions.contains({origins:[WT.origin(sender.url)]}))throw Error('Site access was revoked.');
  const commands=new Map([['dashboard',''],['activity','#activity'],['settings','#settings'],['new','#new']]);
  if(q.command==='probe')return {ok:true};
  if(!commands.has(q.command))throw Error('Unsupported website action.');
  await dashboard(commands.get(q.command));
  return {ok:true};
}
async function releaseUnusedSite(s,url){
  const pattern=WT.origin(url);
  const paired=await pairedOrigin();
  if(paired&&WT.origin(paired)===pattern)return;
  if(!s.monitors.some(m=>WT.origin(m.url)===pattern))await chrome.permissions.remove({origins:[pattern]}).catch(()=>{});
}
async function handle(q,sender){
  if(sender.id!==chrome.runtime.id) throw Error('Unknown sender.');
  if(q.action==='website')return website(q,sender);
  if(q.action==='picked'&&sender.tab&&sender.frameId===0){
    const url=WT.url(sender.url);
    if(url!==q.url)throw Error('The page changed. Pick the section again.');
    const key='draft-'+uid();
    const draft={name:(sender.tab.title||new URL(url).hostname).slice(0,80),url,selector:String(q.selector).slice(0,512),value:WT.sample(q.text),time:Date.now()};
    await chrome.storage.session.set({[key]:draft});
    await dashboard('#'+key);
    return;
  }
  if(![root+'index.html',root+'popup.html'].includes(sender.url?.split('#')[0].split('?')[0]))throw Error('Open Watchtower to manage monitors.');
  switch(q.action){
    case 'state':return load();
    case 'companion':return pairedOrigin();
    case 'link':case 'unlink':
      if(sender.url?.split('#')[0]!==root+'popup.html')throw Error('Open the popup to connect a website.');
      return setWebsite(q);
    case 'draft':{
      if(!/^draft-[0-9a-f-]{36}$/.test(q.key))throw Error('Invalid selection.');
      const item=(await chrome.storage.session.get(q.key))[q.key];
      await chrome.storage.session.remove(q.key);
      if(!item||Date.now()-item.time>600000)throw Error('Selection expired. Pick the section again.');
      return item;
    }
    case 'add':{
      const data=WT.fields(q.input);
      try{
        const text=await read(data);
        if(q.expected && text!==q.expected) throw Error('The checked text differs from your selection. Try Open tab mode or pick the section again.');
        const monitor=WT.make(data,text,uid());
        await commit(s=>{WT.mutate(s,{action:'add',monitor})});
        return monitor.id;
      }catch(error){
        await commit(s=>releaseUnusedSite(s,data.url)).catch(()=>{});
        throw error;
      }
    }
    case 'check':return check(q.id);
    case 'all':return batch(false);
    case 'retry':return batch(false,true);
    case 'test':return notify('test','Sample section');
    case 'edit':case 'pause':case 'clear':case 'read':case 'settings':case 'delete':
      return commit(async s=>{
        const old=s.monitors.find(m=>m.id===q.id);
        WT.mutate(s,q);
        if(q.action==='delete'&&old) {
          await chrome.notifications.clear(q.id).catch(()=>{});
          await releaseUnusedSite(s,old.url);
        }
      });
    default:throw Error('Unknown request.');
  }
}
chrome.runtime.onMessage.addListener((q,sender,answer)=>{
  if(q.target==='parser') return;
  handle(q,sender).then(data=>answer({data}),e=>answer({error:e.message}));
  return true;
});
chrome.notifications.onClicked.addListener(id=>{chrome.notifications.clear(id);dashboard(id==='test'?'#settings':'#monitor-'+id)});
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='watchtower')batch(true).catch(console.error)});
chrome.runtime.onStartup.addListener(()=>{configure().then(()=>batch(true)).catch(console.error)});
chrome.runtime.onInstalled.addListener(()=>configure().catch(console.error));
configure().catch(console.error);
