// ---------- layout detection ----------
const appEl=document.querySelector('.app'), layoutBtn=document.getElementById('layoutBtn');
// the header's icons, drawn as line icons of one weight
const ICO=(d,extra='')=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS={
  help:ICO('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6"/><circle cx="12" cy="16.9" r=".7" fill="currentColor" stroke="none"/>'),
  auto:ICO('<rect x="2.5" y="4.5" width="13.5" height="9.5" rx="1.5"/><path d="M6.5 18h5"/><rect x="16" y="9" width="5.5" height="10.5" rx="1.2"/>'),
  wide:ICO('<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M8.5 20h7M12 16.5V20"/>'),
  compact:ICO('<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'),
  sound:ICO('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mute:ICO('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
  gear:ICO('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.6"/>')};
document.getElementById('glossBtn').innerHTML=ICONS.help;
const mq=matchMedia('(min-width: 1000px) and (orientation: landscape)');
const mqLand=matchMedia('(orientation: landscape) and (max-height: 540px)'); // phones held sideways
if(!saved.layout) saved.layout='auto';
function applyLayout(){
  wide=saved.layout==='wide'||(saved.layout==='auto'&&mq.matches&&!mqLand.matches);
  land=!wide&&mqLand.matches; horiz=true; // the neck lies sideways in every layout, high e on top like the tab
  appEl.classList.toggle('wide',wide); document.documentElement.classList.toggle('wide',wide);
  appEl.classList.toggle('land',land); document.documentElement.classList.toggle('land',land);
  appEl.classList.toggle('port',!wide&&!land); document.documentElement.classList.toggle('port',!wide&&!land); // an upright phone: the page scrolls, tabs at the bottom
  const nav=document.getElementById('modes'), hd=appEl.querySelector('header');
  if(wide) hd.insertBefore(nav,hd.querySelector('.stats')); else appEl.insertBefore(nav,document.getElementById('exstrip'));
  const L={auto:'Layout: automatic',wide:'Layout: desktop',compact:'Layout: phone'}[saved.layout];
  layoutBtn.innerHTML=ICONS[saved.layout]; layoutBtn.setAttribute('aria-label',L);
  layoutNeck();
}
[mq,mqLand].forEach(m=>m.addEventListener?m.addEventListener('change',()=>{applyLayout();render();}):m.addListener(()=>{applyLayout();render();}));
layoutBtn.onclick=()=>{saved.layout={auto:'wide',wide:'compact',compact:'auto'}[saved.layout]; save(); applyLayout(); render();};
applyLayout();
function dot(cell,d){
  // change a dot in place rather than redrawing it, so only a dot that wasn't there before pops in and the neck doesn't flicker
  const el=cell.firstElementChild;
  if(!d){if(el) cell.textContent=''; return;}
  const cls='dot '+(d.cls||''), c=d.c||'var(--pearl)', t=String(d.t);
  const g=d.tag||'';
  if(!el){cell.innerHTML=`<span class="${cls}" style="--c:${c}"${g?` data-tag="${g}"`:''}>${t}</span>`; return;}
  if((el.dataset.tag||'')!==g){if(g) el.dataset.tag=g; else delete el.dataset.tag;}
  if(el.className!==cls) el.className=cls;
  if(el.style.getPropertyValue('--c')!==c) el.style.setProperty('--c',c);
  if(el.textContent!==t) el.textContent=t;
}
const inWin=f=>f>=cur.lo&&f<=cur.hi;

