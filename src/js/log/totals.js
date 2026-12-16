// ---- totals for the views
const entriesSince=t=>LOG.sessions.flatMap(s=>s.entries).filter(e=>e.t>=t);
const startOfDay=t=>{const d=new Date(t); d.setHours(0,0,0,0); return d.getTime();};
const mins=list=>Math.round(list.reduce((a,e)=>a+(e.secs||0),0)/60);

