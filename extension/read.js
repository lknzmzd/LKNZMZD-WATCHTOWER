/* Loaded only into the isolated world on the selected site and into the inert parser. */
globalThis.watchtowerExtract = function(root,selector) {
  let matches;
  try {matches=root.querySelectorAll(selector)} catch {throw Error('Invalid CSS selector. Pick the section again.')}
  if(matches.length!==1) throw Error(matches.length?'Several sections match. Choose a more specific area.':'Section missing. Check the page layout or try Open tab mode.');
  const skip='script,style,noscript,template,iframe,canvas,object,embed,svg,audio,video,input,select,textarea,[contenteditable]:not([contenteditable="false"]),[hidden],[aria-hidden="true"]';
  const el=matches[0];
  if(el.closest(skip)) throw Error('Choose a visible text section outside editable fields.');
  const walker=el.ownerDocument.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  let str='',node;
  while((node=walker.nextNode())){
    if(node.parentElement.closest(skip)) continue;
    const t=node.data.replace(/\s+/gu,' ').trim();
    if(t) str+=(str?' ':'')+t;
    if(str.length>6000) throw Error('This section is too long. Select a smaller area.');
  }
  return str;
};
