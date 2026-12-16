  if(b.spot&&b.fr){const fz=b.fr.filter(f=>f>0); if(fz.length){const a=Math.min(...fz), z=Math.max(...fz); o+=`<rect x="${O+(a-1)*G}" y="${P-RH/2}" width="${(z-a+1)*G}" height="${RH*6}" fill="#F5E6C4" opacity=".1"/>`;}}
  for(let k=1;k<=N;k++) o+=`<line x1="${O+k*G}" y1="${P-RH/2}" x2="${O+k*G}" y2="${P+RH*5.5}" style="stroke:var(--fret)" stroke-width="2"/>`;
  o+=`<line x1="${O}" y1="${P-RH/2}" x2="${O}" y2="${P+RH*5.5}" style="stroke:var(--pearl)" stroke-width="7"/>`;
  [3,5,7,9].forEach(f=>o+=`<circle cx="${fx(f)}" cy="${P+2.5*RH}" r="5" style="fill:var(--pearl)" opacity=".55"/>`);
  [1.5,3.5].forEach(k=>o+=`<circle cx="${fx(12)}" cy="${P+k*RH}" r="5" style="fill:var(--pearl)" opacity=".55"/>`);
  for(let s=0;s<6;s++) o+=`<line x1="0" y1="${sy(s)}" x2="${O+G*N}" y2="${sy(s)}" stroke="#cfc8b8" stroke-width="${STR_W[s]}"/>`;
  const ly=P+RH*5.5+15;
  for(let f=0;f<=N;f++){const m=[3,5,7,9,12].includes(f); o+=`<text x="${fx(f)}" y="${ly}" text-anchor="middle" font-size="${f?11:9}" style="fill:var(${m?'--ink':'--muted'})"${m?' font-weight="600"':''}>${f||'open'}</text>`;}
  const ch=b.fr?cbCh(b.root,b.suf):null, FG=b.fr?cbFing(b.fr):null;
  if(step!==1&&FG&&FG.barre){const B=FG.barre; o+=`<rect x="${fx(B.f)-7}" y="${sy(B.hi)-8}" width="14" height="${sy(B.lo)-sy(B.hi)+16}" rx="7" fill="#2a1d12" style="stroke:var(--pearl)" stroke-width="2" opacity=".9"/>`;}
  for(let s=0;s<6;s++){
    if(step===1&&s<=2) for(let f=0;f<=N;f++){ if(pc(s,f)!==b.root) continue;
      const on=b.spot&&b.spot.s===s&&b.spot.f===f, x=fx(f), y=sy(s);
      o+=`<g class="cb-ring${on?' on':''}" data-cb="spot" data-tip="${esc(`<b>${cbSpotName({s,f})}</b>: build the chord with its root here.`)}" data-s="${s}" data-f="${f}" role="button" tabindex="0" aria-pressed="${!!on}" aria-label="Root on the ${cbSpotName({s,f})}"><circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="10.5" font-weight="700">${esc(cbSp(b.root))}</text></g>`;}
    if(step===1||!b.fr) continue;
    const f=b.fr[s], y=sy(s);
    if(f==null){o+=`<text x="${O/2}" y="${y+5}" text-anchor="middle" font-size="15" style="fill:var(--ink)" opacity=".8">×</text>`; continue;}
    const iv=(pc(s,f)-b.root+12)%12, t=chordIv(ch,iv)[0], x=fx(f);
    if(f===0){o+=`<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${COL[iv]}" stroke-width="3"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="10" font-weight="700" style="fill:var(--ink)">${t}</text>`; continue;}
    if(iv===0) o+=`<circle cx="${x}" cy="${y}" r="13" style="fill:var(--pearl)"/>`;
    o+=`<circle cx="${x}" cy="${y}" r="10.5" fill="${COL[iv]}"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="${t.length>1?9:11}" font-weight="700" fill="#14110d">${t}</text>`;
  }
  return o+'</svg>';
}
// ---- the builder's three steps. b: {root,suf,spot,fr} (the chord being built); ui: {step,mode}; o.id names its folds; o.big: step 1 uses the big neck ----
const cbFolds=id=>(saved.cbFold=saved.cbFold||{})[id]||(saved.cbFold[id]={});
const CB_STEP_TIP=['<b>Root</b>: where the chord’s root sits, on the 6th, 5th or 4th string. It’s the lowest note.','<b>Chord</b>: the chords on this root that fit in this spot.','<b>Voicing</b>: the ways to play the chord with its root in this spot.'];
function cbTip(root,suf,n){const ch=cbCh(root,suf); return `<b>${ch.name}</b> (${ch.roman}): ${formulaText(ch)}. ${n} voicing${n>1?'s':''} here.`;}
function cbHTML(b,ui,o){
