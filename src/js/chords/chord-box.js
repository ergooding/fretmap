  g+=base===1?`<rect x="${x0-1}" y="${y0-4}" width="${dx*5+2}" height="5" style="fill:var(--ink)"/>`:`<text x="${x0-11}" y="${y0+dy*0.65}" text-anchor="end" font-size="11" font-weight="600" style="fill:var(--ink)">${base}fr</text>`;
  for(let r=0;r<=rows;r++) g+=`<line x1="${x0}" x2="${x0+dx*5}" y1="${y0+r*dy}" y2="${y0+r*dy}" style="stroke:var(--ink)" stroke-width="${r?1:1.2}" opacity=".7"/>`;
  for(let s=0;s<6;s++) g+=`<line x1="${x0+s*dx}" x2="${x0+s*dx}" y1="${y0}" y2="${y0+rows*dy}" style="stroke:var(--ink)" stroke-width="${1.6-s*0.15}" opacity=".8"/>`;
  if(fg.barre){const b=fg.barre, y=y0+(b.f-base+0.5)*dy; g+=`<rect x="${x0+b.lo*dx-7}" y="${y-7}" width="${(b.hi-b.lo)*dx+14}" height="14" rx="7" style="fill:var(--ink)" opacity=".85"/>`;}
  fr.forEach((f,s)=>{const x=x0+s*dx;
    if(f==null){g+=`<text x="${x}" y="${y0-9}" text-anchor="middle" font-size="12" style="fill:var(--ink)" opacity=".7">×</text>`; return;}
    const iv=(pc(s,f)-root+12)%12, d=chordIv(ch,iv)[0];
    if(f===0){g+=`<circle cx="${x}" cy="${y0-12}" r="5" fill="none" stroke="${iv===0?COL[0]:'currentColor'}" stroke-width="${iv===0?2.4:1.4}"/>`; return;}
    const y=y0+(f-base+0.5)*dy, lab=mode==='deg'?d:(fg.fing[s]||''), deg=mode==='deg'||iv===0;
    g+=`<circle cx="${x}" cy="${y}" r="8.2" style="fill:${deg?COL[mode==='deg'?iv:0]:'var(--ink)'}"/><text x="${x}" y="${y+3.6}" text-anchor="middle" font-size="${String(lab).length>1?8:10}" font-weight="700" style="fill:${deg?'#14110d':'var(--surface)'}">${lab}</text>`;});
  return g+'</svg>';
}
// ---- a small sideways neck, frets 0 to 12, drawn like the big one: step 1 in the pop-up, where there's no big neck ----
function cbNeckSVG(b,step){
  const O=34, G=44, RH=24, P=16, N=12, W=O+G*N+6, H=P+RH*5+RH/2+22, sy=s=>P+(5-s)*RH, fx=f=>f===0?O/2:O+(f-0.5)*G;
  let o=`<svg class="cb-nsvg" viewBox="0 0 ${W} ${H}" role="group" aria-label="The neck, frets 0 to 12">`;
  o+=`<rect x="${O}" y="${P-RH/2}" width="${G*N}" height="${RH*6}" rx="5" style="fill:var(--wood)"/>`;
