const {test}=require('node:test');
const assert=require('node:assert/strict');
const WT=require('../extension/core.js');
const input={url:'https://test.example:8080/berlin?a=2#q',selector:'#result',mode:'public',interval:5,group:'Housing',name:'Berlin',notify:true};
const make=()=>WT.make(input,'Old text','m',1000);
test('Narrow origin permission and strict input validation',()=>{
  assert.equal(WT.origin(input.url),'https://test.example/*');
  assert.equal(WT.url(input.url),input.url);
  for(const url of ['data:text/html,test','file:///file','chrome://version','http://name:secret@example.org','javascript:alert(0)'])assert.throws(()=>WT.url(url));
  for(const changes of [{selector:''},{interval:4},{mode:'other'},{group:'XXX'},{name:'  '}])assert.throws(()=>WT.fields({...input,...changes}));
});
test('Normalize whitespace and handle multilingual text',()=>{
  assert.equal(WT.sample('   Mənzil \n  1 200  € '),'Mənzil 1 200 €');
  assert.throws(()=>WT.sample('   '));
  assert.throws(()=>WT.sample('€'.repeat(2100)));
  const m=make();
  assert.equal(WT.update(m,' Old   text ',null,2000,12,'e'),false);
  assert.equal(m.events.length,0);
});
test('Errors keep baseline and back off. Recovery compares the last good text.',()=>{
  const m=make();
  for(let i=0;i<4;i++)WT.update(m,null,'HTTP 500',2000,12,'e');
  assert.equal(m.value,'Old text');assert.equal(m.success,1000);assert.equal(m.events.length,0);
  assert.equal(WT.next(m),2000+40*60000);
  assert.ok(WT.update(m,'New text',null,3000,12,'e'));
  assert.equal(m.events[0].before,'Old text');assert.equal(m.failures,0);assert.equal(m.error,'');
  assert.equal(WT.next(m),303000);
});
test('Changes retain both snapshots, deduplicate, limit history, and respect read tracking',()=>{
  const m=make(),s=WT.defaults();
  WT.mutate(s,{action:'add',monitor:m});
  assert.throws(()=>WT.mutate(s,{action:'add',monitor:make()}));
  for(let i=0;i<19;i++){WT.update(m,'value '+i,null,2000+i,12,String(i));assert.equal(WT.update(m,m.value,null,3000+i,12,'duplicate'),false)}
  assert.equal(WT.unread(s),12);
  WT.mutate(s,{action:'read',id:'m',event:'17'});assert.equal(WT.unread(s),11);
  WT.mutate(s,{action:'settings',input:{...s.settings,keep:3}});assert.equal(m.events.length,3);assert.equal(WT.unread(s),2);
  WT.mutate(s,{action:'read'});assert.equal(WT.unread(s),0);
  WT.mutate(s,{action:'clear'});assert.equal(m.value,'value 18');assert.deepEqual(m.events,[]);
});
test('Pause, editing and deletion preserve invariants',()=>{
  const m=make(),s={monitors:[m]};
  WT.mutate(s,{action:'pause',id:'m',paused:true});
  assert.ok(m.paused);assert.equal(m.revision,1);
  WT.mutate(s,{action:'edit',id:'m',input:{...input,url:'https://a.com',name:'Munich',selector:'body'}});
  assert.equal(m.url,input.url);assert.equal(m.selector,input.selector);assert.equal(m.name,'Munich');assert.equal(m.revision,2);
  WT.mutate(s,{action:'delete',id:'m'});assert.equal(s.monitors.length,0);
});
test('Localized before and after differences include deletions and insertions',()=>{
  assert.deepEqual(WT.delta('Only 4 open roles','Only 6 open roles'),[['Only','4','open roles'],['Only','6','open roles']]);
  assert.deepEqual(WT.delta('The flat is available','The flat is now available')[1],['The flat is','now','available']);
  assert.deepEqual(WT.delta('a b c','a c')[0],['a','b','c']);
});
test('Activity combines text, category, read status and rolling time limits without changing history',()=>{
  const m=make(),now=10*86400000;
  WT.update(m,'New text',null,now-86400000,12,'a');
  WT.update(m,'Final text',null,now,12,'b');
  const other=WT.make({...input,group:'Other',name:'Another'},'Old text','x',now-2000);
  WT.update(other,'New text',null,now-1000,12,'c');
  const s={monitors:[m,other]};
  const ids=q=>WT.activity(s.monitors,q,now).map(({e})=>e.id);
  assert.deepEqual(ids({}),['b','c','a']);
  assert.deepEqual(ids({search:' OLD TEXT ',state:'Unread',group:'Housing',days:1}),['a']);
  assert.deepEqual(ids({search:'final'}),['b']);
  assert.deepEqual(ids({search:'test.example',group:'Other'}),['c']);
  assert.deepEqual(WT.activity([m],{days:1},now+1).map(({e})=>e.id),['b']);
  const shown=ids({search:'old',group:'Housing'});
  WT.update(m,'Just arrived',null,now+1,12,'d');
  WT.mutate(s,{action:'read',events:shown});
  WT.mutate(s,{action:'read',events:[]});
  assert.deepEqual(ids({state:'Read'}),['a']);
  assert.deepEqual(ids({state:'Unread'}),['d','b','c']);
  assert.throws(()=>WT.mutate(s,{action:'read',events:'x'}));
  assert.equal(WT.unread(s),3);
});
test('Recovery guidance distinguishes permissions, throttling, missing tabs and stale selectors',()=>{
  const m=make();
  assert.equal(WT.recovery(m),'');
  for(const [error,action] of [['Site permission missing',/Allow access/],['HTTP 429.',/interval/],
    ['HTTP 403.',/Open tab/],['Waiting for this exact page',/saved URL/],['Section missing',/selector/],
    ['HTTP 503.',/server/],['Timeout',/last successful/]]){
    assert.match(WT.recovery({...m,error}),action);
    assert.match(WT.recovery({...m,error,paused:true}),/Resume/);
  }
});
