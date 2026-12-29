const el=id=>document.getElementById(id);
function openWorkspace(hash=''){
  chrome.tabs.create({url:chrome.runtime.getURL('index.html'+hash)}).then(()=>window.close());
}
el('settings').innerHTML=icon('Settings',19);
el('pick').innerHTML=icon('MousePointerClick')+'Select section';
el('dashboard').innerHTML='Open dashboard'+icon('ArrowUpRight',16);
el('settings').onclick=()=>openWorkspace('#settings');
el('dashboard').onclick=()=>openWorkspace();
function error(message){el('error').hidden=false;el('error').textContent=message}
(async()=>{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(/^https?:\/\//i.test(tab?.url)&&new URL(tab.url).hostname!=='chromewebstore.google.com'){
    el('site').textContent=new URL(tab.url).hostname;
    el('pick').disabled=false;
    el('pick').onclick=async()=>{
      try{
        await chrome.scripting.executeScript({target:{tabId:tab.id},files:['read.js','picker.js']});
        window.close();
      }catch{error('This page cannot be selected. Reload a regular website and try again.')}
    };
  }else{
    el('site').textContent='Open a website to get started';
    el('instruction').textContent='Selection works on regular HTTP and HTTPS pages.';
  }
  const {data:s}=await chrome.runtime.sendMessage({action:'state'});
  const n=s.monitors.filter(m=>!m.paused&&!m.error).length;
  el('active').textContent=n+' active';
  const u=WT.unread(s), issues=s.monitors.filter(m=>!m.paused&&m.error).length;
  el('changes').textContent=u+' unread'+(issues?' · '+issues+' errors':'');
})().catch(err=>error(err.message));

async function companion(tab){
  const origin=new URL(tab.url).origin;
  if(!origin.startsWith('https://')||new URL(tab.url).port)return;
  const [page]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>!!document.querySelector('meta[name="watchtower-companion"][content="1"]')});
  if(!page?.result)return;
  const {data:paired}=await chrome.runtime.sendMessage({action:'companion'});
  const connected=paired===origin&&await chrome.permissions.contains({origins:[WT.origin(origin)]});
  el('pairing').hidden=false;
  el('pairinfo').textContent=connected?'Website connected to this Chrome profile.':'Only connect a site you trust. Allow '+origin+' to open Watchtower screens.'+(paired&&paired!==origin?' This replaces '+paired+'.':'');
  el('pair').textContent=connected?'Disconnect website':'Connect this website';
  el('pair').onclick=async()=>{
    el('pair').disabled=true;
    try{
      if(!connected&&!await chrome.permissions.request({origins:[WT.origin(origin)]}))throw Error('Site permission was declined.');
      const reply=await chrome.runtime.sendMessage({action:connected?'unlink':'link',origin,tabId:tab.id});
      if(reply?.error)throw Error(reply.error);
      window.close();
    }catch(e){error(e.message);el('pair').disabled=false}
  };
}
chrome.tabs.query({currentWindow:true,active:true}).then(([tab])=>{
  if(tab?.url?.startsWith('https://'))return companion(tab);
}).catch(()=>{});
