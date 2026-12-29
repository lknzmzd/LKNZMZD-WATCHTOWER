const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const root='chrome-extension://watchtower/';
const script=name=>fs.readFileSync(__dirname+'/../extension/'+name,'utf8');
const useEvent=()=>({addListener(fn){this.fn=fn}});
function storage(){
  const data={};
  return {data,setAccessLevel:async()=>{},get:async k=>({[k]:structuredClone(data[k])}),set:async values=>Object.assign(data,structuredClone(values)),remove:async k=>delete data[k]};
}
function setup(){
  const h={url:'https://demo.example/shop',text:'Stock 1',granted:true,status:200,notifications:[],badge:'',requests:[],tabs:[],opened:[]};
  const chrome=h.chrome={
    runtime:{getURL:name=>root+name,id:'watchtower',getContexts:async()=>[],onMessage:useEvent(),onStartup:useEvent(),onInstalled:useEvent(),sendMessage:async q=>({text:q.html})},
    notifications:{onClicked:useEvent(),create:async(id,data)=>h.notifications.push({id,data}),clear:async()=>true},
    storage:{local:storage(),session:storage()},
    alarms:{get:async()=>h.alarm,create:async(name,props)=>h.alarm={name,...props},onAlarm:useEvent()},
    action:{setBadgeText:async({text})=>{h.badge=text},setBadgeBackgroundColor:async()=>{}},
    permissions:{contains:async()=>h.granted,remove:async()=>{h.granted=false}},
    tabs:{create:async({url})=>h.opened.push(url),query:async()=>h.tabs},
    scripting:{executeScript:async q=>q.func?[{result:{text:h.text}}]:[]},
    offscreen:{createDocument:async()=>{}}
  };
  const ctx=vm.createContext({console,URL,TextEncoder,TextDecoder,AbortSignal,crypto,chrome,
    fetch:async(url,options)=>{
      h.requests.push({url,options});if(h.wait)await h.wait;
      return new Response(h.text,{status:h.status,headers:{'Content-Type':'text/html'}});
    }
  });
  ctx.importScripts=file=>vm.runInContext(script(file),ctx);
  vm.runInContext(script('worker.js'),ctx);
  h.call=async(q,sender={url:root+'index.html',id:'watchtower'})=>{
    const r=await new Promise(resolve=>chrome.runtime.onMessage.fn(q,sender,resolve));
    if(r.error)throw Error(r.error);return r.data;
  };
  h.add=(partial={})=>h.call({action:'add',input:{url:h.url,name:'Shop',selector:'#stock',group:'Shopping',notify:true,interval:5,mode:'public',...partial}});
  h.monitor=()=>chrome.storage.local.data.workspace.monitors[0];
  h.due=()=>vm.runInContext('batch(true)',ctx);
  return h;
}
test('Public baseline, alarm schedule, change notification, badge and click routing',async()=>{
  const h=setup(),id=await h.add();
  assert.equal(h.alarm.periodInMinutes,1);assert.equal(h.requests.length,1);assert.equal(h.requests[0].options.credentials,'omit');assert.equal(h.requests[0].options.redirect,'error');
  await h.due();assert.equal(h.requests.length,1);
  h.monitor().checked=0;h.text='Stock 2';
  await h.due();assert.equal(h.notifications.length,1);assert.equal(h.badge,'1');assert.equal(h.monitor().events[0].before,'Stock 1');
  assert.equal(h.notifications[0].data.message.includes('Stock 2'),false);
  h.chrome.notifications.onClicked.fn(id);
  assert.equal(h.opened[0],root+'index.html#monitor-'+id);
  await h.call({action:'check',id});assert.equal(h.notifications.length,1);
  await h.call({action:'read',id});assert.equal(h.badge,'');
});
test('No calls while paused, no false changes on HTTP or permission errors, no muted notifications',async()=>{
  const h=setup(),id=await h.add();
  await h.call({action:'pause',id,paused:true});
  await h.call({action:'all'});assert.equal(h.requests.length,1);
  await h.call({action:'pause',id,paused:false});h.status=429;
  await h.call({action:'check',id});assert.match(h.monitor().error,/429/);assert.equal(h.monitor().value,'Stock 1');
  h.granted=false;await h.call({action:'check',id});assert.match(h.monitor().error,/permission/);assert.equal(h.notifications.length,0);
  h.granted=true;h.status=200;h.text='Stock 3';
  await h.call({action:'settings',input:{keep:6,badge:false,desktop:false,interval:60}});
  await h.call({action:'check',id});assert.equal(h.monitor().events.length,1);assert.equal(h.notifications.length,0);assert.equal(h.badge,'');
});
test('An in-flight check cannot recreate a deleted monitor or send stale alerts',async()=>{
  const h=setup(),id=await h.add();
  let resolve;h.wait=new Promise(done=>resolve=done);h.text='Stock 0';
  const p=h.call({action:'check',id}),same=h.call({action:'check',id});
  await new Promise(r=>setImmediate(r));assert.equal(h.requests.length,2);
  await h.call({action:'delete',id});resolve();await Promise.all([p,same]);
  assert.equal(h.monitor(),undefined);assert.equal(h.notifications.length,0);assert.equal(h.granted,false);
});
test('Rendered checks require the exact loaded tab and never fetch',async()=>{
  const h=setup();h.tabs=[{url:h.url+'?else',id:1,status:'complete'}];
  await assert.rejects(h.add({mode:'tab'}),/Waiting/);
  assert.equal(h.granted,false);h.granted=true;
  h.tabs[0].url=h.url;const id=await h.add({mode:'tab'});
  h.text='Stock 9';await h.call({action:'check',id});assert.equal(h.notifications.length,1);
  h.tabs=[];await h.call({action:'check',id});assert.match(h.monitor().error,/Waiting/);assert.equal(h.requests.length,0);
});
test('Sender checks and one-time selection transfer',async()=>{
  const h=setup(),sender={id:'watchtower',url:h.url,frameId:0,tab:{title:'Shop'}};
  await assert.rejects(h.call({action:'state'},sender),/Watchtower/);
  await assert.rejects(h.call({action:'picked',url:'https://other.example'},sender),/page changed/);
  await h.call({action:'picked',url:h.url,selector:'#price',text:'€10'},sender);
  const key=h.opened[0].split('#')[1];
  assert.equal((await h.call({action:'draft',key})).value,'€10');
  await assert.rejects(h.call({action:'draft',key}),/expired/);
});
test('Companion accepts trusted screen shortcuts, rejects data reads, frames and other origins, and disconnects',async()=>{
  const h=setup(),origin='https://watchtower.example',web={url:origin+'/',frameId:0,tab:{id:100},id:'watchtower'};
  const popup={url:root+'popup.html',id:'watchtower'};
  const q={action:'link',origin,tabId:100};
  const link=command=>({action:'website',command});
  const registered=[];
  Object.assign(h.chrome.scripting,{
    getRegisteredContentScripts:async()=>registered,
    registerContentScripts:async scripts=>registered.push(...scripts),
    unregisterContentScripts:async()=>{registered.length=0}
  });
  h.chrome.tabs.get=async()=>({url:origin+'/',active:true});
  await assert.rejects(h.call(link('dashboard'),web),/not connected/);
  await assert.rejects(h.call(q,web),/manage monitors/);
  await assert.rejects(h.call({...q,origin:'http://watchtower.example'},popup),/HTTPS/);
  await h.call(q,popup);
  assert.equal(registered[0].matches[0],origin+'/*');
  assert.equal((await h.call(link('probe'),web)).ok,true);
  for(const command of ['dashboard','new','activity','settings'])await h.call(link(command),web);
  assert.deepEqual(h.opened,['','#new','#activity','#settings'].map(hash=>root+'index.html'+hash));
  for(const command of ['state','all','check','add','delete','read','export','__proto__'])await assert.rejects(h.call(link(command),web),/Unsupported/);
  for(const sender of [{...web,frameId:1},{...web,url:origin+'.bad.test/'}])await assert.rejects(h.call(link('new'),sender),/not connected/);
  h.granted=false;
  await assert.rejects(h.call(link('activity'),web),/revoked/);
  h.granted=true;
  const id=await h.add({url:origin+'/stock'});
  await h.call({action:'delete',id});
  assert.equal(h.granted,true,'site permission still needed while paired');
  await h.call({...q,action:'unlink'},popup);
  assert.equal(h.granted,false);assert.equal(registered.length,0);
  await assert.rejects(h.call(link('dashboard'),web),/not connected/);
});
test('Retry only active failures, deduplicate concurrent requests and restore normal timing',async()=>{
  const h=setup(),id=await h.add(),paused=await h.add({selector:'#paused'});
  await h.add({selector:'#healthy'});
  h.status=503;
  for(const target of [id,id,paused])await h.call({action:'check',id:target});
  await h.call({action:'pause',id:paused,paused:true});
  const get=key=>h.chrome.storage.local.data.workspace.monitors.find(m=>m.id===key);
  assert.equal(get(id).failures,2);
  assert.equal(get(id).value,'Stock 1');
  const start=h.requests.length;
  h.status=200;h.text='Stock 4';
  const [result]=await Promise.all([h.call({action:'retry'}),h.call({action:'retry'})]);
  assert.equal(result.count,1);assert.equal(result.recovered,1);assert.equal(result.changes,1);
  assert.equal(h.requests.length,start+1);assert.equal(h.notifications.length,1);
  assert.equal(get(id).failures,0);assert.equal(get(id).events[0].before,'Stock 1');
  assert.equal(get(paused).value,'Stock 1');assert.equal(get(paused).failures,1);
  assert.equal((await h.call({action:'retry'})).count,0);
  assert.equal(h.requests.length,start+1);
});
test('Retry respects a revoked grant and recovery without a change sends no alert',async()=>{
  const h=setup(),id=await h.add();
  h.granted=false;
  await h.call({action:'check',id});
  assert.equal((await h.call({action:'retry'})).errors,1);
  assert.equal(h.requests.length,1);
  h.granted=true;
  const result=await h.call({action:'retry'});
  assert.equal(result.recovered,1);assert.equal(result.changes,0);
  assert.equal(h.monitor().error,'');assert.equal(h.notifications.length,0);
  await assert.rejects(h.call({action:'website',command:'retry'},{id:'watchtower',tab:{},frameId:0,url:h.url}),/not connected/);
});
