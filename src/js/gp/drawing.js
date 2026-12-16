const gpHwW=()=>{const c=document.getElementById('hw'); return c&&c.getBoundingClientRect().width||900;};
function gpZoomTo(z){saved.gpZoom=z; save(); render();}
function gpHighway(){
  if(dhOn()&&!(st.gp&&st.gp.drill)) return dhDraw(); // Drill's line is on show, not the file
  if(gvNeck()&&!(st.gp&&st.gp.drill)) return gvDraw(); // the file on the fretboard
  const c=document.getElementById('hw'); if(!c||c.hidden) return;
  const r=c.getBoundingClientRect(); if(!r.width) return;
  const dpr=window.devicePixelRatio||1, W=r.width, H=r.height;
  if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr); c.height=Math.round(H*dpr);}
  const x=c.getContext('2d'); if(!x) return; x.setTransform(dpr,0,0,dpr,0,0);
  const g=st.gp, tr=gpTr(), S=tr.tuning.length, CL=g.chords&&g.chords.some(c=>!c.none)?22:0, top=30+CL, lh=(H-top-12)/S, y=s=>top+(s-.5)*lh, {NOW,PX}=gpGeom(W), X=q=>NOW+(q-g.cur)*PX;
  const wood=x.createLinearGradient(0,0,0,H); wood.addColorStop(0,'#3A2116'); wood.addColorStop(.22,'#4A2C1D'); wood.addColorStop(.78,'#4A2C1D'); wood.addColorStop(1,'#3A2116');
  x.fillStyle=wood; x.fillRect(0,0,W,H);
  x.fillStyle='rgba(0,0,0,.28)'; x.fillRect(0,0,NOW,H); // what has passed
  const q0=g.cur-NOW/PX-1, q1=g.cur+(W-NOW)/PX+1;
  x.textBaseline='alphabetic';
  for(const b of g.bars){ if(b.q1<q0||b.q0>q1) continue;
    const bq=gpBeatQ(b), bw=(b.q1-b.q0)*PX; if(bq*PX>14) for(let q=b.q0+bq;q<b.q1-1e-9;q+=bq){x.fillStyle='rgba(239,231,214,.10)'; x.fillRect(X(q),top-6,1,H-top);}
    const bx=X(b.q0); x.fillStyle='rgba(239,231,214,.55)'; x.fillRect(bx-1,top-10,2,H-top+4);
    x.fillStyle='#EFE7D6'; x.font='600 12px Sora,system-ui,sans-serif'; x.textAlign='left';
    const num=String(b.bi+1)+(b.pass>1&&bw>80?' (again)':''); if(bw>28||b.bi%4===0) x.fillText(num,bx+5,top-13);
    if(b.marker&&b.pass===1&&bw>60){x.fillStyle='#E9A93A'; x.font='700 13px Sora,system-ui,sans-serif'; x.fillText(b.marker,bx+14+x.measureText(num).width,top-13);}
  }
  if(CL){ // chord names where they change; a name that would run into the one before it waits for room
    x.textBaseline='alphabetic'; x.textAlign='left'; let right=-1e9;
    const k=g.chords.findIndex(c=>X(c.q)>=0), pin=k<0?g.chords[g.chords.length-1]:g.chords[k-1]; // the chord still sounding at the left edge stays named there
    g.chHits=[];
    if(pin&&!pin.none){ x.font=(pin.src==='file'?'700 ':'italic 700 ')+'14px Sora,system-ui,sans-serif'; const t=pin.name+(pin.arp?' arp.':''), w=x.measureText(t).width, nx=k<0?1e9:X(g.chords[k].q);
      if(nx>w+16){x.fillStyle='rgba(239,231,214,.6)'; x.fillText(t,5,19); right=5+w; g.chHits.push({x0:1,y0:2,x1:9+w,y1:CL+2,C:pin});} }
    for(const c of g.chords){ const cx=X(c.q); if(cx<0) continue; if(cx>W) break; if(c.none) continue;
      x.font=(c.src==='file'?'700 ':'italic 700 ')+'14px Sora,system-ui,sans-serif'; const t=c.name+(c.arp?' arp.':''), w=x.measureText(t).width;
      if(cx<right+8) continue; right=cx+w; g.chHits.push({x0:cx,y0:2,x1:cx+w+9,y1:CL+2,C:c});
      x.fillStyle='rgba(239,231,214,.35)'; x.fillRect(cx,6,1.5,CL-2);
      x.fillStyle=c.src==='file'?'#EFE7D6':'#E6DCC6'; x.fillText(t,cx+5,19); }
    x.fillStyle='rgba(0,0,0,.22)'; x.fillRect(0,CL+2,W,1); }
  if(g.loop){const [a,b]=gpLQ().map(X); x.fillStyle='rgba(0,0,0,.35)'; if(a>0) x.fillRect(0,top-8,a,H); if(b<W) x.fillRect(b,top-8,W-b,H); x.fillStyle='#E9A93A'; x.fillRect(a-2,top-8,4,H); x.fillRect(b-2,top-8,4,H);}
  if(g.sel){const a=X(g.sel.a), b=X(g.sel.b); x.fillStyle='rgba(127,184,255,.2)'; x.fillRect(a,top-8,b-a,H); x.strokeStyle='#7FB8FF'; x.lineWidth=2; x.strokeRect(a+1,top-7,b-a-2,H-top+5);} // Select's beats
  for(let s=1;s<=S;s++){const w=.6+s*.25; x.fillStyle='rgba(228,221,204,.75)'; x.fillRect(0,y(s)-w/2,W,w);}
  const RB=Math.max(3.5,Math.min(14,lh*.42,PX*.26+2)); // the note heads' radius, below
  g.arpHits=[];
  for(const A of g.arps||[]){ const a=X(A.a)-RB-7, b=X(A.b)+RB+7; if(b<0||a>W) continue; // an arpeggio: a band in its chord's root color behind its notes
    const c=COL[((A.root-cur.key)%12+12)%12], y0=y(A.s0)-RB-7, y1=y(A.s1)+RB+7; g.arpHits.push({x0:a,y0:y0-8,x1:b,y1,A});
    x.fillStyle=c+'30'; x.strokeStyle=c+'aa'; x.lineWidth=1.5; x.beginPath(); x.roundRect?x.roundRect(a,y0,b-a,y1-y0,12):x.rect(a,y0,b-a,y1-y0); x.fill(); x.stroke();
    x.font='700 12px Sora,system-ui,sans-serif'; x.textAlign='left'; x.textBaseline='alphabetic'; const t=`${A.name} arp.`, tw=x.measureText(t).width;
    if(b-a>tw+8){x.fillStyle='rgba(20,12,8,.72)'; x.fillRect(a+3,y0-8,tw+10,16); x.fillStyle=c; x.fillText(t,a+8,y0+4);} }
  x.fillStyle='#E9A93A'; x.fillRect(NOW-1.5,top-10,3,H-top+6); // now
  const R=Math.max(3.5,Math.min(14,lh*.42,PX*.26+2)), F_=`700 ${Math.round(R*.95)}px Sora,system-ui,sans-serif`, small='700 11px Sora,system-ui,sans-serif', pearl='#EFE7D6';
  const vis=g.ev.filter(e=>e.q1>=q0&&e.q0<=q1), FG=gpFingOn(); // with finger colors on, each note takes its finger's color in place of its degree's
  for(const e of vis) for(const n of e.notes){ // how long each note rings, then its technique
    const iv=gpIv(n), a=X(e.q0), b=X(e.q1)-3, yy=y(n.s), nx=n.next;
    x.fillStyle=(FG?gpFgCol(n):COL[iv])+'99'; x.beginPath(); x.roundRect?x.roundRect(n.tie?a-3:a,yy-4,Math.max(4,b-a+(n.tie?3:0)),8,4):x.rect(a,yy-4,Math.max(4,b-a),8); x.fill();
    x.strokeStyle=pearl; x.fillStyle=pearl; x.lineWidth=2; x.textAlign='center';
    if(n.vib){x.lineWidth=1.6; x.beginPath(); for(let px=a+R+4,k=0;px<b;px+=4,k++) x.lineTo(px,yy-R-1+(k%2?3:-3)); x.stroke(); x.lineWidth=2;}
    if(n.hammer&&nx){const b2=X(nx.e.q0); x.beginPath(); x.moveTo(a,yy-R-2); x.quadraticCurveTo((a+b2)/2,yy-R-16,b2,yy-R-2); x.stroke(); if(b2-a>14){x.font=small; x.fillText(nx.n.f>n.f?'h':'p',(a+b2)/2,yy-R-14);}}
    if((n.slide==='shift'||n.slide==='legato')&&nx){const b2=X(nx.e.q0), up=nx.n.f>n.f; x.lineWidth=2.5; x.beginPath(); x.moveTo(a+R,yy+(up?5:-5)); x.lineTo(b2-R,yy+(up?-5:5)); x.stroke(); x.font=small; x.fillText('sl.',(a+b2)/2,yy+R+7);}
    else if(n.slide&&n.slide!=='shift'&&n.slide!=='legato'){const out=n.slide.startsWith('out'), up=n.slide==='outUp'||n.slide==='inBelow'; x.lineWidth=2.5; x.beginPath();
      if(out){x.moveTo(a+R+2,yy); x.lineTo(a+R+22,yy+(up?-8:8));} else {x.moveTo(a-R-22,yy+(up?8:-8)); x.lineTo(a-R-2,yy);} x.stroke();}
    if(n.pm&&PX>40){x.font=small; x.fillText('PM',a,yy+R+9);}
    if(n.bend&&!n.tie){const B=gpBendTo(n); x.beginPath(); x.moveTo(a+R,yy); x.quadraticCurveTo(a+R+16,yy,a+R+18,yy-lh*.5); x.stroke();
      x.beginPath(); x.moveTo(a+R+13,yy-lh*.38); x.lineTo(a+R+18,yy-lh*.54); x.lineTo(a+R+23,yy-lh*.38); x.fill();
      if(PX>30){x.textAlign='left'; x.font=small; x.fillText(`${B.word} → ${B.to}`,a+R+26,yy-lh*.44);}}
  }
  for(const e of vis){ // heads: the fret to play, colored by its degree
    const xs=X(e.q0), ns=e.notes.filter(n=>!n.tie).sort((a,b)=>a.s-b.s), now=g.cur>=e.q0&&g.cur<e.q1;
    if(ns.length>1){x.fillStyle='rgba(239,231,214,.6)'; x.fillRect(xs-1,y(ns[0].s),2,y(ns[ns.length-1].s)-y(ns[0].s));}
    for(const n of ns){ const iv=gpIv(n), yy=y(n.s);
      x.save(); if(now){x.shadowColor=FG?gpFgCol(n):COL[iv]; x.shadowBlur=16;}
      x.beginPath(); x.arc(xs,yy,R,0,7); x.fillStyle=n.dead?'#8d877a':FG?gpFgCol(n):COL[iv]; x.fill(); x.shadowBlur=0;
      if(FG&&n.fg===0&&!n.dead){x.lineWidth=2; x.strokeStyle='#14110d'; x.beginPath(); x.arc(xs,yy,R-1.5,0,7); x.stroke();}
      if(!FG&&!n.dead&&iv===0){x.lineWidth=3; x.strokeStyle=pearl; x.stroke();}
      if(!FG&&!n.dead&&gpOut(iv)){x.setLineDash([3,2]); x.lineWidth=2; x.strokeStyle='#14110d'; x.beginPath(); x.arc(xs,yy,R-1.5,0,7); x.stroke(); x.setLineDash([]);}
      if(now){x.lineWidth=3; x.strokeStyle='#1B2620'; x.beginPath(); x.arc(xs,yy,R+3,0,7); x.stroke();}
      if(R>=9){x.fillStyle='#14110d'; x.font=F_; x.textAlign='center'; x.textBaseline='middle';
        const t=n.dead?'×':gpLabel(n); x.fillText(n.ghost&&!n.dead?`(${t})`:t,xs,yy+1); x.textBaseline='alphabetic';} x.restore(); }
  }
  for(let s=1;s<=S;s++){ // the string names, on top
    x.fillStyle='rgba(20,12,8,.75)'; x.beginPath(); x.arc(16,y(s),10,0,7); x.fill();
    x.fillStyle=pearl; x.font='700 12px Sora,system-ui,sans-serif'; x.textAlign='center'; x.textBaseline='middle';
    const m=tr.tuning[s-1]; x.fillText(s===1&&m%12===4?'e':noteName(m%12),16,y(s)+1); x.textBaseline='alphabetic';}
  lsMarks(x,{vis,X,y,R,PX,W,H,q0,q1}); // a take's marks, when one is on show
  gpSheet(); // the notation and tab under it follow the same now line
}
// ---- notation and tab under the highway (Evan, 2026-12-14: in place of the neck, to see note lengths and the meter while playing)
// The bars around the now line, written out: a treble clef with the 8 under it (guitar sounds an octave below what is written),
// the key signature of the key at the top, the time signature, then staff and tab with the count under every note. Each bar gets the
// same width and every beat in it the same share, so 16ths and triplets sit where they fall in the count. Pitches are what the
// track's frets sound with its capo (the chord names above count the capo too); a track tuned evenly down is written as its
