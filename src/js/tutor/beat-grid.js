  const v=TU_VAL[b.v]; if(!v) return `${+(b.d/GP_TPQ).toFixed(3)} quarter notes`;
  return `${['','dotted ','double-dotted ','triple-dotted '][+b.dot||0]}${v}${b.tup===3?' triplet':b.tup?` (${b.tup}-tuplet)`:''}`;
}
function tuCount(pos,unit){ // ticks into the bar, counted in beats of `unit` ticks: "1", "2 &", "3 e", "4 a", "1 trip", "1 let"
  let n=Math.floor(pos/unit)+1, r=pos-(n-1)*unit; const tol=3;
  if(unit-r<=tol){n++; r=0;} if(r<=tol) return `${n}`;
  const f=r/unit, at=x=>Math.abs(r-x*unit)<=tol;
  if(at(1/2)) return `${n} &`; if(at(1/4)) return `${n} e`; if(at(3/4)) return `${n} a`; if(at(1/3)) return `${n} trip`; if(at(2/3)) return `${n} let`;
  const gcd=(a,b)=>b?gcd(b,a%b):a;
  for(const k of [6,8,12,16,24,32,48,64,96]){const a=Math.round(f*k); if(Math.abs(r-a*unit/k)<=tol){const c=gcd(a,k); return `${n} + ${a/c}/${k/c} beat`;}}
  return `${n} + ${f.toFixed(2)} beat`;
}
function tuBarGrid(beats,h,fx,w){ // one bar: "4/4: 1 = {3,5} 8th | 1 & = rest, 8th | …"; w = [from, to] ticks for part of the bar
  const unit=GP_TPQ*4/h.den, out=[];
  const comp=h.den===8&&h.num%3===0&&h.num>3;
  const head=`${h.num}/${h.den}${comp?' (counted in 8ths)':''}${h.feel===8?', swung 8ths':h.feel===16?', swung 16ths':''}`;
  const voice=vb=>{
    vb=vb.slice().sort((a,b)=>a.t-b.t); let end=w?w[0]:h.start; const ev=[];
    for(const b of vb){
      if(b.t-end>3) ev.push(`${tuCount(end-h.start,unit)} = nothing written until ${tuCount(b.t-h.start,unit)}`);
      const what=!b.notes.length||b.rest?'rest':b.notes.every(n=>n.tie)?`held ${b.notes.map(n=>`{${n.s},${n.f}}`).join(' + ')} (tied, not picked again)`
        :b.notes.map(n=>`{${n.s},${n.f}}${fx(n).length?' '+fx(n).join(' '):''}`).join(' + ');
      ev.push(`${tuCount(b.t-h.start,unit)} = ${what}, ${tuDur(b)}`); end=Math.max(end,b.t+b.d);
    }
    if((w?w[1]:h.start+h.len)-end>3) ev.push(`${tuCount(end-h.start,unit)} = nothing written to the end of ${w?'the selection':'the bar'}`);
    return ev.join(' | ');
  };
  const v0=beats.filter(b=>!b.voice), v1=beats.filter(b=>b.voice&&b.notes.length&&!b.rest);
  out.push(`${head}: ${voice(v0)}`); if(v1.length) out.push(`second voice: ${voice(beats.filter(b=>b.voice))}`);
  return out.join(' || ');
}
// ---- song facts worked out from the file: key, tuning, capo, tempo, meter, sections, play order, the other guitar's chords
function tuChordName(fr){ // frets low E to high e (null = not played), named as Explore names them; null for fewer than 3 notes
  const N=fr.map((f,s)=>f==null?null:pc(s,f)).filter(x=>x!=null); if(new Set(N).size<3) return null;
  const nm=cbNameIt(fr); if(!nm) return null;
  const ch=chordIn(cbSp(nm.root)+nm.suf.replace('6/9','69')+(N[0]!==nm.root?'/'+cbSp(N[0]):''),cur.key,letterOf(cbSp(cur.key)));
