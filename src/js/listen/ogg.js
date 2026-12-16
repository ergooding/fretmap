    const len=segs.reduce((a,s)=>a+s.length,0), p=new Uint8Array(27+lac.length+len), v=new DataView(p.buffer);
    p.set([79,103,103,83],0); p[5]=flags; v.setUint32(6,granule%4294967296,true); v.setUint32(10,Math.floor(granule/4294967296),true); v.setUint32(14,serial,true); v.setUint32(18,seq++,true);
    p[26]=lac.length; p.set(lac,27); let o=27+lac.length; segs.forEach(s=>{p.set(s,o); o+=s.length;});
    let c=0; for(let i=0;i<p.length;i++) c=((c<<8)^T[((c>>>24)^p[i])&255])>>>0; v.setUint32(22,c,true); pages.push(p); };
  const head=new Uint8Array(19), hv=new DataView(head.buffer); head.set([79,112,117,115,72,101,97,100]); head[8]=1; head[9]=1; hv.setUint16(10,preSkip,true); hv.setUint32(12,inRate,true);
  const ven=Uint8Array.from('fretmap',c=>c.charCodeAt(0)), tags=new Uint8Array(8+4+ven.length+4), tv=new DataView(tags.buffer); tags.set([79,112,117,115,84,97,103,115]); tv.setUint32(8,ven.length,true); tags.set(ven,12); tv.setUint32(12+ven.length,0,true);
  page([head],0,2); page([tags],0,0);
  let gran=preSkip, segs=[], nl=0;
  packets.forEach((pk,i)=>{ const need=Math.floor(pk.data.length/255)+1; if(nl+need>255||segs.length>=50){page(segs,gran,0); segs=[]; nl=0;}
    segs.push(pk.data); nl+=need; gran+=pk.n; if(i===packets.length-1) page(segs,gran,4); });
  if(!packets.length) page([],preSkip,4);
  const out=new Uint8Array(pages.reduce((a,p)=>a+p.length,0)); let o=0; pages.forEach(p=>{out.set(p,o); o+=p.length;}); return out;
}
function lsWav(chunks,rate){ const n=chunks.reduce((a,c)=>a+c.length,0), b=new ArrayBuffer(44+n*2), v=new DataView(b), w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  w(0,'RIFF'); v.setUint32(4,36+n*2,true); w(8,'WAVEfmt '); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,rate,true); v.setUint32(28,rate*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,'data'); v.setUint32(40,n*2,true);
  let o=44; chunks.forEach(c=>{for(let i=0;i<c.length;i++,o+=2) v.setInt16(o,Math.max(-1,Math.min(1,c[i]))*32767,true);}); return new Uint8Array(b); }
async function lsEncoder(rate){ // push the take's samples as they come; end() → {bytes, mime}
  const cfg={codec:'opus',sampleRate:48000,numberOfChannels:1,bitrate:48000,bitrateMode:'variable'};
  let ok=false; try{ ok=!!window.AudioEncoder&&(await AudioEncoder.isConfigSupported(cfg)).supported; }catch(e){}
  const wav=()=>{ const chunks=[]; return {push:x=>chunks.push(x.slice()),end:async()=>({bytes:lsWav(chunks,rate),mime:'audio/wav'})}; };
  if(!ok) return wav(); try{
  const pk=[], rs=lsResampler(rate,48000); let pre=312, ts=0, err=null;
  const enc=new AudioEncoder({output:(c,meta)=>{ const d=new Uint8Array(c.byteLength); c.copyTo(d); pk.push({data:d,n:Math.round((c.duration||20000)*48/1000)});
      const desc=meta&&meta.decoderConfig&&meta.decoderConfig.description; if(desc){const b=new Uint8Array(desc.buffer||desc); if(b.length>=12&&b[0]===79) pre=b[10]|b[11]<<8;} },error:e=>{err=e;}});
  enc.configure(cfg);
  const feed=x=>{ if(!x.length||err) return; const a=new AudioData({format:'f32-planar',sampleRate:48000,numberOfFrames:x.length,numberOfChannels:1,timestamp:Math.round(ts*1e6/48000),data:x}); ts+=x.length; enc.encode(a); a.close(); };
  return {push:x=>feed(rs.push(x,false)), end:async()=>{ feed(rs.push(new Float32Array(0),true)); await enc.flush(); enc.close(); if(err) throw err;
    let tot=pk.reduce((a,p)=>a+p.n,0); if(tot>ts&&pk.length) pk[pk.length-1].n-=Math.min(pk[pk.length-1].n,tot-ts); // the last packet's padding isn't played
    return {bytes:lsOgg(pk,pre,rate),mime:'audio/ogg; codecs=opus'}; }};
  }catch(e){ return wav(); }
}
// ---- the takes' store (IndexedDB fretmap-takes: meta = what a take is and what was heard; audio = its bytes)
function lsDb(stores,mode,f){ return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('this browser can’t store takes'));
  const o=indexedDB.open('fretmap-takes',1); o.onupgradeneeded=()=>{const d=o.result; if(!d.objectStoreNames.contains('meta')) d.createObjectStore('meta',{keyPath:'id'}); if(!d.objectStoreNames.contains('audio')) d.createObjectStore('audio',{keyPath:'id'});};
  o.onerror=()=>rej(o.error); o.onsuccess=()=>{ const d=o.result, tx=d.transaction(stores,mode); let out; Promise.resolve(f(tx,v=>{out=v;})).catch(rej); tx.oncomplete=()=>{d.close(); res(out);}; tx.onerror=()=>{d.close(); rej(tx.error);}; }; }); }
const lsReq=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);});
