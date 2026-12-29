'use strict';
const q=selector=>document.querySelector(selector);
const examples=[
 ['Apartments in Berlin','Watch the results count on a filtered apartment search. Get a heads-up when more homes fit your budget.','Every 15 min','12 apartments under €1,400','14 apartments under €1,400'],
 ['Product design jobs','Select the open roles section of a company careers page. Look for a new role or a change to the location.','Every 30 min','Product design · 7 openings','Product design · 8 openings'],
 ['Headphones in stock','Follow the availability message next to a product. Check the latest stock before you order.','Every 5 min','Black · Sold out','Black · In stock'],
 ['Competitor pricing','Keep a local record of plan prices and included features as a competitor updates its pricing page.','Every 1 hr','Business plan · $16 per member','Business plan · $18 per member'],
 ['Library notices','Follow a public notice board for holiday hours, new deadlines or changes to local services.','Every 3 hr','Reading room closes at 18:00','Reading room closes at 20:00']
];
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon,20);
for(const button of document.querySelectorAll('[data-example]'))button.onclick=()=>{
  for(const entry of document.querySelectorAll('[data-example]'))entry.setAttribute('aria-pressed',String(entry===button));
  ['caseName','caseCopy','caseTime','before','after'].forEach((key,i)=>q('#'+key).textContent=examples[button.dataset.example][i]);
};
const dialog=q('#link');
function pair(){if(!dialog.open)dialog.showModal()}
for(const el of document.querySelectorAll('[data-connect]'))el.onclick=pair;
for(const el of document.querySelectorAll('[data-watchtower]'))el.onclick=pair;
q('#dismiss').onclick=()=>dialog.close();
const secure=location.protocol==='https:'&&!location.port;
const connection=document.createElement('span');
connection.className='connection';
connection.setAttribute('role','status');
q('header [data-watchtower]').before(connection);
function updateConnection(){
  const linked=document.documentElement.dataset.watchtowerConnected==='yes';
  connection.textContent=linked?'Connected':'';
  connection.hidden=!linked;
  if(linked&&dialog.open)dialog.close();
}
document.addEventListener('watchtower-link',updateConnection);
document.addEventListener('watchtower-unavailable',pair);
updateConnection();
if(!secure){
  q('#secure').hidden=false;
  q('#secure').textContent='Open this site over HTTPS on the standard port (443) to pair with Chrome.';
}
q('#menu').onclick=()=>{
  const show=q('#menu').getAttribute('aria-expanded')!=='true';
  q('#menu').setAttribute('aria-expanded',String(show));q('#nav').classList.toggle('expanded',show);
};
document.addEventListener('click',event=>{
  if(!event.target.closest('#menu')){
    q('#menu').setAttribute('aria-expanded','false');q('#nav').classList.remove('expanded');
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){q('#nav').classList.remove('expanded');q('#menu').setAttribute('aria-expanded','false')}});
for(const el of document.querySelectorAll('[data-download]'))el.addEventListener('click',()=>{
  if(dialog.open)dialog.close();
  q('#download').showModal();
});
q('#done').onclick=()=>q('#download').close();
