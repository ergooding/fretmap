// ---- recall: past exchanges ranked by BM25 over what was said, answered and noted, and their tags (chord names, bars, song)
const tuToks=s=>String(s||'').toLowerCase().replace(/♭/g,'b').replace(/♯/g,'#').match(/[a-g][#b]?(?:m(?:aj)?|dim|aug|sus)?\d*(?:\/[a-g][#b]?)?(?=$|[^a-z0-9])|[a-z0-9]+/g)||[];
const TU_STOP=new Set('the a an and or of to in on at is it i my me you your for with this that be are was can how what do does not no so but just its im ive dont'.split(' '));
function tuDocText(h){const a=h.about||{}; return [h.x,h.a,h.note,h.note,a.songName,a.chords&&a.chords.join(' '),a.bars&&`bar ${a.bars[0]} bar ${a.bars[1]}`,a.skillName,a.session&&a.session.name].filter(Boolean).join(' ');}
function tuRecall(x,qv){ // qv: the query's vector, when search by meaning is on
  x=x||{}; const q=tuToks(x.query).filter(w=>!TU_STOP.has(w)), lim=Math.max(1,Math.min(10,+x.limit||6));
  let docs=tuHist().filter(h=>h.k==='said'&&h.c!==st.tu.cid); // this conversation is already in front of the tutor
  if(x.song){const s=String(x.song).toLowerCase(); docs=docs.filter(h=>h.about&&[h.about.songName,h.about.file].some(v=>v&&v.toLowerCase().includes(s)));}
  if(!docs.length) return {found:0,note:'No earlier conversations match yet.'};
  const D=docs.map(h=>({h,w:tuToks(tuDocText(h)).filter(w=>!TU_STOP.has(w))})), N=D.length, avg=D.reduce((n,d)=>n+d.w.length,0)/N||1, df={};
  D.forEach(d=>new Set(d.w).forEach(w=>{df[w]=(df[w]||0)+1;}));
  const sc=d=>{let s=0; for(const w of new Set(q)){const f=d.w.filter(v=>v===w).length; if(!f) continue; const idf=Math.log(1+(N-df[w]+.5)/(df[w]+.5)); s+=idf*f*2.2/(f+1.2*(.25+.75*d.w.length/avg));} return s;};
  const bm=D.map(sc), top=Math.max(...bm)||1, vec=qv?D.map(d=>{const v=tuV.vec.get(d.h.id); return v?v.reduce((n,a,i)=>n+a*qv[i],0):0;}):null; // cosine: the vectors are unit length
  const R=D.map((d,i)=>({h:d.h,w:bm[i],m:vec?vec[i]:0,s:bm[i]/top+(vec?Math.max(0,vec[i]):0)})).filter(r=>q.length||vec?r.w>0||r.m>=TU_VMIN:true).sort((a,b)=>b.s-a.s||b.h.t0-a.h.t0).slice(0,lim);
  return {found:R.length,searched:N,how:vec?'matching words and meaning':'matching words (chord names, bars, song, what was said)',results:R.map(({h})=>({when:dayText(h.t0),conversation:h.c,about:tuAboutText(h.about)||'nothing open',
    playerSaid:h.x,youAnswered:h.a||'(no answer saved)',...(h.note?{note:h.note}:{}),resultsSince:tuConvResults(h.c).slice(0,6)}))};
}
