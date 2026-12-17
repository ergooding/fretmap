// gpread: a small Guitar Pro reader for the note highway (3, 4 and 5; 6 and 7/8 through gpReadContainer below). No dependencies,
// runs in the browser or Node. Reads only what the highway needs: tracks and tunings, bars and time signatures, repeats, tempo
// changes, and each beat's notes with their techniques. GP3-5 details follow PyGuitarPro (LGPL) and TuxGuitar's readers.
(function(root){
// ---- Guitar Pro 6 (.gpx) and 7/8 (.gp): one XML score (GPIF) in two containers. A .gpx is BCFZ, Guitar Pro's own
// compression, around BCFS, a small file system of 4 KB sectors; a .gp is a zip. gpReadGpif reads the XML into the same
// song gpRead makes from a .gp5, so everything after it works unchanged. Format details follow alphaTab's readers (MPL).
function gpBcfz(u8){ // BCFZ: after "BCFZ" and the unpacked length, bit flags: 0 = up to 3 bytes as they are, 1 = copy from earlier
  const want=new DataView(u8.buffer,u8.byteOffset,u8.byteLength).getInt32(4,true);
  if(!(want>0&&want<256e6)) throw new Error('the Guitar Pro 6 file is damaged');
  const out=new Uint8Array(want), end=u8.length*8; let o=0, p=64;
  const EOF={}, bit=()=>{if(p>=end) throw EOF; const b=(u8[p>>3]>>(7-(p&7)))&1; p++; return b;};
  const bits=n=>{let v=0; for(let i=0;i<n;i++) v=(v<<1)|bit(); return v;};   // high bit first
  const rbits=n=>{let v=0; for(let i=0;i<n;i++) v|=bit()<<i; return v;};      // low bit first
  try{ while(o<want){
    if(bit()){const w=bits(4), off=rbits(w), n=Math.min(off,rbits(w)), src=o-off; if(src<0) throw new Error('the Guitar Pro 6 file is damaged'); for(let i=0;i<n&&o<want;i++) out[o++]=out[src+i];}
    else for(let n=rbits(2),i=0;i<n&&o<want;i++) out[o++]=bits(8);
  } }catch(e){ if(e!==EOF) throw e; } // Guitar Pro's own files may stop a little short of the length they give
  return out.subarray(0,o);
}
function gpBcfs(u8){ // BCFS: sector 1 on holds the file entries (type 2: a name, a size, then the numbers of its sectors)
  const d=u8.subarray(4), dv=new DataView(d.buffer,d.byteOffset,d.byteLength), SS=0x1000, files={};
  for(let off=SS;off+SS<=d.length;off+=SS){
    if(dv.getInt32(off,true)!==2) continue;
    let name=''; for(let i=0;i<127&&d[off+4+i];i++) name+=String.fromCharCode(d[off+4+i]);
    const size=dv.getInt32(off+0x8c,true), f=new Uint8Array(Math.max(0,size)); let o=0;
    for(let k=0,sec;o<size&&off+0x94+4*k+4<=d.length&&(sec=dv.getInt32(off+0x94+4*k,true))>0;k++){const part=d.subarray(sec*SS,Math.min(d.length,sec*SS+SS)), n=Math.min(part.length,size-o); f.set(part.subarray(0,n),o); o+=n;}
    files[name]=f;
  }
  return files;
}
// Raw deflate (RFC 1951), for the zip around a .gp; a small synchronous inflater, so reading a file stays one call.
function gpInflate(src,size){
  let out=new Uint8Array(size||Math.max(1024,src.length*4)), o=0, p=0, bb=0, bn=0;
  const grow=n=>{if(o+n<=out.length) return; const x=new Uint8Array(Math.max(out.length*2,o+n)); x.set(out); out=x;};
  const bits=n=>{while(bn<n){if(p>=src.length) throw new Error('the Guitar Pro file ends early, so it may be damaged'); bb|=src[p++]<<bn; bn+=8;} const v=bb&((1<<n)-1); bb>>>=n; bn-=n; return v;};
  const table=lens=>{const cnt=new Uint16Array(16), offs=new Uint16Array(16), sym=new Uint16Array(lens.length); for(const l of lens) cnt[l]++; cnt[0]=0; for(let i=1;i<16;i++) offs[i]=offs[i-1]+cnt[i-1]; lens.forEach((l,i)=>{if(l) sym[offs[l]++]=i;}); return {cnt,sym};};
  const decode=t=>{let code=0, first=0, idx=0; for(let l=1;l<16;l++){code|=bits(1); const c=t.cnt[l]; if(code-first<c) return t.sym[idx+code-first]; idx+=c; first=(first+c)<<1; code<<=1;} throw new Error('the Guitar Pro file is damaged');};
  const LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DE=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  let fixed=null, last=0;
  while(!last){
    last=bits(1); const type=bits(2);
    if(type===0){bb=0; bn=0; if(p+4>src.length) throw new Error('the Guitar Pro file is damaged'); const len=src[p]|src[p+1]<<8; p+=4; grow(len); out.set(src.subarray(p,p+len),o); o+=len; p+=len; continue;}
    let lt, dt;
    if(type===1){ if(!fixed){const l=new Array(288).fill(8,0,144).fill(9,144,256).fill(7,256,280).fill(8,280,288); fixed=[table(l),table(new Array(30).fill(5))];} [lt,dt]=fixed; }
    else if(type===2){
      const hl=bits(5)+257, hd=bits(5)+1, hc=bits(4)+4, ORD=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15], cl=new Array(19).fill(0);
      for(let i=0;i<hc;i++) cl[ORD[i]]=bits(3);
      const ct=table(cl), L=[];
      while(L.length<hl+hd){const s=decode(ct); if(s<16) L.push(s); else if(s===16){const r=L[L.length-1], n=3+bits(2); for(let i=0;i<n;i++) L.push(r);} else {const n=s===17?3+bits(3):11+bits(7); for(let i=0;i<n;i++) L.push(0);}}
      lt=table(L.slice(0,hl)); dt=table(L.slice(hl,hl+hd));
    } else throw new Error('the Guitar Pro file is damaged');
    for(;;){
      const s=decode(lt);
      if(s<256){grow(1); out[o++]=s; continue;}
      if(s===256) break;
      const len=LB[s-257]+bits(LE[s-257]), ds=decode(dt), dist=DB[ds]+bits(DE[ds]);
      if(dist>o) throw new Error('the Guitar Pro file is damaged');
      grow(len); for(let i=0;i<len;i++,o++) out[o]=out[o-dist];
    }
  }
  return out.subarray(0,o);
}
const gpUtf8=u8=>{ if(typeof TextDecoder!=='undefined') return new TextDecoder('utf-8').decode(u8);
  let s='', i=0; while(i<u8.length){const c=u8[i++]; s+=String.fromCodePoint(c<0x80?c:c<0xe0?(c&31)<<6|u8[i++]&63:c<0xf0?(c&15)<<12|(u8[i++]&63)<<6|u8[i++]&63:(c&7)<<18|(u8[i++]&63)<<12|(u8[i++]&63)<<6|u8[i++]&63);} return s; };
function gpUnzip(u8){ // the zip's central directory, then each entry: stored or deflated
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength), files={}; let e=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--) if(dv.getUint32(i,true)===0x06054b50){e=i;break;}
  if(e<0) throw new Error('the Guitar Pro 7 file is damaged (its zip directory is missing)');
  let p=dv.getUint32(e+16,true);
  for(let n=dv.getUint16(e+10,true),k=0;k<n&&p+46<=u8.length;k++){
    if(dv.getUint32(p,true)!==0x02014b50) break;
    const meth=dv.getUint16(p+10,true), csz=dv.getUint32(p+20,true), usz=dv.getUint32(p+24,true), nl=dv.getUint16(p+28,true), xl=dv.getUint16(p+30,true), cl=dv.getUint16(p+32,true), lo=dv.getUint32(p+42,true);
    const name=gpUtf8(u8.subarray(p+46,p+46+nl)); p+=46+nl+xl+cl;
    const at=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true), raw=u8.subarray(at,at+csz);
    files[name]=()=>meth===0?raw:meth===8?gpInflate(raw,usz):(()=>{throw new Error('the Guitar Pro file uses a zip method fretmap can’t read');})();
  }
  return files;
}
// A small XML reader: elements {n, a (attributes), c (child elements), t (text)}. GPIF has no mixed content worth keeping.
function gpXml(s){
  const ent=x=>x.indexOf('&')<0?x:x.replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(e[1]==='x'||e[1]==='X'?parseInt(e.slice(2),16):+e.slice(1)):{lt:'<',gt:'>',amp:'&',quot:'"',apos:"'"}[e.toLowerCase()]);
  const root={n:'#',a:{},c:[],t:''}, stack=[root];
  const re=/<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/([^\s>]+)\s*>|<([^\s/>!?]+)([^>]*?)(\/?)>|([^<]+)/g;
  let m;
  while((m=re.exec(s))){
    const top=stack[stack.length-1];
    if(m[1]!=null) top.t+=m[1];
    else if(m[2]){ if(stack.length>1) stack.pop(); }
    else if(m[3]){
      const el={n:m[3],a:{},c:[],t:''}; let am; const ar=/([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
      while((am=ar.exec(m[4]))) el.a[am[1]]=ent(am[3]??am[4]);
      top.c.push(el); if(!m[5]) stack.push(el);
    }
    else if(m[6]) top.t+=ent(m[6]);
  }
  return root;
}
function gpReadGpif(xml,format){
  const X=gpXml(xml), G=X.c.find(e=>e.n==='GPIF');
  if(!G) throw new Error('it isn’t a Guitar Pro file (no score inside)');
  const kid=(e,n)=>e&&e.c.find(x=>x.n===n), kids=(e,n)=>e?e.c.filter(x=>x.n===n):[], txt=e=>e?e.t.trim():'';
  const at=(e,...path)=>{for(const n of path) e=kid(e,n); return e;}, T=(e,...path)=>txt(at(e,...path));
  const ids=s=>s?s.split(/\s+/).filter(Boolean).map(Number):[];
  const byId=(name,item)=>{const o={}; for(const e of kids(kid(G,name),item)) o[e.a.id]=e; return o;};
  const props=e=>{const o={}; for(const p of kids(kid(e,'Properties'),'Property')) o[p.a.name]=p; return o;};
  const on=p=>!!p&&(!!kid(p,'Enable')||/^true$/i.test(T(p,'Enable')));
  const S=kid(G,'Score'), MT=kid(G,'MasterTrack');
  const song={format,version:format==='gpx'?'Guitar Pro 6':'Guitar Pro 7',tracks:[],bars:[],tempos:[],
    title:T(S,'Title'),subtitle:T(S,'SubTitle'),artist:T(S,'Artist'),album:T(S,'Album'),words:T(S,'Words'),music:T(S,'Music'),
    copyright:T(S,'Copyright'),tab:T(S,'Tabber'),instructions:T(S,'Instructions')};
  const TR=byId('Tracks','Track'), BARS=byId('Bars','Bar'), VOI=byId('Voices','Voice'), BEATS=byId('Beats','Beat'), NOTES=byId('Notes','Note'), RHY=byId('Rhythms','Rhythm');
  const tOrder=ids(T(MT,'Tracks')); const tIds=tOrder.length?tOrder:Object.keys(TR).map(Number);
  // tracks: tuning (GPIF lists it low to high; the song keeps string 1, the highest, first), capo, drums
  const diag=[], barAt=[]; let nStaves=0; // MasterBar's Bars list one bar per staff (a Guitar Pro 7 piano has two); a track reads its first
  for(const id of tIds){
    const t=TR[id], ns=Math.max(1,kids(kid(t,'Staves'),'Staff').length); nStaves+=ns; if(!t) continue; barAt.push(nStaves-ns);
    const staff=at(t,'Staves','Staff'), P={...props(t),...props(staff)};
    const pit=ids(T(P.Tuning,'Pitches')), gm=kid(t,'GeneralMidi')||at(t,'MidiConnection');
    const perc=/drm|drum|perc/i.test((kid(t,'Instrument')||{a:{}}).a.ref||'')||/drumkit/i.test(T(t,'InstrumentSet','Type'))||(gm&&gm.a.table==='Percussion')||T(gm,'PrimaryChannel')==='9';
    const tr={name:T(t,'Name'),perc:!!perc,beats:[],tuning:perc?[]:pit.slice().reverse(),frets:24,capo:+T(P.CapoFret,'Fret')||0};
    song.tracks.push(tr);
    const names={}; for(const it of kids(at(P.DiagramCollection,'Items'),'Item')) names[it.a.id]=(it.a.name||'').trim(); diag.push(names);
  }
  // bars: time signature, repeats (count = times played, so close = count - 1), alternate endings as a mask, sections
  const MB=kids(kid(G,'MasterBars'),'MasterBar'), TPQ=960; let tick=0, prev=null;
  const k0=at(MB[0],'Key'); song.keySig=+T(k0,'AccidentalCount')||0;
  MB.forEach((mb,b)=>{
    const tm=/^(\d+)\/(\d+)$/.exec(T(mb,'Time')), rp=kid(mb,'Repeat'), sec=kid(mb,'Section');
    const h={num:tm?+tm[1]:prev?prev.num:4,den:tm?+tm[2]:prev?prev.den:4,open:!!rp&&rp.a.start==='true',close:rp&&rp.a.end==='true'?Math.max(1,(+rp.a.count||2)-1):0,alt:0,
      marker:sec?(T(sec,'Text')||T(sec,'Letter')):'',feel:{Triplet8th:8,Triplet16th:16}[T(mb,'TripletFeel')]||0};
    for(const n of ids(T(mb,'AlternateEndings'))) if(n>=1&&n<=8) h.alt|=1<<(n-1);
    h.start=tick; h.len=Math.round(h.num*TPQ*4/h.den); song.bars.push(h); prev=h; tick+=h.len;
  });
  // tempo: "bpm unit", the unit 1 = eighth, 2 = quarter, 3 = dotted quarter, 4 = half, 5 = dotted half; kept in quarters
  for(const a of kids(at(MT,'Automations'),'Automation')){
    if(T(a,'Type')!=='Tempo') continue;
    const v=T(a,'Value').split(/\s+/), bpm=+v[0]*({1:.5,2:1,3:1.5,4:2,5:3}[v[1]]||1), h=song.bars[+T(a,'Bar')||0];
    if(bpm>0&&h) song.tempos.push({t:h.start+Math.round(Math.max(0,Math.min(1,+T(a,'Position')||0))*h.len),bpm:Math.round(bpm*100)/100});
  }
  song.tempos.sort((a,b)=>a.t-b.t);
  song.tempo=song.tempos.length&&song.tempos[0].t===0?song.tempos[0].bpm:120;
  if(song.tempos.length&&song.tempos[0].t===0) song.tempos.shift(); // gpRead keeps the opening tempo in song.tempo, changes in tempos
  // the notes
  const VAL={Whole:1,Half:2,Quarter:4,Eighth:8,'16th':16,'32nd':32,'64th':64,'128th':128};
  const rhythm={}; for(const id in RHY){
    const r=RHY[id], v=VAL[T(r,'NoteValue')]||4, dots=+((kid(r,'AugmentationDot')||{a:{}}).a.count||0);
    let d=TPQ*4/v*(dots===1?1.5:dots===2?1.75:dots===3?1.875:1), tup=0;
    for(const tn of ['PrimaryTuplet','SecondaryTuplet']){const e=kid(r,tn); if(e&&+e.a.num>0&&+e.a.den>0&&+e.a.num!==+e.a.den){d=d*+e.a.den/+e.a.num; if(!tup) tup=+e.a.num;}}
    rhythm[id]={d,v,dots,tup};
  }
  const SLIDE=f=>f&2?'legato':f&1?'shift':f&4?'outDown':f&8?'outUp':f&0x10?'inBelow':f&0x20?'inAbove':null;
  const HARM={Natural:'N',Artificial:'A',Pinch:'P',Tap:'T',Semi:'S',Feedback:'A'}, LH={P:0,I:1,M:2,A:3,C:4};
  const TREM={'1/2':1,'1/4':2,'1/8':3};
  const fl=(P,n)=>+T(P[n],'Float');
  song.tracks.forEach((tr,ti)=>{
    const last={}, nStr=tr.tuning.length;
    MB.forEach((mb,b)=>{
      const h=song.bars[b], bar=BARS[ids(T(mb,'Bars'))[barAt[ti]]]; if(!bar) return;
      ids(T(bar,'Voices')).forEach((vid,voice)=>{
        const V=VOI[vid]; if(vid<0||!V) return;
        let t=h.start, grace=[];
        for(const bid of ids(T(V,'Beats'))){
          const B=BEATS[bid]; if(!B) continue;
          const R=rhythm[(kid(B,'Rhythm')||{a:{}}).a.ref]||{d:TPQ,v:4,dots:0,tup:0}, BP=props(B);
          const notes=[];
          for(const nid of ids(T(B,'Notes'))){
            const N=NOTES[nid]; if(!N) continue;
            const P=props(N), sx=T(P.String,'String'), tie=kid(N,'Tie');
            let n;
            if(tr.perc) n={s:1,f:+T(P.Midi,'Number')||0};
            else{ if(sx===''||!nStr) continue; const si=+sx; if(si<0||si>=nStr) continue; n={s:nStr-si,f:+T(P.Fret,'Fret')||0}; }
            if(tie&&tie.a.destination==='true'){n.tie=true; if(T(P.Fret,'Fret')===''&&last[n.s]!=null) n.f=last[n.s];}
            if(on(P.Muted)) n.dead=true;
            if(kid(N,'AntiAccent')) n.ghost=true;
            const ac=+T(N,'Accent')||0; if(ac&1) n.stacc=true; if(ac&4) n.accent=2; else if(ac&8) n.accent=1;
            if(on(P.PalmMuted)) n.pm=true;
            if(kid(N,'LetRing')) n.ring=true;
            if(kid(N,'Vibrato')) n.vib=true;
            if(on(P.HopoOrigin)) n.hammer=true;
            if(P.Slide){const s_=SLIDE(+T(P.Slide,'Flags')||0); if(s_) n.slide=s_;}
            if(on(P.Bended)){
              const pts=[{pos:0,val:fl(P,'BendOriginValue')/50}];
              if(P.BendMiddleValue){const mv=fl(P,'BendMiddleValue')/50; pts.push({pos:(P.BendMiddleOffset1?fl(P,'BendMiddleOffset1'):50)/100,val:mv}); if(P.BendMiddleOffset2&&fl(P,'BendMiddleOffset2')!==fl(P,'BendMiddleOffset1')) pts.push({pos:fl(P,'BendMiddleOffset2')/100,val:mv});}
              pts.push({pos:(P.BendDestinationOffset?fl(P,'BendDestinationOffset'):100)/100,val:(P.BendDestinationValue?fl(P,'BendDestinationValue'):pts[pts.length-1].val*50)/50});
              n.bend=pts.map(q=>({pos:Math.max(0,Math.min(1,q.pos||0)),val:q.val||0}));
            }
            const ht=T(P.HarmonicType,'HType'); if(ht&&ht!=='NoHarmonic') n.harm=HARM[ht]||'H';
            const lf=T(N,'LeftFingering'); if(lf in LH) n.lh=LH[lf];
            const tl=T(N,'Trill'); if(tl!=='') n.trill=+tl;
            const tm=TREM[T(B,'Tremolo')]; if(tm) n.trem=tm;
            if(!n.dead) last[n.s]=n.f;
            notes.push(n);
          }
          if(kid(B,'GraceNotes')){ grace=notes; continue; } // a grace note takes no time in the bar: it goes on the next beat's note
          const beat={bar:b,t:Math.round(t),d:Math.round(R.d),notes,voice,v:R.v};
          if(R.dots) beat.dot=R.dots; if(R.tup) beat.tup=R.tup;
          if(!notes.length) beat.rest=true;
          {const ly=kids(kid(B,'Lyrics'),'Line').map(e=>gpLyrChunk(e.t)); if(ly.some(Boolean)) beat.lyr=ly;}
          for(const gn of grace){const m=notes.find(n=>n.s===gn.s)||notes[0]; if(m&&!gn.dead) m.grace={f:gn.f};} grace=[];
          const ch=T(B,'Chord'); if(ch!==''&&diag[ti][ch]) beat.chordName=diag[ti][ch];
          const ft=T(B,'FreeText'); if(ft) beat.text=ft;
          const pk=T(BP.PickStroke,'Direction'); if(pk) beat.pick=/up/i.test(pk)?'up':'down';
          const br=T(BP.Brush,'Direction'); if(br) beat.stroke=/up/i.test(br)?'up':'down';
          if(on(BP.Slapped)) beat.slap=1; else if(on(BP.Popped)) beat.slap=2;
          if(on(BP.WhammyBar)) beat.whammy=true;
          tr.beats.push(beat); t+=R.d;
        }
      });
    });
    tr.beats.sort((a,b)=>a.t-b.t||a.voice-b.voice);
  });
  { // lyrics: on the beats (Guitar Pro 7 and 8 write each syllable there), else a track's lines of text from a bar (Offset, from 0)
    const on=song.tracks.findIndex(tr=>tr.beats.some(b=>b.lyr));
    if(on>=0) song.lyrics={ti:on};
    else tIds.filter(id=>TR[id]).forEach((id,ti)=>{ if(song.lyrics) return; const L=kids(kid(TR[id],'Lyrics'),'Line').map(l=>({bar:+T(l,'Offset')||0,text:txt(kid(l,'Text'))}));
      if(L.some(l=>l.text)) gpLyrApply(song,ti,L); });
  }
  return song;
}
// Lyrics, as Guitar Pro lays them out: up to five lines, each starting at a bar of one track; the words split into syllables at
// spaces, line breaks and hyphens (the hyphen stays on its syllable), [comments] dropped, + joins two words onto one note; then one
// syllable per beat of that track's first voice that isn't a rest, in the order the bars are written (alphaTab does the same).
// Each such beat gets lyr: one entry per line ('' where that line has none); song.lyrics = {ti} names the track.
function gpLyrChunk(x){ x=String(x||'').replace(/\+/g,' ').trim(); return x==='-'?'':x; }
function gpLyrSplit(text){
  const out=[]; let w='';
  const end=()=>{const c=gpLyrChunk(w); if(c) out.push(c); w='';};
  const t=String(text||'').replace(/\[[^\]]*\]/g,' ');
  for(const ch of t){ if(/\s/.test(ch)) end(); else if(ch==='-'){w+=ch; end();} else w+=ch; }
  end(); return out;
}
function gpLyrApply(song,ti,lines){
  const tr=song.tracks[ti]; if(!tr) return;
  const beats=tr.beats.filter(b=>!b.voice&&!b.rest&&b.notes.length).sort((a,b)=>a.bar-b.bar||a.t-b.t);
  let any=false;
  lines.forEach((L,li)=>{ const ch=gpLyrSplit(L.text); if(!ch.length||L.bar<0) return;
    let k=beats.findIndex(b=>b.bar>=L.bar); if(k<0) return;
    for(const c of ch){ const b=beats[k++]; if(!b) break; (b.lyr=b.lyr||[])[li]=c; any=true; } });
  for(const b of tr.beats) if(b.lyr) for(let i=0;i<b.lyr.length;i++) if(b.lyr[i]==null) b.lyr[i]='';
  if(any) song.lyrics={ti};
}
function gpReadContainer(u8){
  const head=String.fromCharCode(...u8.subarray(0,4));
  let files, fmt;
  if(head==='BCFZ'){files=gpBcfs(gpBcfz(u8)); fmt='gpx';}
  else if(head==='BCFS'){files=gpBcfs(u8); fmt='gpx';}
  else{ const z=gpUnzip(u8), k=Object.keys(z).find(n=>/(^|\/)score\.gpif$/i.test(n)); if(!k) throw new Error('it isn’t a Guitar Pro 7 or 8 file (no score inside the zip)'); files={'score.gpif':z[k]()}; fmt='gp'; }
  const x=files['score.gpif']; if(!x) throw new Error('it isn’t a Guitar Pro 6 file (no score inside)');
  return gpReadGpif(gpUtf8(x),fmt);
}
function gpRead(buf){
  const u8=buf instanceof Uint8Array?buf:new Uint8Array(buf), dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
  let p=0, where=''; // where names the part being read, for the error a short file gives
  const need=n=>{if(p+n>u8.length) throw new Error(`the file ends early${where}, so it may be damaged`);};
  const U8=()=>{need(1);return u8[p++];}, I8=()=>{need(1);return dv.getInt8(p++);}, BOOL=()=>U8()!==0;
  const I16=()=>{need(2);const v=dv.getInt16(p,true);p+=2;return v;}, I32=()=>{need(4);const v=dv.getInt32(p,true);p+=4;return v;};
  const SKIP=n=>{need(n);p+=n;};
  const dec=typeof TextDecoder!=='undefined'?new TextDecoder('windows-1252'):{decode:a=>String.fromCharCode(...a)}; // names are Windows text
  const STR=(len,size)=>{need(size);const s=dec.decode(u8.subarray(p,p+Math.min(len,size)));p+=size;return s;};
  const BSTR=size=>{const len=U8();return STR(len,size);};           // byte length, then a fixed-size field
  const IBSTR=()=>{const n=I32();const len=U8();return STR(len,Math.max(0,n-1));}; // int size, then byte length
  const ISTR=()=>{const n=I32();return STR(n,n);};

  const head=String.fromCharCode(...u8.subarray(0,4));
  if(head==='BCFZ'||head==='BCFS'||head==='PK\x03\x04') return gpReadContainer(u8); // Guitar Pro 6 (.gpx) or 7/8 (.gp)
  if(u8.length<31) throw new Error('it isn’t a Guitar Pro file');
  const ver=BSTR(30), m=/^(FICHIER GUITAR PRO|CLIPBOARD) [vL]?(\d)\.(\d+)/.exec(ver);
  if(!m||+m[2]<3||+m[2]>5) throw new Error('it isn’t a Guitar Pro file');
  const V=+m[2], sub=+m[3], v500=V===5&&sub===0, clip=m[1]==='CLIPBOARD';
  if(clip) throw new Error('it’s a Guitar Pro clipboard file, not a song');
  const song={format:'gp'+V,version:ver,tracks:[],bars:[],tempos:[]};

  // info
  song.title=IBSTR(); song.subtitle=IBSTR(); song.artist=IBSTR(); song.album=IBSTR(); song.words=IBSTR();
  if(V===5) song.music=IBSTR();
  song.copyright=IBSTR(); song.tab=IBSTR(); song.instructions=IBSTR();
  for(let n=I32(),i=0;i<n;i++) IBSTR();
  let triplet=false;
  if(V<5) triplet=BOOL();
  let lyr=null; if(V>=4){ const lt=I32()-1, L=[]; for(let i=0;i<5;i++){const b=I32()-1, x=ISTR(); L.push({bar:b,text:x});} lyr={ti:lt,lines:L}; } // lyrics: the track (from 1), then five lines, each from a bar (from 1)
  if(V===5){
    if(!v500){I32();I32();SKIP(11);} // master volume, reserved, equalizer
    SKIP(4*7+2); for(let i=0;i<10;i++) IBSTR(); // page setup
    IBSTR(); // tempo name
  }
  song.tempo=I32();
  if(V===5&&!v500) BOOL();
  if(V===5){song.keySig=I8();I32();} else {song.keySig=I32(); if(V===4) I8();} // key signature (sharps +, flats -), octave
  const chans=[]; for(let i=0;i<64;i++){chans.push({inst:I32()}); SKIP(6+2);}
  if(V===5){SKIP(19*2); I32();} // directions (coda, segno...) and master reverb
  const nBars=I32(), nTracks=I32();

  // bar headers
  where=' (in its list of bars)'; let prev=null;
  for(let b=0;b<nBars;b++){
    if(V===5&&b>0) SKIP(1);
    const fl=U8(), h={num:prev?prev.num:4,den:prev?prev.den:4,open:!!(fl&4),close:0,alt:0,marker:'',feel:triplet?8:0};
    if(fl&1) h.num=I8(); if(fl&2) h.den=I8();
    if(fl&8) h.close=I8();
    if(V<5){ if(fl&0x10){const v=U8(); let ex=0; for(let i=song.bars.length-1;i>=0;i--){if(song.bars[i].open) break; ex|=song.bars[i].alt;} h.alt=((1<<v)-1)^ex;} if(fl&0x20){h.marker=IBSTR();SKIP(4);} if(fl&0x40) SKIP(2); }
    else{
      if(fl&0x20){h.marker=IBSTR();SKIP(4);} if(fl&0x40) SKIP(2); if(fl&0x10) h.alt=U8();
      if(h.close>0) h.close-=1; // GP5 stores play count + 1
      if(fl&3) SKIP(4); if(!(fl&0x10)) SKIP(1);
      h.feel=[0,8,16][U8()]||0;
    }
    song.bars.push(h); prev=h;
  }
  // GP3/4 alternative bits are a mask; keep them as given

  // tracks
  where=' (in its list of tracks)';
  for(let t=0;t<nTracks;t++){
    if(V===5&&(t===0||v500)) SKIP(1);
    const fl=U8(), tr={name:BSTR(40).trim(),perc:!!(fl&1),beats:[]};
    const ns=I32(), tun=[]; for(let i=0;i<7;i++){const x=I32(); if(i<ns) tun.push(x);}
    tr.tuning=tun; // MIDI notes, string 1 (highest) first
    I32(); const ch=I32()-1; I32(); if(ch===9) tr.perc=true;
    tr.frets=I32(); tr.capo=I32(); SKIP(4);
    if(V===5){
      I16(); U8(); U8(); U8(); I32(); I32(); I32(); SKIP(12);
      I32();I32();I32(); if(v500){I16();SKIP(1);} else I32();
      if(!v500){SKIP(4); IBSTR(); IBSTR();}
    }
    song.tracks.push(tr);
  }
  if(V===5) SKIP(v500?2:1);

  // the notes
  const TPQ=960;
  const bend=()=>{ U8(); I32(); const pts=[]; for(let n=I32(),i=0;i<n;i++){pts.push({pos:I32()/60,val:I32()/50}); BOOL();} return pts.length?pts:null; }; // val in semitones
  let tick=0;
  const last=song.tracks.map(()=>({})); // last fret per string, for ties
  for(let b=0;b<nBars;b++){
    const h=song.bars[b]; h.start=tick; h.len=Math.round(h.num*TPQ*4/h.den);
    for(let t=0;t<nTracks;t++){
      const tr=song.tracks[t]; where=` (bar ${b+1} of ${nBars}, track ${t+1} “${tr.name}”)`;
      for(let voice=0;voice<(V===5?2:1);voice++){
        let at=tick;
        for(let nb=I32(),k=0;k<nb;k++){
          const fl=U8(); let status=1; if(fl&0x40) status=U8();
          const dv_=I8(); let dur=TPQ*4/Math.pow(2,dv_+2); if(fl&1) dur*=1.5;
          let tup=0; if(fl&0x20){const tp=I32(), times={3:2,5:4,6:4,7:4,9:8,10:8,11:8,12:8,13:8}[tp]; if(times){dur=dur*times/tp; tup=tp;}}
          dur=Math.round(dur);
          const beat={bar:b,t:at,d:dur,notes:[],voice,v:Math.pow(2,dv_+2)}; if(fl&1) beat.dot=true; if(tup) beat.tup=tup;
          if(fl&2){ // chord diagram
            const nf=BOOL();
            if(!nf){beat.chordName=IBSTR(); if(I32()) SKIP(24);}
            else if(V===3){BOOL();SKIP(3);SKIP(20);BOOL();beat.chordName=BSTR(22);SKIP(16);SKIP(24);SKIP(4+24);SKIP(7);SKIP(1);}
            else{BOOL();SKIP(3);SKIP(3);SKIP(8);BOOL();beat.chordName=BSTR(22);SKIP(3);SKIP(4);SKIP(28);SKIP(1+15);SKIP(7);SKIP(1);SKIP(7);SKIP(1);}
          }
          if(fl&4) beat.text=IBSTR();
          let bvib=false, bharm=null;
          if(fl&8){
            if(V===3){const f1=U8(); bvib=!!(f1&3); if(f1&0x20){const s=U8(); I32(); if(s) beat.slap=s; else beat.whammy=true;} if(f1&0x40){const d=I8(),u=I8(); beat.stroke=u>0?'up':d>0?'down':null;} if(f1&4) bharm='N'; if(f1&8) bharm='A';}
            else{const f1=I8(), f2=I8(); if(f1&0x20) beat.slap=I8(); if(f2&4){bend(); beat.whammy=true;} if(f1&0x40){const d=I8(),u=I8(); beat.stroke=u>0?'up':d>0?'down':null; if(V===5&&beat.stroke) beat.stroke=beat.stroke==='up'?'down':'up';} if(f2&2) beat.pick=[null,'up','down'][I8()]||null;}
          }
          if(fl&0x10){ // mix table: tempo changes live here
            I8(); if(V===5){I32();I32();I32(); if(v500){I16();SKIP(1);} else I32(); if(v500) SKIP(1);}
            const vals=[I8(),I8(),I8(),I8(),I8(),I8()]; if(V===5) IBSTR(); const tempo=I32();
            vals.forEach(x=>{if(x>=0) I8();});
            if(tempo>=0){I8(); if(V===5&&!v500) BOOL(); song.tempos.push({t:at,bpm:tempo});}
            if(V>=4) I8(); if(V===5){I8(); if(!v500){IBSTR();IBSTR();}}
          }
          const sf=U8();
          for(let s=1;s<=tr.tuning.length;s++){
            if(!(sf&(1<<(7-s)))) continue;
            const nf=U8(), n={s,f:0};
            if(V===5&&(nf&2)) n.accent=2;
            if(nf&4) n.ghost=true; if(nf&0x40) n.accent=1;
            let type=1; if(nf&0x20) type=U8();
            if(V<5&&(nf&1)) SKIP(2);
            if(nf&0x10) I8();
            if(nf&0x20){const f=I8(); n.f=f;}
            if(type===2){n.tie=true; n.f=last[t][s]??n.f;}
            if(type===3) n.dead=true;
            if(nf&0x80){const l=I8(),r=I8(); if(l>=0) n.lh=l;}
            if(V===5&&(nf&1)) SKIP(8);
            if(V===5) U8();
            if(bvib) n.vib=true; if(bharm) n.harm=bharm;
            if(nf&8){
              if(V===3){const ef=U8(); if(ef&2) n.hammer=true; if(ef&8) n.ring=true; if(ef&1) n.bend=bend(); if(ef&0x10){n.grace={f:I8()};U8();U8();I8();} if(ef&4) n.slide='shift';}
              else{
                const e1=I8(), e2=I8();
                if(e1&2) n.hammer=true; if(e1&8) n.ring=true; if(e2&1) n.stacc=true; if(e2&2) n.pm=true; if(e2&0x40) n.vib=true;
                if(e1&1) n.bend=bend();
                if(e1&0x10){ if(V===5){n.grace={f:U8()};U8();U8();U8();U8();} else {n.grace={f:I8()};U8();U8();I8();} }
                if(e2&4){n.trem=I8();}
                if(e2&8){ if(V===5){const sl=U8(); n.slide=sl&2?'legato':sl&1?'shift':sl&4?'outDown':sl&8?'outUp':sl&0x10?'inBelow':sl&0x20?'inAbove':null;}
                          else{const sl=I8(); n.slide={1:'shift',2:'legato',3:'outDown',4:'outUp','-1':'inBelow','-2':'inAbove'}[sl]||null;} }
                if(e2&0x10){const ht=I8(); n.harm=({1:'N',2:'A',3:'T',4:'P',5:'S',15:'A',17:'A',22:'A'})[ht]||'H'; if(V===5){if(ht===2)SKIP(3); else if(ht===3)SKIP(1);}}
                if(e2&0x20){n.trill=I8(); I8();}
              }
            }
            if(!n.dead) last[t][s]=n.f;
            beat.notes.push(n);
          }
          if(V===5){const f2=I16(); if(f2&0x800) U8();}
          if(status===0) continue; // an empty beat takes no time
          if(status===2) beat.rest=true;
          tr.beats.push(beat); at+=dur;
        }
      }
      if(V===5&&p<u8.length) U8(); // line break; Guitar Pro 5.0 files can end without the last one
    }
    tick+=h.len;
  }
  song.tempos.sort((a,b)=>a.t-b.t);
  if(lyr) gpLyrApply(song,lyr.ti,lyr.lines);
  return song;
}
// Bends: GP stores 25 per quarter tone (100 = a whole step), so bend() divides by 50 to give semitones.
// A point's position runs 0..60 across the note, so pos comes out 0..1.

// The playing order with repeats and alternate endings unrolled: a list of bar indexes.
function gpOrder(song){
  const out=[], B=song.bars; let b=0, start=0, pass={}, guard=0, done=false;
  while(b<B.length&&guard++<10000){
    const h=B[b];
    if(h.open){start=b; done=false;}
    const n=(pass[start]||0)+1; // which time through this repeat
    if(h.alt&&!done&&!(h.alt&(1<<(n-1)))){b++; continue;} // an ending for another pass
    out.push(b);
    if(h.close>0){ if((pass[start]||0)<h.close){pass[start]=(pass[start]||0)+1; b=start; continue;} pass[start]=0; done=true; } // once a repeat is played out, an ending after it plays (as Guitar Pro does)
    b++;
  }
  return out;
}
root.gpRead=gpRead; root.gpOrder=gpOrder; root.gpInflate=gpInflate; root.gpLyrSplit=gpLyrSplit;
if(typeof module!=='undefined') module.exports={gpRead,gpOrder,gpInflate,gpLyrSplit};
})(typeof window!=='undefined'?window:globalThis);

