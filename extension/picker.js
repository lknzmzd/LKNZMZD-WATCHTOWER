(()=>{
  globalThis.watchtowerStop?.();
  const host=document.createElement('div');
  host.style.cssText='all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;pointer-events:none!important;display:block!important';
  const shadow=host.attachShadow({mode:'closed'});
  shadow.innerHTML=`<style>
    *{box-sizing:border-box;font:14px/1.5 system-ui,sans-serif}
    #frame{display:none;position:fixed;border:2px solid #00a583;background:#00af8c22;box-shadow:0 0 0 2px #fff9;border-radius:4px;}
    aside{pointer-events:auto;position:fixed;bottom:22px;left:50%;transform:translateX(-50%);width:max-content;max-width:95vw;background:#092e34;color:white;padding:13px 15px 13px 20px;box-shadow:0 8px 36px #001c2440;border-radius:15px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
    strong{font-weight:700;color:#82ecd0}div{max-width:min(55vw,480px);overflow-wrap:anywhere}
    button{cursor:pointer;border:none;background:#255058;color:white;padding:8px 14px;border-radius:8px;font-weight:600}
    #use{background:#80edd0;color:#092e34}
    [hidden]{display:none}
  </style><section id="frame"></section>
  <aside><div role="status"><strong>Watchtower</strong><div id="msg">Click a text section to preview it. Press Esc to exit.</div></div>
  <button id="parent" hidden>Widen</button><button id="retry" hidden>Reselect</button>
  <button id="use" hidden>Continue</button><button id="exit">Cancel</button></aside>`;
  document.documentElement.append(host);
  const el=id=>shadow.getElementById(id);
  const controller=new AbortController(), options={capture:true,signal:controller.signal};
  let chosen=null, hover=null, state=null;
  function stop(){
    controller.abort();host.remove();delete globalThis.watchtowerStop;
  }
  globalThis.watchtowerStop=stop;
  function unique(sel){return document.querySelectorAll(sel).length===1}
  function path(element){
    let trail='';
    for(let n=element;n;n=n.parentElement){
      const tag=n.localName;
      if(n.id && unique('#'+CSS.escape(n.id))) return '#'+CSS.escape(n.id)+trail;
      for(const attr of ['data-testid','data-test','itemprop','aria-label']){
        const v=n.getAttribute(attr); if(!v||v.length>65)continue;
        const s=tag+'['+attr+'="'+CSS.escape(v)+'"]';
        if(unique(s))return s+trail;
      }
      const classes=[...n.classList].filter(x=>x.length<50&&!/\d{4}/.test(x)).slice(0,2);
      let part=tag+classes.map(c=>'.'+CSS.escape(c)).join('');
      if(unique(part))return part+trail;
      if(n.parentElement && n.parentElement.querySelectorAll(':scope > '+part).length!==1){
        const index=[...n.parentElement.children].filter(x=>x.localName===tag).indexOf(n)+1;
        part+=':nth-of-type('+index+')';
      }
      trail=' > '+part+trail;
    }
    return trail.slice(3);
  }
  function draw(){
    const node=chosen||hover, f=el('frame');
    if(!node||!node.isConnected){f.style.display='none';return}
    const r=node.getBoundingClientRect();
    Object.assign(f.style,{display:'block',top:(r.y-3)+'px',left:(r.x-3)+'px',width:(r.width+6)+'px',height:(r.height+6)+'px'});
  }
  function preview(node){
    chosen=node;draw();state=null;
    el('retry').hidden=false;el('parent').hidden=!node.parentElement||node===document.body;
    try{
      const selector=path(node);
      if(selector.length>512||document.querySelector(selector)!==node) throw Error('Choose a simpler section.');
      const text=watchtowerExtract(document,selector);
      if(!text) throw Error('Choose a section containing text.');
      if(new TextEncoder().encode(JSON.stringify(text)).length>6000)throw Error('Select a smaller section, up to 6 KB.');
      state={selector,text,url:location.href};
      el('msg').textContent=text.slice(0,135)+(text.length>135?'…':'');
    }catch(e){el('msg').textContent=e.message}
    el('use').hidden=!state;
  }
  const outside=e=>!e.composedPath().includes(host);
  window.addEventListener('pointermove',e=>{if(!chosen&&outside(e)&&e.target instanceof Element){hover=e.target;draw()}},options);
  for(const name of ['pointerdown','pointerup','mousedown','mouseup','click','auxclick','submit']){
    window.addEventListener(name,e=>{
      if(!outside(e))return;
      e.stopImmediatePropagation();e.preventDefault();
      if(name==='click'&&e.target instanceof Element&&e.isTrusted)preview(e.target);
    },options);
  }
  window.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stop()}},options);
  window.addEventListener('resize',draw,options);window.addEventListener('scroll',draw,options);
  el('exit').onclick=stop;
  el('parent').onclick=()=>chosen?.parentElement&&preview(chosen.parentElement);
  el('retry').onclick=()=>{chosen=hover=state=null;draw();el('parent').hidden=el('retry').hidden=el('use').hidden=true;el('msg').textContent='Click a text section to preview it. Press Esc to exit.'};
  el('use').onclick=async e=>{
    if(!state||!e.isTrusted)return;
    try{
      el('use').disabled=true;
      const response=await chrome.runtime.sendMessage({action:'picked',...state});
      if(response.error) throw Error(response.error);
      stop();
    }catch(err){el('msg').textContent=err.message;el('use').disabled=false}
  };
})();
