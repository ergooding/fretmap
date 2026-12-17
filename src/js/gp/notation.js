// ---- notation and tab under the highway (Evan, 2026-12-14: in place of the neck, to see note lengths and the meter while playing)
// The bars around the now line, written out: a treble clef with the 8 under it (guitar sounds an octave below what is written),
// the key signature of the key at the top, the time signature, then staff and tab with the count under every note. Each bar gets the
// same width and every beat in it the same share, so 16ths and triplets sit where they fall in the count. Pitches are what the
// track's frets sound with its capo (the chord names above count the capo too); a track tuned evenly down is written as its
// shapes, as the chord names are (gpShapeTune), with how it really sounds over the clef. Drop and open tunings are written as
// they sound, their strings named beside the tab. The model (gpSheetModel) is worked out once a page; gpSheet draws it each frame.
const GP_VALS=[1,2,4,8,16,32,64], GP_TUPT={3:2,5:4,6:4,7:4,9:8,10:8,11:8,12:8,13:8};
function gpVal(d){ // a length in ticks as one written value {v, dot, tup}, or null
  for(const v of GP_VALS){const b=GP_TPQ*4/v; if(Math.abs(d-b)<2) return {v}; if(Math.abs(d-b*1.5)<2) return {v,dot:true}; if(Math.abs(d-b*2/3)<2) return {v,tup:3};}
  return null;
}
function gpPieces(d){ // a length no single value writes (a made-up accompaniment's), as tied pieces, longest first
  const out=[]; let r=d;
  while(r>2&&out.length<8){ let w=null;
    for(const v of GP_VALS){const b=GP_TPQ*4/v; if(b*1.5<=r+2){w={v,dot:true,d:b*1.5}; break;} if(b<=r+2){w={v,d:b}; break;}}
    if(!w) break; out.push(w); r-=w.d; }
  return out;
}
const gpBeams=v=>v>=8?Math.round(Math.log2(v/4)):0; // 8th 1, 16th 2, 32nd 3, 64th 4
function gpSig(){ // the key signature of the key at the top: accidentals per letter (C=0 … B=6), the speller, and the count (sharps +)
  const A=F.fam==='major'?cur.A7:cur.A7.includes(3)?steps7('major',5):MAJ, tl=tonicLetter(cur.key,A), sp=speller(cur.key,A,tl), acc=[0,0,0,0,0,0,0];
  A.forEach((x,i)=>{acc[(tl+i)%7]=accOf(tl+i,(cur.key+x)%12);});
  const ok=acc.every(a=>Math.abs(a)<=1)&&!(acc.some(a=>a>0)&&acc.some(a=>a<0)), n=ok?acc.reduce((a,b)=>a+b,0):0;
  return {acc:ok?acc:[0,0,0,0,0,0,0],n,sp,name:`${sp(cur.key)} ${modeName()}`};
}
function gpWritten(m,sp){ // a written MIDI pitch as {pos (staff steps, E4 = 0, the bottom line), L (letter), acc, name}
  const name=sp(((m%12)+12)%12), L=LET.indexOf(name[0]), acc=(name.match(/♯/g)||[]).length-(name.match(/♭/g)||[]).length, oct=Math.floor((m-acc)/12)-1;
  return {pos:oct*7+L-30,L,acc,name:name+oct};
}
function gpSheetItems(B,h,beats,voice){ // one voice of a bar: what is written, in order; a length no value writes becomes tied pieces
  const out=[];
  for(const b of beats.filter(b=>(b.voice||0)===voice).sort((a,c)=>a.t-c.t)){
    const rest=!!b.rest||!b.notes.length; if(voice&&!b.rest&&!b.notes.length) continue; // an empty beat of the second voice: nothing is written there
    const one=b.v?{v:b.v,dot:+b.dot||0,tup:b.tup||0,d:b.d}:(x=>x&&{...x,d:b.d})(gpVal(b.d)), ws=one?[one]:gpPieces(b.d);
    let t=b.t-h.start;
    ws.forEach((w,k)=>{ out.push({t,d:w.d,v:w.v,dot:+w.dot||0,tup:w.tup||0,rest,voice,b,first:k===0,
      notes:rest?[]:b.notes.map(n=>({n,tie:k>0||!!n.tie}))}); t+=w.d; });
  }
  return out;
}
function gpSheetModel(u0,N,S0){ // S0: a key signature and speller in place of the page's (the tutor's staff)
  const g=st.gp, tr=gpTr(), S=S0||gpSig(), out={u0,bars:[],sig:S.n,sigAcc:S.acc,keyName:S.name,shift:tr.shift||0,capo:tr.capo||0,strings:tr.tuning.length,
    tuning:tr.tuning.join()===GP_STD.join()?null:tr.tuning.map(m=>noteName(m%12))};
  if(!g.shBy||g.shBy.tr!==tr){const by={}; for(const b of tr.beats) (by[b.bar]=by[b.bar]||[]).push(b); g.shBy={tr,by};}
  for(let u=u0;u<Math.min(g.bars.length,u0+N);u++){
    const B=g.bars[u], h=g.song.bars[B.bi], beats=g.shBy.by[B.bi]||[], P=g.bars[u-1], len=h.len;
    const two=beats.some(b=>b.voice&&b.notes.length&&!b.rest), unit=Math.round(gpBeatQ(B)*GP_TPQ);
    const bar={u,bi:B.bi,q0:B.q0,len,num:h.num,den:h.den,time:u===u0||!P||P.num!==h.num||P.den!==h.den,two,voices:[],last:u===g.bars.length-1};
    const state={}; // the accidental each staff place has so far in this bar
    for(const voice of two?[0,1]:[0]){
      const items=gpSheetItems(B,h,beats,voice);
      for(const it of items){ // pitches, spelled in the key; accidentals where the bar so far (or the key signature) says otherwise
        it.heads=it.notes.map(x=>{const n=x.n, m=tr.tuning[n.s-1]+tr.capo+n.f+12, w=gpWritten(m,S.sp); return {...w,m,s:n.s,f:n.f,n,tie:x.tie,dead:!!n.dead};}).sort((a,b)=>a.pos-b.pos);
        for(const hd of it.heads){ const was=state[hd.pos]??S.acc[(hd.L%7+7)%7];
          if(hd.acc!==was&&!hd.tie) hd.show=hd.acc; state[hd.pos]=hd.acc; }
        it.va=it.heads.some(hd=>hd.pos>17); // very high notes: written an octave down under an 8va line
        it.y=it.heads.map(hd=>hd.pos-(it.va?7:0));
        it.full=it.rest&&items.length===1&&Math.abs(it.d-len)<3; // a whole bar's rest
        it.count=tuCount(it.t,GP_TPQ*4/h.den);
      }
      // tuplets: a run of tuplet beats, closed when its notes fill the time of the plain notes they stand for
      let tg=null, nt=0;
      items.forEach((it,i)=>{ if(!it.tup){tg=null; return;}
        if(!tg||tg.tup!==it.tup){tg={id:nt++,tup:it.tup,sum:0,vmax:0,a:i,b:i};}
        tg.sum+=it.d; tg.vmax=Math.max(tg.vmax,it.v); tg.b=i; it.tg=tg;
        if(tg.sum>=(GP_TUPT[tg.tup]||2)*GP_TPQ*4/tg.vmax-3) tg=null; });
      // beams: 8ths and shorter within one beat (a dotted quarter in 6/8 and 12/8), or within one tuplet; rests break them
      const groups=[]; let G=null;
      items.forEach((it,i)=>{ const can=!it.rest&&it.v>=8, key=it.tg?'T'+it.tg.id:'B'+Math.floor((it.t+3)/unit);
        if(can&&G&&G.key===key&&G.b===i-1){G.b=i;} else {G=can?{key,a:i,b:i}:null; if(G) groups.push(G);} });
      const beamed=groups.filter(gr=>gr.b>gr.a); // a lone 8th keeps its flag
      for(const gr of beamed){ const its=items.slice(gr.a,gr.b+1), va=its.some(it=>it.va); // an 8va covers the whole beamed group
        for(const it of its){ it.gr=gr; if(va&&!it.va){it.va=true; it.y=it.heads.map(hd=>hd.pos-7);} it.vaFirst=va&&it===its[0]; } }
      // stems: the second voice down, the first up; alone, away from the note furthest from the middle line
      const dirOf=its=>{const ys=its.flatMap(it=>it.y); return ys.length?(Math.max(...ys)+Math.min(...ys))/2<4:true;};
      for(const it of items) if(!it.rest) it.up=two?voice===0:it.gr?dirOf(items.slice(it.gr.a,it.gr.b+1)):dirOf([it]);
      const tups=[...new Set(items.filter(it=>it.tg).map(it=>it.tg))];
      bar.voices.push({voice,items,groups:beamed,tups});
    }
    out.bars.push(bar);
  }
  if(g.lyrics&&!S0){ const B0=g.bars[u0], B1=g.bars[Math.min(g.bars.length,u0+N)-1]; // the words sung in these bars, a line under the count
    out.lyr=B0&&B1?g.lyrics.list.filter(l=>l.q>=B0.q0-1e-9&&l.q<B1.q1-1e-9):[]; }
  return out;
}
const gpSheetN=W=>Math.max(1,Math.min(4,Math.floor(W/480)));
function gpSheetU0(u,N){ // pages of N bars, counted from the loop's first bar when looping
  const g=st.gp, a=g.loop?g.loop[0]:0; if(u<a) return Math.floor(u/N)*N;
  return a+Math.floor((u-a)/N)*N;
}
// the glyphs, drawn in staff spaces of 10 units (y down; a clef's 0 is the top line)
const GP_GL={
  clef:'M14 33 C9 33 8 26 13 25 C20 24 22 33 16 37 C10 41 2 37 3 29 C4 21 15 16 18 8 C20 2 18 -8 15 -8 C11 -8 10 0 12 10 L16 47 C17 53 10 55 9 50',
  qrest:'M-2 -12 L3 -6.5 L-1.5 -1 L3 4.5 C-1 2.5 -4 5.5 0.5 11',
  flatB:'M-3 4 C2 1 6 -3 3 -5 C1 -6 -2 -4 -3 -2'};
let gpGlP=null;
function gpGlyph(x,k,X,Y,L,w,fill){ // stroke (or fill) a glyph path at X, Y, scaled to a staff space of L px
  if(!window.Path2D) return; gpGlP=gpGlP||{}; const p=gpGlP[k]||(gpGlP[k]=new Path2D(GP_GL[k]));
  x.save(); x.translate(X,Y); x.scale(L/10,L/10); x.lineWidth=w; x.lineCap='round'; x.lineJoin='round'; if(fill) x.fill(p); else x.stroke(p); x.restore();
}
function gpAcc(x,a,X,Y,L){ // a sharp, flat or natural centred on Y
  const s=L/10, ln=(x0,y0,x1,y1,w)=>{x.lineWidth=w*s; x.beginPath(); x.moveTo(X+x0*s,Y+y0*s); x.lineTo(X+x1*s,Y+y1*s); x.stroke();};
  x.lineCap='butt';
  if(a>0){ for(let k=0;k<a;k++){const o=k*7; ln(-2.2+o,-10,-2.2+o,8.5,1.1); ln(2.2+o,-8.5,2.2+o,10,1.1); ln(-4.5+o,-2.5,4.5+o,-5.5,2.6); ln(-4.5+o,5.5,4.5+o,2.5,2.6);} }
  else if(a<0){ for(let k=0;k<-a;k++){const o=k*6; ln(-3+o,-13,-3+o,4,1.2); x.save(); x.translate(o*s,0); gpGlyph(x,'flatB',X,Y,L,1.8); x.restore();} }
  else { ln(-2.6,-10,-2.6,5.5,1.1); ln(2.6,-5.5,2.6,10,1.1); ln(-2.6,-1.5,2.6,-3.5,2.4); ln(-2.6,4,2.6,2,2.4); }
}
function gpRest(x,v,X,Y,L){ // a rest of value v centred on the middle of where it sits (Y)
  const s=L/10;
  if(v<=1){x.fillRect(X-.6*L,Y-L,1.2*L,.5*L); return;} // whole: hangs from the line above
  if(v===2){x.fillRect(X-.6*L,Y-.5*L,1.2*L,.5*L); return;} // half: sits on the line
  if(v===4){gpGlyph(x,'qrest',X,Y,L,2.4); return;}
  const n=gpBeams(v); x.lineWidth=1.6*s; x.lineCap='round';
  const top=Y-.5*L-(n-1)*.4*L;
  for(let k=0;k<n;k++){ const sy=top+k*.8*L, sx=X+.4*L-k*.16*L; x.beginPath(); x.arc(sx-.65*L,sy+.1*L,.24*L,0,7); x.fill();
    x.beginPath(); x.moveTo(sx-.75*L,sy+.25*L); x.quadraticCurveTo(sx-.2*L,sy+.45*L,sx,sy); x.stroke(); }
  x.beginPath(); x.moveTo(X+.4*L,top); x.lineTo(X+.4*L-(n*.16+.35)*L,top+(n*.8+.9)*L); x.stroke();
}
function gpSheetLay(M,W,L){ // where everything goes on a page W px wide
  const TL=1.5*L, yS=26+5.5*L, y=p=>yS+(8-p)*L/2, tabTop=yS+4*L+5.5*L, tabY=s=>tabTop+(s-1)*TL, tabBot=tabY(M.strings), cy=tabBot+2*L;
  const hx=.8*L+3.2*L+Math.abs(M.sig)*1.05*L+.6*L+2.4*L, bw=(W-hx-.8*L)/Math.max(1,M.bars.length);
  const bars=M.bars.map((b,k)=>{const x0=hx+k*bw, pad=1.8*L+(b.time&&k>0?3.4*L:0); return {...b,x0,x1:x0+bw,pad,iw:bw-pad-1.1*L};});
  const xt=(b,t)=>b.x0+b.pad+t/b.len*b.iw;
  const xq=q=>{const b=bars.find(b=>q<b.q0+b.len/GP_TPQ-1e-9)||bars[bars.length-1]; return b?xt(b,Math.max(0,Math.min(b.len,(q-b.q0)*GP_TPQ))):0;};
  return {L,TL,yS,y,tabTop,tabY,tabBot,cy,ly:cy+1.9*L,H:M.lyr?cy+3.1*L:cy+1.2*L,hx,bars,xt,xq,q0:bars.length?bars[0].q0:0,q1:bars.length?bars[bars.length-1].q0+bars[bars.length-1].len/GP_TPQ:0};
}
function gpSheetGet(W,u,slot){ // a page of the notation (the one around the now line unless u is given), worked out again only when it changes
  const g=st.gp, N=gpSheetN(W), u0=u??gpSheetU0(gpBarAt(Math.max(0,g.cur)),N), tr=gpTr(), k=slot||'sheet';
  const key=[u0,N,g.ti,g.acc||'',cur.key,F.fam,F.mode,tr.capo,tr.tuning.join(),tr.beats.length,g.loop?g.loop[0]:''].join('|');
  if(!g[k]||g[k].key!==key) g[k]={key,M:gpSheetModel(u0,N)};
  return g[k].M;
}
function gpSheetNext(u0,N){ // the incoming line under the one being played (Evan, 2026-12-14): the next bars; when looping, the loop's start
  // once the line being played reaches the loop's end; none past the song's end or when it would repeat the line above
  const g=st.gp; let u=u0+N;
  if(g.loop&&u0<=g.loop[1]&&u-1>=g.loop[1]) u=g.loop[0];
  return u>=g.bars.length||u===u0?null:u;
}
function gpSheet(){
  const c=document.getElementById('gpsheet'), c2=document.getElementById('gpsheet2'); if(!c||c.hidden||!gpOn()) return;
  const r=c.getBoundingClientRect(); if(!r.width) return;
  const g=st.gp, W=r.width, M=gpSheetGet(W), Y=gpSheetDraw(c,g,M,W,r.height); if(Y) g.sheet.Y=Y; c._Y=Y; c._arp=g.shArpHits; c._ch=g.shChHits;
  if(!c2) return;
  // a second line, the incoming bars, when the desktop layout has room for it under the first: the play bar sits at the foot of
  // the window, so the room is what's left between the notation and it (with the line already there counted back in); with the play bar folded away, its handle at the foot stands in for it
  const pb0=document.getElementById('pbar'), pb=pb0&&!pb0.offsetHeight?document.getElementById('pfBot'):pb0, on=!c2.hidden, H=r.height+4, room=wide&&!land&&pb?pb.getBoundingClientRect().top-(on?c2.getBoundingClientRect().bottom:r.bottom)-16+(on?H:0):-1;
  const u2=room>=H?gpSheetNext(M.bars.length?M.bars[0].u:0,gpSheetN(W)):null;
  if(u2==null){ if(on) c2.hidden=true; return; }
  if(!on) c2.hidden=false;
  const M2=gpSheetGet(W,u2,'sheet2'), Y2=gpSheetDraw(c2,g,M2,W,c2.getBoundingClientRect().height||null); if(Y2) g.sheet2.Y=Y2; c2._Y=Y2; c2._arp=g.shArpHits; c2._ch=g.shChHits; g.shArpHits=c._arp; g.shChHits=c._ch;
}
// how the notation and tab look (Evan, 2026-12-17: the dark wood was hard on his eyes; he asked for black on white like a printed
// Guitar Pro tab, keeping every counting aid). Paper is the default; Dark is the old look. saved.gpSheet = 'paper' | 'dark'.
function gpShade(c,f){ const v=parseInt(c.slice(1,7),16), m=k=>Math.round(((v>>k)&255)*(1-f)).toString(16).padStart(2,'0'); return '#'+m(16)+m(8)+m(0); } // a #rrggbb color mixed toward black
const GP_LOOKS={
  paper:{paper:true,bg:'#FFFFFF',ink:'#111111',dim:'#4A4A4A',line:'#666666',tabBg:'#FFFFFF',fade:'rgba(0,0,0,.07)',bandA:'2E',bandS:c=>gpShade(c,.35),
    chipBg:c=>c,chipT:()=>'#111111',v2:'#5A5A5A',now:'#C2410C',cRest:'#8A8A8A',cOff:'#2A2A2A',lyr:'#111111',loop:'#C98A00',
    selF:'rgba(47,127,224,.12)',selS:'#2F7FE0',nowLine:'#D0342C',hi:c=>gpShade(c,.3)},
  dark:{paper:false,ink:'#EFE7D6',dim:'rgba(239,231,214,.55)',line:'rgba(228,221,204,.8)',tabBg:'#41261A',fade:'rgba(0,0,0,.3)',bandA:'26',bandS:c=>c+'99',
    chipBg:()=>'rgba(20,12,8,.75)',chipT:c=>c,v2:'#D9CDB6',now:'#E9A93A',cRest:'rgba(239,231,214,.4)',cOff:'rgba(239,231,214,.75)',lyr:'rgba(239,231,214,.85)',loop:'#E9A93A',
    selF:'rgba(127,184,255,.16)',selS:'#7FB8FF',nowLine:'rgba(255,255,255,.85)',hi:c=>c}};
const gpSheetLook=()=>GP_LOOKS[saved.gpSheet==='dark'?'dark':'paper'];
function gpSheetDraw(c,g,M,W,h0){ // a page of notation and tab on canvas c, W px wide; its height follows. → the layout (null with no canvas)
  const L=W<640?7:9, Y=gpSheetLay(M,W,L), H=Math.ceil(Y.H);
  if(h0==null||Math.abs(h0-H)>1) c.style.height=H+'px';
  const dpr=window.devicePixelRatio||1;
  if(c.width!==Math.round(W*dpr)||c.height!==Math.round(H*dpr)){c.width=Math.round(W*dpr); c.height=Math.round(H*dpr);}
  const x=c.getContext&&c.getContext('2d'); if(!x) return null; x.setTransform(dpr,0,0,dpr,0,0);
  const T=gpSheetLook(), ink=T.ink, dim=T.dim, font=(w,px,it)=>`${it?'italic ':''}${w} ${px}px Sora,system-ui,sans-serif`, {y,yS,tabY,tabTop,tabBot,cy}=Y;
  if(T.paper) x.fillStyle=T.bg; else { const wood=x.createLinearGradient(0,0,0,H); wood.addColorStop(0,'#3A2116'); wood.addColorStop(.5,'#45291B'); wood.addColorStop(1,'#3A2116'); x.fillStyle=wood; }
  x.fillRect(0,0,W,H);
  const nowQ=g.cur, rx=.6*L, ry=.43*L, head=(X,Yh,open,dead,col)=>{ // a note head
    if(dead){x.strokeStyle=col; x.lineWidth=1.6; x.beginPath(); x.moveTo(X-rx*.8,Yh-ry); x.lineTo(X+rx*.8,Yh+ry); x.moveTo(X-rx*.8,Yh+ry); x.lineTo(X+rx*.8,Yh-ry); x.stroke(); return;}
    x.save(); x.translate(X,Yh); x.rotate(-.35); x.beginPath(); x.ellipse(0,0,rx,ry,0,0,7);
    if(open){x.strokeStyle=col; x.lineWidth=1.7; x.stroke();} else {x.fillStyle=col; x.fill();} x.restore(); };
  // the loop's bars: the rest of the page fades
  if(g.loop&&gpLoopBeats()){ const [qa,qb]=gpLQ(); x.fillStyle=T.fade;
    if(qb<=Y.q0+1e-9||qa>=Y.q1-1e-9) x.fillRect(0,0,W,H);
    else{ if(qa>Y.q0+1e-9) x.fillRect(0,0,gpSheetEdge(Y,qa),H); if(qb<Y.q1-1e-9){const e=gpSheetEdge(Y,qb,true); x.fillRect(e,0,W-e,H);} } }
  else if(g.loop){ const A=Y.bars.find(B=>B.u===g.loop[0]), Z=Y.bars.find(B=>B.u===g.loop[1]); x.fillStyle=T.fade;
    if(A&&A!==Y.bars[0]) x.fillRect(0,0,A.x0,H); if(Z) x.fillRect(Z.x1,0,W-Z.x1,H);
    if(!A&&!Z&&(Y.bars[0].u>g.loop[1]||Y.bars[Y.bars.length-1].u<g.loop[0])) x.fillRect(0,0,W,H); }
  // arpeggio bands, behind the notes, in their chord root's color
  g.shArpHits=[]; g.shChHits=[];
  for(const A of g.arps||[]){ if(A.b<Y.q0||A.a>=Y.q1) continue;
    const col=COL[((A.root-cur.key)%12+12)%12], a=Math.max(Y.hx,Y.xq(Math.max(A.a,Y.q0))-1.1*L), b=Math.min(W-2,Y.xq(Math.min(A.b,Y.q1-1e-6))+1.1*L), y0=yS-2.2*L, y1=tabBot+.8*L;
    x.fillStyle=col+T.bandA; x.strokeStyle=T.bandS(col); x.lineWidth=1.5; x.beginPath(); x.roundRect?x.roundRect(a,y0,b-a,y1-y0,10):x.rect(a,y0,b-a,y1-y0); x.fill(); x.stroke();
    x.font=font(700,11); x.textAlign='left'; x.textBaseline='alphabetic'; const t=`${A.name} arp.`, tw=x.measureText(t).width;
    if(b-a>tw+6){x.fillStyle=T.chipBg(col); x.fillRect(a+3,y0-7,tw+8,14); x.fillStyle=T.chipT(col); x.fillText(t,a+7,y0+4); g.shArpHits.push({x0:a,y0:y0-9,x1:a+tw+14,y1:y0+9,A});} }
  // staff and tab lines, the system's start, bar lines
  x.fillStyle=T.line;
  for(let p=0;p<=8;p+=2) x.fillRect(4,y(p)-.5,W-4-(.8*L),1);
  for(let s=1;s<=M.strings;s++) x.fillRect(4,tabY(s)-.5,W-4-(.8*L),1);
  x.fillRect(4,y(8),1.5,tabBot-y(8));
  for(const B of Y.bars){ for(const xb of [B.x1]){ x.fillRect(xb-.75,y(8),1.5,4*L); x.fillRect(xb-.75,tabTop,1.5,tabBot-tabTop); }
    if(B.last){x.fillRect(B.x1-4,y(8),3.5,4*L); x.fillRect(B.x1-4,tabTop,3.5,tabBot-tabTop); x.fillRect(B.x1-8,y(8),1.2,4*L); x.fillRect(B.x1-8,tabTop,1.2,tabBot-tabTop);} }
  // clef, key signature, time signature
  x.strokeStyle=ink; x.fillStyle=ink; gpGlyph(x,'clef',.9*L,y(8),L,2.3);
  x.beginPath(); x.arc(.9*L+1.05*L,y(8)+4.9*L,.26*L,0,7); x.fill();
  x.font=font(700,Math.round(L*1.05)); x.textAlign='center'; x.textBaseline='middle'; x.fillText('8',.9*L+1.45*L,y(8)+6.1*L);
  {const SH=[8,5,9,6,3,7,4], FL=[4,7,3,6,2,5,1]; for(let k=0;k<Math.abs(M.sig);k++) gpAcc(x,M.sig>0?1:-1,.8*L+3.4*L+k*1.05*L,y(M.sig>0?SH[k]:FL[k]),L);}
  const timeAt=(X,b)=>{x.fillStyle=ink; x.font=font(800,Math.round(L*2.25)); x.textAlign='center'; x.textBaseline='middle'; x.fillText(String(b.num),X,y(6)+1); x.fillText(String(b.den),X,y(2)+1);};
  if(Y.bars[0]&&!M.noTime0) timeAt(Y.hx-1.6*L,Y.bars[0]);
  Y.bars.forEach((B,k)=>{ if(k>0&&B.time) timeAt(B.x0+1.5*L,B); });
  x.font=font(700,Math.round(L*1.2)); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=ink;
  if(M.tuning) M.tuning.forEach((n,i)=>x.fillText(n,1.8*L,tabY(i+1)));
  else ['T','A','B'].forEach((t,i)=>x.fillText(t,1.8*L,(tabTop+tabBot)/2+(i-1)*1.35*L));
  {const t=[M.capo?`Capo ${M.capo}`:'',M.shift?`Sounds ${gpShiftWord(M.shift)}`:''].filter(Boolean).join(' · ');
    if(t){x.font=font(600,11); x.textAlign='left'; x.textBaseline='alphabetic'; x.fillStyle=dim; x.fillText(t,6,yS-3.9*L);} }
  // chord names where they change, the one still sounding at the page's start in brackets
  if(g.chords&&g.chords.some(c=>!c.none)){ x.textBaseline='alphabetic'; x.textAlign='left'; let right=-1e9;
    const pin=[...g.chords].reverse().find(c=>c.q<Y.q0-1e-9);
    const named=g.chords.filter(c=>c.q>=Y.q0-1e-9&&c.q<Y.q1-1e-9);
    if(pin&&!pin.none&&!(named[0]&&Math.abs(named[0].q-Y.q0)<1e-6)){x.font=font(700,13,true); x.fillStyle=dim; const t=`(${pin.name})`; x.fillText(t,Y.hx+2,16); right=Y.hx+2+x.measureText(t).width; g.shChHits.push({x0:Y.hx,y0:2,x1:right+4,y1:22,C:pin});}
    for(const ch of named){ if(ch.none) continue; const cx=Y.xq(ch.q)-.5*L; x.font=font(700,14,ch.src!=='file'); const t=ch.name+(ch.arp?' arp.':''), w=x.measureText(t).width;
      if(cx<right+8) continue; right=cx+w; x.fillStyle=ink; x.fillText(t,cx,16); g.shChHits.push({x0:cx-3,y0:2,x1:cx+w+4,y1:22,C:ch}); } }
  // the notes
  const ties=[]; let lastOn={}; // the last head on each string, voice by voice, for ties
  const FG=gpFingOn(), FGc=(n,u)=>{const f=gpFgOf(n,u); return f==null||(T.paper&&!f)?ink:GP_FC[f];}; // finger colors: the tab's frets and the note now take their finger's color
  const isNow=(B,it)=>{const q=B.q0+it.t/GP_TPQ; return nowQ>=q-1e-9&&nowQ<q+it.d/GP_TPQ-1e-9;};
  for(const B of Y.bars){
    x.font=font(600,Math.round(L*1.05)); x.textAlign='left'; x.textBaseline='alphabetic'; x.fillStyle=dim; x.fillText(String(B.bi+1),B.x0+3,y(8)-.7*L);
    for(const V of B.voices){
      const its=V.items, rb=B.two?(V.voice?2:6):4, X=it=>Y.xt(B,it.t);
      // where each stem ends: beamed groups share a sloped line, every stem at least its length
      const minLen=it=>2.6*L+Math.max(0,gpBeams(it.v)-1)*.75*L, top=it=>y(Math.max(...it.y)), bot=it=>y(Math.min(...it.y)), sx=it=>X(it)+(it.up?1:-1)*rx*.93;
      const natEnd=it=>{let e=it.up?top(it)-3.5*L:bot(it)+3.5*L; if(it.up) e=Math.min(e,y(4)+.01); else e=Math.max(e,y(4)-.01); if(!it.gr&&gpBeams(it.v)>2) e+=(it.up?-1:1)*(gpBeams(it.v)-2)*.8*L; return e;};
      for(const gr of V.groups){ const a=its[gr.a], b=its[gr.b], up=a.up, xa=sx(a), xb=sx(b);
        let ya=natEnd(a), yb=natEnd(b); const span=Math.max(1,xb-xa), sl=Math.max(-L/span,Math.min(L/span,(yb-ya)/span));
        let d=0; for(let i=gr.a;i<=gr.b;i++){const it=its[i], yl=ya+sl*(sx(it)-xa); d=up?Math.max(d,yl-(top(it)-minLen(it))):Math.min(d,yl-(bot(it)+minLen(it)));}
        gr.ya=ya-d; gr.sl=sl; gr.xa=xa; }
      for(const it of its){
        const Xi=X(it), now=isNow(B,it);
        if(it.rest){ x.fillStyle=it.b.voice?dim:ink; x.strokeStyle=x.fillStyle;
          if(it.full){gpRest(x,1,(B.x0+B.pad+B.x0+B.pad+B.iw)/2,y(rb+2)+L,L); continue;}
          gpRest(x,it.v,Xi,y(rb),L); for(let k=0;k<it.dot;k++){x.beginPath(); x.arc(Xi+(1.2+.55*k)*L,y(rb+1),.2*L,0,7); x.fill();} continue; }
        const up=it.up, ys=it.y.map(y), sX=sx(it);
        // heads, with a 2nd apart put on the other side of the stem
        let prev=null; const shift=it.heads.map(()=>0), order=up?it.y.map((_,i)=>i):it.y.map((_,i)=>it.y.length-1-i);
        for(const i of order){ if(prev!=null&&Math.abs(it.y[i]-it.y[prev])===1&&!shift[prev]) shift[i]=up?2*rx*.93:-2*rx*.93; prev=i; }
        // ledger lines
        x.fillStyle=ink; const lo=Math.min(...it.y), hi=Math.max(...it.y), lx=Xi-1.6*rx+Math.min(0,...shift), lw=Xi+1.6*rx+Math.max(0,...shift)-lx;
        for(let p=-2;p>=lo;p-=2) x.fillRect(lx,y(p)-.6,lw,1.2); for(let p=10;p<=hi;p+=2) x.fillRect(lx,y(p)-.6,lw,1.2);
        // accidentals, in columns to the left
        const cols=[]; it.heads.map((hd,i)=>({hd,i})).filter(o=>o.hd.show!=null).sort((a,b)=>it.y[b.i]-it.y[a.i]).forEach(o=>{
          let k=0; while(cols[k]!=null&&Math.abs(cols[k]-it.y[o.i])<6) k++; cols[k]=it.y[o.i];
          x.strokeStyle=x.fillStyle=ink; gpAcc(x,o.hd.show,Xi-rx-.9*L-(shift.some(v=>v<0)?2*rx:0)-k*1.1*L,ys[o.i],L); });
        it.heads.forEach((hd,i)=>{ const col=now&&!hd.dead?T.hi(FG?FGc(hd.n,B.u):COL[gpIv(hd.n)]):it.b.voice?T.v2:ink, hx=Xi+shift[i];
          head(hx,ys[i],it.v<=2,hd.dead,col);
          for(let k=0;k<it.dot;k++){x.fillStyle=ink; x.beginPath(); x.arc(Xi+Math.max(0,...shift)+rx+(.6+.55*k)*L,y(it.y[i]%2===0?it.y[i]+(up||!B.two?1:-1):it.y[i]),.2*L,0,7); x.fill();}
          if(hd.tie){const p=lastOn[V.voice+':'+hd.s]; ties.push({x0:p!=null?p:Y.bars[0].x0+.4*L,x1:hx,y:ys[i],up});}
          lastOn[V.voice+':'+hd.s]=hx; });
        // the stem, its flags
        if(it.v>=2){ const end=it.gr?it.gr.ya+it.gr.sl*(sX-it.gr.xa):natEnd(it); x.fillStyle=ink;
          const from=up?Math.max(...ys):Math.min(...ys); x.fillRect(sX-.65,Math.min(from,end),1.3,Math.abs(end-from));
          if(!it.gr&&gpBeams(it.v)){ x.strokeStyle=ink; x.lineWidth=1.6; for(let k=0;k<gpBeams(it.v);k++){ const s=up?1:-1, y0=end+s*k*.8*L;
            x.beginPath(); x.moveTo(sX,y0); x.bezierCurveTo(sX+.1*L,y0+s*.9*L,sX+1.05*L,y0+s*1.1*L,sX+.8*L,y0+s*2.3*L); x.stroke(); } } }
        if(it.va&&it.first&&(!it.gr||it.vaFirst)){x.font=font(700,11,true); x.fillStyle=dim; x.textAlign='center'; x.textBaseline='alphabetic'; x.fillText('8va',Xi,yS-3*L);}
      }
      // beams
      for(const gr of V.groups){ if(gr.a===gr.b) continue; const up=its[gr.a].up, bt=.5*L, yAt=xx=>gr.ya+gr.sl*(xx-gr.xa);
        const bar_=(xa,xb,k)=>{const o=(up?1:-1)*k*.8*L, y0=yAt(xa)+o, y1=yAt(xb)+o; x.beginPath(); x.moveTo(xa-.65,y0-(up?0:bt)); x.lineTo(xb+.65,y1-(up?0:bt)); x.lineTo(xb+.65,y1+(up?bt:0)); x.lineTo(xa-.65,y0+(up?bt:0)); x.closePath(); x.fill();};
        x.fillStyle=ink; const nb=i=>gpBeams(its[i].v), mx=Math.max(...its.slice(gr.a,gr.b+1).map(it=>gpBeams(it.v)));
        bar_(sx(its[gr.a]),sx(its[gr.b]),0);
        for(let k=1;k<mx;k++){ let i=gr.a; while(i<=gr.b){ if(nb(i)<=k){i++; continue;} let j=i; while(j+1<=gr.b&&nb(j+1)>k) j++;
          if(j>i) bar_(sx(its[i]),sx(its[j]),k); else {const L2=.95*L, left=i===gr.b||(i>gr.a&&its[i-1].dot); bar_(left?sx(its[i])-L2:sx(its[i]),left?sx(its[i]):sx(its[i])+L2,k);} i=j+1; } } }
      // tuplet numbers: on the beam when one beam holds the tuplet, else over a bracket
      for(const T of V.tups){ const a=its[T.a], b=its[T.b]; if(!a||!b) continue; const one=a.gr&&a.gr===b.gr&&a.gr.a===T.a&&a.gr.b===T.b, xm=(X(a)+X(b))/2;
        x.font=font(700,Math.round(L*1.15),true); x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=ink;
        if(one){const up=a.up, yb=a.gr.ya+a.gr.sl*(xm+(up?rx:-rx)-a.gr.xa); x.fillText(String(T.tup),xm+(up?rx:-rx),yb+(up?-1:1)*1.1*L+(up?0:.5*L));}
        else {const yy=Math.min(y(10),...its.slice(T.a,T.b+1).filter(i=>!i.rest).map(i=>y(Math.max(...i.y))-(i.up?4.2*L:1.4*L))); x.fillRect(X(a)-rx,yy,1,.6*L); x.fillRect(X(b)+rx,yy,1,.6*L); x.fillRect(X(a)-rx,yy,xm-X(a)+rx-.8*L,1); x.fillRect(xm+.8*L,yy,X(b)+rx-xm-.8*L,1); x.fillText(String(T.tup),xm,yy);} }
    }
  }
  // ties: opposite the stems
  x.strokeStyle=ink; x.lineWidth=1.4;
  for(const T of ties){ const s=T.up?1:-1, y0=T.y+s*.75*L; x.beginPath(); x.moveTo(T.x0+.6*L,y0); x.quadraticCurveTo((T.x0+T.x1)/2,y0+s*.9*L,T.x1-.6*L,y0); x.stroke(); }
  // the tab: frets where each note is played, with how it's played
  const prevTab={};
  for(const B of Y.bars) for(const V of B.voices) for(const it of V.items){ if(it.rest) continue; const Xi=Y.xt(B,it.t), now=isNow(B,it);
    for(const hd of it.heads){ const n=hd.n, ty=tabY(n.s); let t=hd.dead?'x':String(n.f);
      if(hd.tie) t=`(${t})`; else if(n.ghost) t=`(${t})`; else if(n.harm) t=`<${t}>`;
      if(!it.first&&hd.tie){prevTab[n.s]={x:Xi,n}; continue;} // a piece of a longer note: nothing new to fret
      x.font=font(700,Math.round(L*1.3)); x.textAlign='center'; x.textBaseline='middle'; const w=x.measureText(t).width+4;
      if(now&&!hd.dead&&!hd.tie){const cc=FG?FGc(n,B.u):COL[gpIv(n)]; x.fillStyle=cc; x.beginPath(); x.roundRect?x.roundRect(Xi-w/2-1,ty-.75*L,w+2,1.5*L,.7*L):x.rect(Xi-w/2-1,ty-.75*L,w+2,1.5*L); x.fill(); x.fillStyle=cc===ink&&T.paper?'#FFFFFF':'#14110d';}
      else {x.fillStyle=T.tabBg; x.fillRect(Xi-w/2,ty-.65*L,w,1.3*L); x.fillStyle=hd.tie?dim:FG&&!hd.dead&&gpFgOf(n,B.u)>0?T.hi(FGc(n,B.u)):ink;}
      x.fillText(t,Xi,ty+.5); if(LS.R) lsTabMark(x,B.q0+it.t/GP_TPQ,n,Xi,ty,L);
      const P=prevTab[n.s]; x.strokeStyle=ink; x.fillStyle=ink; x.lineWidth=1.3;
      if(P&&P.n.hammer&&!hd.tie&&Xi>P.x){x.beginPath(); x.moveTo(P.x+.3*L,ty-.9*L); x.quadraticCurveTo((P.x+Xi)/2,ty-2*L,Xi-.3*L,ty-.9*L); x.stroke(); x.font=font(700,10); x.textBaseline='alphabetic'; x.fillText(n.f>P.n.f?'h':'p',(P.x+Xi)/2,ty-1.75*L);}
      if(P&&(P.n.slide==='shift'||P.n.slide==='legato')&&!hd.tie&&Xi>P.x){const up=n.f>P.n.f; x.beginPath(); x.moveTo(P.x+.9*L,ty+(up?.4:-.4)*L); x.lineTo(Xi-.9*L,ty+(up?-.4:.4)*L); x.stroke();}
      if(n.bend&&!hd.tie){const B2=gpBendTo(n); x.beginPath(); x.moveTo(Xi+.7*L,ty); x.quadraticCurveTo(Xi+1.4*L,ty,Xi+1.4*L,ty-1.3*L); x.stroke(); x.font=font(700,10); x.textAlign='left'; x.textBaseline='alphabetic'; x.fillText(B2.word,Xi+1.6*L,ty-1.1*L);}
      if(n.vib&&!hd.tie){x.font=font(700,12); x.textAlign='left'; x.textBaseline='middle'; x.fillText('~',Xi+.8*L,ty-.9*L);}
      prevTab[n.s]={x:Xi,n}; }
    if(it.first&&it.heads.some(hd=>hd.n.pm)){x.font=font(700,10); x.textAlign='center'; x.textBaseline='alphabetic'; x.fillStyle=dim; x.fillText('P.M.',Xi,tabTop-.7*L);} }
  // the count under every note: the beat's number on it, then e & a or trip let
  for(const B of Y.bars){ const seen=new Set();
    for(const V of B.voices) for(const it of V.items){ if(seen.has(it.t)||(V.voice&&it.rest)) continue; seen.add(it.t);
      const c_=it.count, m=/^(\d+)(?: (e|&|a|trip|let))?$/.exec(c_), held=!it.rest&&it.heads.every(h=>h.tie);
      if(!m) continue; const on=!m[2], t=on?m[1]:m[2], Xi=Y.xt(B,it.t);
      x.font=font(on?800:600,Math.round(L*1.25)); x.textAlign='center'; x.textBaseline='alphabetic';
      x.fillStyle=isNow(B,it)?T.now:it.rest||held?T.cRest:on?ink:T.cOff;
      x.fillText(it.rest||held?`(${t})`:t,Xi,cy); } }
  // the words, under the count: each syllable starts at its note, pushed right where the one before needs the room; the one sung now in gold
  if(M.lyr&&M.lyr.length){ x.font=font(500,Math.round(L*1.4),true); x.textAlign='left'; x.textBaseline='alphabetic'; let right=-1e9;
    M.lyr.forEach((l,i)=>{ const w=x.measureText(l.text).width, lx=Math.max(Y.xq(l.q)-.5*L,right+(right>-1e9?.6*L:0)), nx=M.lyr[i+1];
      const now=nowQ>=l.q-1e-9&&(nx?nowQ<nx.q-1e-9:nowQ<Y.q1); x.fillStyle=now?T.now:T.lyr;
      x.fillText(l.text,lx,Y.ly); right=lx+w; }); }
  // the loop's edges in gold, the now line in white
  if(g.loop&&gpLoopBeats()){ const [qa,qb]=gpLQ(); x.fillStyle=T.loop;
    if(qa>=Y.q0-1e-9&&qa<Y.q1-1e-9) x.fillRect(gpSheetEdge(Y,qa)-1.5,yS-2.6*L,3,cy-yS+2.8*L); if(qb>Y.q0+1e-9&&qb<=Y.q1+1e-9) x.fillRect(gpSheetEdge(Y,qb,true)-1.5,yS-2.6*L,3,cy-yS+2.8*L); }
  else if(g.loop){ x.fillStyle=T.loop; for(const B of Y.bars){ if(B.u===g.loop[0]) x.fillRect(B.x0+.6*L-1.5,yS-2.6*L,3,cy-yS+2.8*L); if(B.u===g.loop[1]) x.fillRect(B.x1-1.5,yS-2.6*L,3,cy-yS+2.8*L);} }
  if(g.sel&&g.sel.b>Y.q0+1e-9&&g.sel.a<Y.q1-1e-9&&Y.bars.length){ // Select's beats
    const a=g.sel.a>Y.q0+1e-9?gpSheetEdge(Y,g.sel.a):Y.bars[0].x0, b=g.sel.b<Y.q1-1e-9?gpSheetEdge(Y,g.sel.b,true):Y.bars[Y.bars.length-1].x1;
    x.fillStyle=T.selF; x.fillRect(a,yS-2.6*L,b-a,cy-yS+3.2*L); x.strokeStyle=T.selS; x.lineWidth=2; x.strokeRect(a,yS-2.6*L,b-a,cy-yS+3.2*L); }
  if(nowQ>=Y.q0-1e-9&&nowQ<Y.q1){ const nx=Y.xq(nowQ); x.fillStyle=T.nowLine; x.fillRect(nx-1,yS-2.6*L,2,cy-yS+3*L);
    x.beginPath(); x.moveTo(nx-5,yS-3.3*L); x.lineTo(nx+5,yS-3.3*L); x.lineTo(nx,yS-2.6*L); x.closePath(); x.fill(); }
  return Y;
}
function gpSheetEdge(Y,q,end){ // x of a place on a line of the notation: its bar line at a bar's edge, else just before that beat's notes
  const e=1e-6;
  for(const B of Y.bars){ const b1=B.q0+B.len/GP_TPQ;
    if(!end&&Math.abs(q-B.q0)<e) return B.x0+.6*Y.L; if(end&&Math.abs(q-b1)<e) return B.x1;
    if(q>B.q0+e&&q<b1-e) return Y.xt(B,(q-B.q0)*GP_TPQ)-.9*Y.L; }
  return q<=Y.q0?Y.hx:Y.bars.length?Y.bars[Y.bars.length-1].x1:0;
}
function gpSheetQx(clientX,c){ // the place in the song under x on a line of the notation (not snapped to a note)
  const g=st.gp, Y=c&&(c._Y||c.id==='gpsheet'&&g&&g.sheet&&g.sheet.Y); if(!Y||!Y.bars.length) return null;
  const X=clientX-c.getBoundingClientRect().left, B=Y.bars.find(b=>X<b.x1)||Y.bars[Y.bars.length-1];
  return B.q0+Math.max(0,Math.min(B.len-1,(X-B.x0-B.pad)/B.iw*B.len))/GP_TPQ;
}
function gpSheetQAt(clientX,c){ // the beat nearest a click on a line of the notation, as a place in the song
  c=c||document.getElementById('gpsheet'); const g=st.gp, Y=c&&(c._Y||c.id==='gpsheet'&&g&&g.sheet&&g.sheet.Y); if(!c||!Y) return null;
  const X=clientX-c.getBoundingClientRect().left, B=Y.bars.find(b=>X<b.x1)||Y.bars[Y.bars.length-1]; if(!B) return null;
  let best=B.q0, bd=1e9; for(const V of B.voices) for(const it of V.items){const d=Math.abs(Y.xt(B,it.t)-X); if(d<bd){bd=d; best=B.q0+it.t/GP_TPQ;}}
  return best;
}
