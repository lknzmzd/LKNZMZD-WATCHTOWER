// Runs in Chrome's isolated world only on a user-paired site.
(()=>{
  if(window!==window.top||!document.querySelector('meta[name="watchtower-companion"][content="1"]'))return;
  globalThis.watchtowerWebsiteStop?.();
  const controller=new AbortController(),root=document.documentElement;
  globalThis.watchtowerWebsiteStop=()=>{
    controller.abort();delete root.dataset.watchtowerConnected;
    document.dispatchEvent(new Event('watchtower-link'));
  };
  async function send(command){
    const reply=await chrome.runtime.sendMessage({action:'website',command});
    if(!reply?.data?.ok)throw Error('Disconnected');
  }
  async function ready(){
    try{
      await send('probe');
      if(controller.signal.aborted)return;
      root.dataset.watchtowerConnected='yes';
      document.dispatchEvent(new Event('watchtower-link'));
    }catch{globalThis.watchtowerWebsiteStop()}
  }
  window.addEventListener('focus',ready,{signal:controller.signal});
  window.addEventListener('click',async event=>{
    const button=event.target.closest?.('button[data-watchtower]');
    if(!button||!event.isTrusted||button.disabled||root.dataset.watchtowerConnected!=='yes')return;
    const command=button.dataset.watchtower;
    if(!['dashboard','activity','settings','new'].includes(command))return;
    event.preventDefault();event.stopImmediatePropagation();
    try{await send(command)}catch{
      globalThis.watchtowerWebsiteStop();document.dispatchEvent(new Event('watchtower-unavailable'));
    }
  },{capture:true,signal:controller.signal});
  ready();
})();
