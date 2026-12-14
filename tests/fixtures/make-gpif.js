// Makes the Guitar Pro 6 and 7 test files from scratch: node tests/fixtures/make-gpif.js
//   test-riff.gpx  Guitar Pro 6 layout, the music of test-riff-repeat.gp5 (read from it), packed as BCFZ around BCFS
//   test-riff.gp   Guitar Pro 7 layout, the same music, in a zip (one entry stored, the score deflated)
//   gpif-extras.gp Guitar Pro 7 layout, written here by hand: drop D with a capo, triplets, dotted and double-dotted notes,
//                  a 6/8 bar with a tempo given in dotted quarters, a repeat with endings 1 and 2, a grace note, a tie,
//                  two voices, a chord name, a 4-string bass and a drum kit.
// Self-made music only. Uses Node's zlib to make the deflate data the app's own inflater reads.
const fs=require('fs'), path=require('path'), zlib=require('zlib');
const src=fs.readFileSync(path.join(__dirname,'..','..','index.html'),'utf8');
const mod={exports:{}}; new Function('module','globalThis',src.slice(src.indexOf('// gpread:'),src.indexOf('function gpOn(){')))(mod,{});
const {gpRead}=mod.exports;

const cd=s=>`<![CDATA[${s}]]>`;
const VAL={1:'Whole',2:'Half',4:'Quarter',8:'Eighth',16:'16th',32:'32nd'};
// A GPIF score from a song shaped as gpRead returns it. gp7: tuning and capo on a Staff, as Guitar Pro 7 writes them.
function gpif(song,{gp7=false,drums=false}={}){
  const rhy=[], rid=k=>{let i=rhy.indexOf(k); if(i<0){rhy.push(k); i=rhy.length-1;} return i;};
  const beats=[], notes=[], voices=[], bars=[];
  const TR=song.tracks.map((t,ti)=>{
    const props=t.perc?'':`<Properties><Property name="Tuning"><Pitches>${t.tuning.slice().reverse().join(' ')}</Pitches></Property>${t.capo?`<Property name="CapoFret"><Fret>${t.capo}</Fret></Property>`:''}${t.diag?`<Property name="DiagramCollection"><Items>${t.diag.map((n,i)=>`<Item id="${i}" name="${n}"><Diagram stringCount="6" fretCount="5" baseFret="0"/></Item>`).join('')}</Items></Property>`:''}</Properties>`;
    const inst=t.perc?(gp7?'<InstrumentSet><Name>Drums</Name><Type>drumKit</Type></InstrumentSet>':'<Instrument ref="drmkt"/><GeneralMidi table="Percussion"><Program>0</Program><PrimaryChannel>9</PrimaryChannel></GeneralMidi>'):(gp7?'<InstrumentSet><Type>electricGuitar</Type></InstrumentSet>':'<Instrument ref="e-gtr6"/><GeneralMidi table="Instrument"><Program>29</Program><PrimaryChannel>0</PrimaryChannel></GeneralMidi>');
    return `<Track id="${ti}"><Name>${cd(t.name)}</Name>${inst}${gp7?`<Staves><Staff>${props}</Staff></Staves>`:props}</Track>`;
  });
  const MB=song.bars.map((h,b)=>{
    const ids=song.tracks.map((t,ti)=>{
      const vs=[0,1].map(v=>{
        const bs=t.beats.filter(x=>x.bar===b&&(x.voice||0)===v); if(!bs.length) return -1;
        voices.push(bs.map(x=>{
          const nid=x.notes.map(n=>{
            const P=[t.perc?`<Property name="Midi"><Number>${n.f}</Number></Property>`:`<Property name="String"><String>${t.tuning.length-n.s}</String></Property><Property name="Fret"><Fret>${n.f}</Fret></Property>`];
            if(n.hammer) P.push('<Property name="HopoOrigin"><Enable/></Property>');
            if(n.slide) P.push(`<Property name="Slide"><Flags>${{shift:1,legato:2,outDown:4,outUp:8,inBelow:16,inAbove:32}[n.slide]}</Flags></Property>`);
            if(n.dead) P.push('<Property name="Muted"><Enable/></Property>');
            if(n.pm) P.push('<Property name="PalmMuted"><Enable/></Property>');
            if(n.bend){const a=n.bend[0], z=n.bend[n.bend.length-1]; P.push(`<Property name="Bended"><Enable/></Property><Property name="BendOriginValue"><Float>${a.val*50}</Float></Property><Property name="BendOriginOffset"><Float>${a.pos*100}</Float></Property><Property name="BendDestinationValue"><Float>${z.val*50}</Float></Property><Property name="BendDestinationOffset"><Float>${z.pos*100}</Float></Property>`);}
            notes.push(`<Note id="${notes.length}">${n.tie?'<Tie origin="false" destination="true"/>':''}${n.vib?'<Vibrato>Slight</Vibrato>':''}${n.ghost?'<AntiAccent>Normal</AntiAccent>':''}${n.stacc?'<Accent>1</Accent>':''}<Properties>${P.join('')}</Properties></Note>`);
            return notes.length-1;
          });
          const R=`<NoteValue>${VAL[x.v]}</NoteValue>${x.dot?`<AugmentationDot count="${x.dot===2?2:1}"/>`:''}${x.tup?`<PrimaryTuplet num="${x.tup}" den="${x.tup===3?2:4}"/>`:''}`;
          beats.push(`<Beat id="${beats.length}">${x.grace?'<GraceNotes>BeforeBeat</GraceNotes>':''}${x.chord!=null?`<Chord>${x.chord}</Chord>`:''}<Rhythm ref="${rid(R)}"/>${nid.length?`<Notes>${nid.join(' ')}</Notes>`:''}</Beat>`);
          return beats.length-1;
        }).join(' '));
        return voices.length-1;
      });
      bars.push(`<Bar id="${bars.length}"><Clef>G2</Clef><Voices>${vs.join(' ')} -1 -1</Voices></Bar>`);
      return bars.length-1;
    });
    const alt=[]; for(let i=0;i<8;i++) if(h.alt&1<<i) alt.push(i+1);
    return `<MasterBar><Key><AccidentalCount>${song.keySig||0}</AccidentalCount><Mode>Major</Mode></Key><Time>${h.num}/${h.den}</Time>${h.open||h.close?`<Repeat start="${!!h.open}" end="${!!h.close}" count="${h.close?h.close+1:0}"/>`:''}${alt.length?`<AlternateEndings>${alt.join(' ')}</AlternateEndings>`:''}${h.marker?`<Section><Letter>${cd('')}</Letter><Text>${cd(h.marker)}</Text></Section>`:''}<Bars>${ids.join(' ')}</Bars></MasterBar>`;
  });
  const tempos=[{bar:0,pos:0,v:`${song.tempo} 2`},...song.tempos.map(x=>x.at||{bar:song.bars.findIndex(h=>h.start===x.t),pos:0,v:`${x.bpm} 2`})];
  return `<?xml version="1.0" encoding="utf-8"?>
<GPIF>
<GPRevision>${gp7?'12021':'1630'}</GPRevision>
<Score><Title>${cd(song.title)}</Title><SubTitle>${cd('')}</SubTitle><Artist>${cd(song.artist)}</Artist><Album>${cd(song.album||'')}</Album><Tabber>${cd('fretmap tests')}</Tabber></Score>
<MasterTrack><Tracks>${song.tracks.map((t,i)=>i).join(' ')}</Tracks><Automations>${tempos.map(x=>`<Automation><Type>Tempo</Type><Linear>false</Linear><Bar>${x.bar}</Bar><Position>${x.pos}</Position><Visible>true</Visible><Value>${x.v}</Value></Automation>`).join('')}</Automations></MasterTrack>
<Tracks>${TR.join('\n')}</Tracks>
<MasterBars><!-- order is important here -->
${MB.join('\n')}</MasterBars>
<Bars>${bars.join('\n')}</Bars>
<Voices>${voices.map((v,i)=>`<Voice id="${i}"><Beats>${v}</Beats></Voice>`).join('\n')}</Voices>
<Beats>${beats.join('\n')}</Beats>
<Notes>${notes.join('\n')}</Notes>
<Rhythms>${rhy.map((r,i)=>`<Rhythm id="${i}">${r}</Rhythm>`).join('\n')}</Rhythms>
</GPIF>
`;
}

// BCFZ: Guitar Pro 6's own compression. A greedy match finder; both kinds of chunk appear in any real score.
function bcfz(data){
  const bits=[]; const put=(v,n)=>{for(let i=n-1;i>=0;i--) bits.push(v>>i&1);}, rput=(v,n)=>{for(let i=0;i<n;i++) bits.push(v>>i&1);};
  let i=0, lit=[];
  const flush=()=>{while(lit.length){const k=lit.splice(0,3); bits.push(0); rput(k.length,2); k.forEach(b=>put(b,8));}};
  while(i<data.length){
    let best=0, off=0;
    for(let j=Math.max(0,i-4095);j<i;j++){let n=0; while(n<i-j&&n<4095&&i+n<data.length&&data[j+n]===data[i+n]) n++; if(n>best){best=n; off=i-j;}}
    if(best>=4){flush(); const w=Math.max(1,Math.ceil(Math.log2(Math.max(off,best)+1))); bits.push(1); put(w,4); rput(off,w); rput(best,w); i+=best;}
    else lit.push(data[i++]);
  }
  flush(); while(bits.length%8) bits.push(0);
  const out=Buffer.alloc(8+bits.length/8); out.write('BCFZ',0,'latin1'); out.writeInt32LE(data.length,4);
  for(let k=0;k<bits.length;k++) if(bits[k]) out[8+(k>>3)]|=0x80>>(k&7);
  return out;
}
// BCFS: sector 0 unused, sector 1 the file entry, then the file's sectors
function bcfs(files){
  const SS=0x1000, secs=[Buffer.alloc(SS)];
  for(const [name,data] of Object.entries(files)){
    const e=Buffer.alloc(SS); secs.push(e); e.writeInt32LE(2,0); e.write(name,4,'latin1'); e.writeInt32LE(data.length,0x8c);
    for(let o=0,k=0;o<data.length;o+=SS,k++){const s=Buffer.alloc(SS); data.copy(s,0,o,Math.min(data.length,o+SS)); e.writeInt32LE(secs.length,0x94+4*k); secs.push(s);}
  }
  return Buffer.concat([Buffer.from('BCFS','latin1'),...secs]);
}
function crc32(b){let c=~0; for(const x of b){c^=x; for(let k=0;k<8;k++) c=c>>>1^(0xEDB88320&-(c&1));} return ~c>>>0;}
function zip(entries){ // [name, data, deflate?]
  const loc=[], cen=[]; let off=0;
  for(const [name,data,def] of entries){
    const nm=Buffer.from(name), body=def?zlib.deflateRawSync(data,{level:9}):data, h=Buffer.alloc(30), c=Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50,0); h.writeUInt16LE(20,4); h.writeUInt16LE(def?8:0,8); h.writeUInt32LE(crc32(data),14); h.writeUInt32LE(body.length,18); h.writeUInt32LE(data.length,22); h.writeUInt16LE(nm.length,26);
    c.writeUInt32LE(0x02014b50,0); c.writeUInt16LE(20,4); c.writeUInt16LE(20,6); c.writeUInt16LE(def?8:0,10); c.writeUInt32LE(crc32(data),16); c.writeUInt32LE(body.length,20); c.writeUInt32LE(data.length,24); c.writeUInt16LE(nm.length,28); c.writeUInt32LE(off,42);
    loc.push(h,nm,body); cen.push(c,nm); off+=30+nm.length+body.length;
  }
  const cd_=Buffer.concat(cen), e=Buffer.alloc(22); e.writeUInt32LE(0x06054b50,0); e.writeUInt16LE(entries.length,8); e.writeUInt16LE(entries.length,10); e.writeUInt32LE(cd_.length,12); e.writeUInt32LE(off,16);
  return Buffer.concat([...loc,cd_,e]);
}
const gp7=xml=>zip([['VERSION',Buffer.from('7.0'),false],['Content/score.gpif',Buffer.from(xml),true]]);

// 1. the test riff, from the .gp5
const riff=gpRead(new Uint8Array(fs.readFileSync(path.join(__dirname,'test-riff-repeat.gp5'))));
fs.writeFileSync(path.join(__dirname,'test-riff.gpx'),bcfz(bcfs({'score.gpif':Buffer.from(gpif(riff))})));
fs.writeFileSync(path.join(__dirname,'test-riff.gp'),gp7(gpif(riff,{gp7:true})));

// 2. the extras, by hand. Quarter = 960 ticks; strings 1 (high e) to 6 (low D, drop D) as in gpRead.
const q=960, B=(t,d,v,notes,o={})=>({t,d,v,notes,voice:0,...o}), N=(s,f,o={})=>({s,f,...o});
const ex={title:'GPIF extras',artist:'Self-made test file',album:'',tempo:100,keySig:1,tempos:[],bars:[
  {num:4,den:4,open:true,close:0,alt:0,marker:'Verse'},{num:4,den:4,open:false,close:1,alt:1,marker:''},
  {num:4,den:4,open:false,close:0,alt:2,marker:''},{num:6,den:8,open:false,close:0,alt:0,marker:'Outro'}],tracks:[]};
const lead=[
  // bar 1: an 8th-note triplet, a dotted quarter, an 8th and a quarter rest
  {bar:0,...B(0,0,8,[N(3,2)],{tup:3})},{bar:0,...B(0,0,8,[N(3,4)],{tup:3})},{bar:0,...B(0,0,8,[N(3,5)],{tup:3})},
  {bar:0,...B(0,0,4,[N(2,3)],{dot:true})},{bar:0,...B(0,0,8,[N(2,5)])},{bar:0,...B(0,0,4,[],{})},
  // bar 2 (ending 1): a double-dotted half, a grace note into a staccato 8th; voice 2 underneath, a whole note on the low D
  {bar:1,...B(0,0,2,[N(1,7)],{dot:2})},{bar:1,...B(0,0,16,[N(1,5)],{grace:true})},{bar:1,...B(0,0,8,[N(1,7,{stacc:true})])},
  {bar:1,...B(0,0,1,[N(6,0)],{voice:1})},
  // bar 3 (ending 2): a D5 with its chord name, held into a second half note by a tie
  {bar:2,...B(0,0,2,[N(6,0),N(5,0),N(4,0)],{chord:0})},{bar:2,...B(0,0,2,[N(6,0,{tie:true}),N(5,0,{tie:true}),N(4,0,{tie:true})])},
  // bar 4, 6/8: dotted quarter, three 8ths with a palm-muted dead note
  {bar:3,...B(0,0,4,[N(4,4)],{dot:true})},{bar:3,...B(0,0,8,[N(5,2,{pm:true})])},{bar:3,...B(0,0,8,[N(5,0,{dead:true})])},{bar:3,...B(0,0,8,[N(6,0)])},
];
ex.tracks.push({name:'Lead',perc:false,tuning:[64,59,55,50,45,38],capo:2,diag:['D5'],beats:lead});
ex.tracks.push({name:'Bass',perc:false,tuning:[43,38,33,28],capo:0,beats:[0,1,2].map(b=>({bar:b,...B(0,0,1,[N(4,2)])})).concat([{bar:3,...B(0,0,2,[N(4,2)],{dot:true})}])});
ex.tracks.push({name:'Drums',perc:true,tuning:[],capo:0,beats:[0,1,2].map(b=>({bar:b,...B(0,0,2,[N(1,36)])})).concat([{bar:3,...B(0,0,4,[N(1,38)],{dot:true})}])});
let xml=gpif(ex,{gp7:true}).replace('<Value>100 2</Value>','<Value>100 2</Value></Automation><Automation><Type>Tempo</Type><Linear>false</Linear><Bar>3</Bar><Position>0</Position><Visible>true</Visible><Value>60 3</Value>');
// a second staff on the bass (Guitar Pro 7 lists a bar for every staff), to check each track reads its own first staff's bars
xml=xml.replace(/<Track id="1">([\s\S]*?)<\/Staff><\/Staves>/,(m,a)=>`<Track id="1">${a}</Staff><Staff><Properties/></Staff></Staves>`)
  .replace(/<Bars>(\d+) (\d+) (\d+)<\/Bars>/g,(m,a,b,c)=>`<Bars>${a} ${b} 999 ${c}</Bars>`)
  .replace('</Bars>\n<Voices>','<Bar id="999"><Clef>F4</Clef><Voices>-1 -1 -1 -1</Voices></Bar></Bars>\n<Voices>');
fs.writeFileSync(path.join(__dirname,'gpif-extras.gp'),gp7(xml));
console.log('wrote test-riff.gpx, test-riff.gp, gpif-extras.gp');
