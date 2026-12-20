chrome.runtime.onMessage.addListener((q,sender,respond)=>{
  if(q.target!=='parser'||sender.id!==chrome.runtime.id||sender.tab) return;
  try {
    // The parsed document stays detached. No markup is inserted into extension UI.
    const doc=new DOMParser().parseFromString(q.html,'text/html');
    respond({text:watchtowerExtract(doc,q.selector)});
  } catch(e){ respond({error:e.message}) }
});
