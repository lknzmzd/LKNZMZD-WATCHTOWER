/* Synthetic data for the standalone demo only. No requests to the sample sites. */
const simulator=(()=>{
  const key='lknzmzd.watchtower.v1.demo',id=()=>crypto.randomUUID();
  const examples=[
    ['Apartments in Berlin','immobilienscout24.de','Housing',15,2,[0,1,1,3,6,6],['12 apartments in Berlin under €1,400','13 apartments in Berlin under €1,400','14 apartments in Berlin under €1,400']],
    ['Product Designer jobs','linkedin.com','Jobs',30,8,[0,1,2,4],['Product Designer · 7 open positions','Product Designer · 8 open positions','Product Designer · 10 open positions']],
    ['Sony WH-1000XM6 stock','amazon.de','Shopping',5,1,[0,2,3],['Black · Temporarily out of stock','Black · In stock, delivery tomorrow']],
    ['Competitor pricing','linear.app','Business',60,24,[1,5],['Business plan · $16 per member','Business plan · $18 per member']],
    ['City announcements','berlin.de','Announcements',180,60,[2],['Library open until 18:00','Library open until 20:00']],
    ['Studio listings in Munich','immowelt.de','Housing',30,14,[1,2,4,5,6],['6 studio apartments available','7 studio apartments available']],
    ['Engineering vacancies','jobs.lever.co','Jobs',60,41,[],['Engineering · 4 roles in Hamburg','Engineering · 5 roles in Hamburg']]
  ];
  const sampleValues=m=>examples.find(x=>m.url.includes('://'+x[1]+'/'))?.[6]||['Sample section · 2 items available','Sample section · 3 items available'];
  function seed(){
    const s=WT.defaults(),now=Date.now();
    s.monitors=examples.map(([name,host,group,interval,ago,days,values],i)=>{
      const m=WT.make({name,url:'https://'+host+'/sample',group,interval,selector:'#sample',notify:true,mode:'public'},values[0],id(),now-10*86400000);
      for(const [j,d] of [...days].reverse().entries()) {
        const at=new Date(now);at.setDate(at.getDate()-d);
        if(d>0)at.setHours(9+(j%8),15,0,0);
        else at.setTime(now-(ago+i*13)*60000);
        WT.update(m,values[(j+1)%values.length],null,+at,12,id());
      }
      m.events.forEach((e,j)=>e.read=i>=3||j>0);
      m.paused=i===4;
      m.checked=m.success=now-ago*60000;
      return m;
    });
    return s;
  }
  let s;try{s=JSON.parse(localStorage.getItem(key))}catch{}
  if(!s?.monitors)s=seed();
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch{}};
  save();
  const step=m=>{
    if(!m||m.paused)return {skipped:true};
    const values=sampleValues(m);
    const next=values[(values.indexOf(m.value)+1)%values.length];
    return {changed:WT.update(m,next,'',Date.now(),s.settings.keep,id())};
  };
  return async q=>{
    let result;
    if(q.action==='state')return structuredClone(s);
    if(q.action==='reset')s=seed();
    else if(q.action==='check'||q.action==='all'){
      await new Promise(resolve=>setTimeout(resolve,400));
      if(q.action==='all'){
        const active=s.monitors.filter(m=>!m.paused);
        if(active.length)step(active[0]);
        for(const m of active.slice(1))WT.update(m,m.value,'',Date.now(),s.settings.keep,id());
        result={count:active.length,changes:active.length?1:0,errors:0};
      }else result=step(s.monitors.find(m=>m.id===q.id));
    }else if(q.action==='add'){
      const monitor=WT.make(q.input,sampleValues(q.input)[0],id());
      WT.mutate(s,{action:'add',monitor});result=monitor.id;
    }else if(q.action!=='test')WT.mutate(s,q);
    save();return result;
  };
})();
