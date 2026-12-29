// Runs in Chrome's isolated world only on a user-paired site.
(()=>{
  if(window!==window.top||!document.querySelector('meta[name="watchtower-companion"][content="1"]'))return;
  globalThis.watchtowerWebsiteStop?.();
  const controller=new AbortController(),root=document.documentElement;
  const {signal}=controller;
  let latest=0;
  function show(connected){
    if(connected)root.dataset.watchtowerConnected='yes';
    else delete root.dataset.watchtowerConnected;
    document.dispatchEvent(new Event('watchtower-link'));
  }
  function stop(){
    if(signal.aborted)return;
    controller.abort();
    show(false);
  }
  globalThis.watchtowerWebsiteStop=stop;
  async function send(command){
    const reply=await chrome.runtime.sendMessage({action:'website',command});
    if(!reply?.data?.ok)throw Error('Disconnected');
  }
  async function ready(){
    const token=++latest;
    try{
      await send('probe');
      if(!signal.aborted&&token===latest)show(true);
    }catch{
      // A late response from a previous pairing must not clear the new connection.
      if(!signal.aborted&&token===latest)show(false);
    }
  }
  window.addEventListener('focus',ready,{signal});
  window.addEventListener('pageshow',ready,{signal});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)ready()},{signal});
  window.addEventListener('click',async event=>{
    const button=event.target.closest?.('button[data-watchtower]');
    if(!button||!event.isTrusted||button.disabled||root.dataset.watchtowerConnected!=='yes')return;
    const command=button.dataset.watchtower;
    if(!['dashboard','activity','settings','new'].includes(command))return;
    event.preventDefault();event.stopImmediatePropagation();
    try{await send(command)}catch{
      if(signal.aborted)return;
      ++latest;
      show(false);
      document.dispatchEvent(new Event('watchtower-unavailable'));
    }
  },{capture:true,signal});
  ready();
})();
