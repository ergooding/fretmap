// Talking to the tutor (Evan, 2026-12-18): a fake microphone, speech recognizer, speech voice and streamed Claude reply.
// The picked voice microphone feeds the recognizer, words show live in the box, a pause or letting go ends it, nothing is sent
// unless asked, the reply streams and its opening is spoken sentence by sentence (chords said as words), barge-in, no speech
// while fretmap plays, listening again after a spoken reply, every error says what to do, Settings › Tutor › Voice.
const {JSDOM}=require('jsdom');
const html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
let bad=0; const ok=(c,k,m)=>{ if(!c){ bad++; console.log('FAIL',k,m===undefined?'':m); } };
const pe=(w,t)=>{const e=new w.Event(t,{bubbles:true}); Object.defineProperty(e,'pointerType',{value:'mouse'}); return e;}; // a mouse press (a touch long-press shows a tip instead)
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const DEVS=[{kind:'audioinput',deviceId:'d-iface',label:'Line In 1 (USB Audio Interface)'},{kind:'audioinput',deviceId:'d-usbmic',label:'Microphone (USB Podcast Mic)'},{kind:'audiooutput',deviceId:'o1',label:'Speakers'}];
function mk(o={}){
  const errs=[], F={gum:[],recs:[],spoken:[],cancels:0,calls:[],replies:[],speakMs:o.speakMs||5,gumErr:null,trackStartThrows:false};
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://fretmap.test/',beforeParse(w){
    w.matchMedia=q=>({matches:!/max-height/.test(q),addEventListener(){}}); w.__now=0;
    const node=()=>({connect(){},disconnect(){},start(){},stop(){},frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}}});
    w.AudioContext=function(){return {get currentTime(){return w.__now},state:'running',destination:{},createOscillator:node,createGain:node,createBiquadFilter:node,createBufferSource:node,sampleRate:100,createBuffer:()=>({getChannelData:()=>new Float32Array(100)}),createDynamicsCompressor:()=>({...node(),threshold:{value:0},knee:{value:0},ratio:{value:0},attack:{value:0},release:{value:0}}),
      createMediaStreamSource:()=>node(),createAnalyser:()=>({...node(),fftSize:1024,getFloatTimeDomainData(b){b.fill(0.1);}}),resume(){}};};
    w.TextDecoder=TextDecoder; // jsdom has none; the browser does
    w.scrollTo=()=>{}; w.Element.prototype.scrollTo=function(){}; w.Element.prototype.scrollIntoView=function(){};
    w.localStorage.setItem('fret-claude-key','sk-ant-test'); if(o.store) w.localStorage.setItem('fret-iv-v1',JSON.stringify(o.store));
    const track=()=>({kind:'audio',readyState:'live',stop(){this.readyState='ended';}});
    Object.defineProperty(w.navigator,'mediaDevices',{value:{getUserMedia:async c=>{F.gum.push(c); if(F.gumErr){const e=new Error('no'); e.name=F.gumErr; throw e;} const t=track(); t.dev=c.audio.deviceId&&c.audio.deviceId.exact||'default'; return {getAudioTracks:()=>[t],getTracks:()=>[t]};},enumerateDevices:async()=>DEVS,addEventListener(){}},configurable:true});
    if(!o.noSR){
      class Rec{ constructor(){ F.recs.push(this); this.phrases=[]; this.processLocally=false; }
        start(t){ if(t&&F.trackStartThrows) throw new Error('track not supported'); this.track=t||null; this.started=true; }
        abort(){ this.aborted=true; setTimeout(()=>this.onend&&this.onend(),0); } stop(){ this.abort(); }
        say(text,final){ this.onresult({results:[Object.assign([{transcript:text}],{isFinal:!!final})]}); }
        fail(code){ this.onerror({error:code}); setTimeout(()=>this.onend&&this.onend(),0); } }
      Rec.available=async()=>o.local||'available'; Rec.install=async()=>true;
      w.SpeechRecognition=Rec; w.SpeechRecognitionPhrase=function(p,b){this.phrase=p; this.boost=b;};
    }
    w.SpeechSynthesisUtterance=function(t){this.text=t;};
    w.speechSynthesis={getVoices:()=>[{name:'Local voice',voiceURI:'v-local',lang:'en-US',localService:true,default:true},{name:'Web voice',voiceURI:'v-web',lang:'en-US',localService:false}],addEventListener(){},
      speak(u){ F.spoken.push(u); u.tm=setTimeout(()=>{ u.onstart&&u.onstart(); u.tm=setTimeout(()=>u.onend&&u.onend(),F.speakMs); },1); },
      cancel(){ F.cancels++; for(const u of F.spoken) clearTimeout(u.tm); const q=F.spoken.filter(u=>!u.done); q.forEach(u=>{u.done=true; u.onerror&&u.onerror({error:'interrupted'});}); }};
    w.addEventListener('error',e=>errs.push(e.message));}});
  const w=dom.window, enc=new TextEncoder();
  // Claude: a reply is {content, stop_reason}; streamed as server-sent events in pieces when the request asks for a stream
  w.fetch=async(url,opt)=>{ const b=JSON.parse(opt.body); F.calls.push(b); const r=F.replies.shift()||{content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'};
    if(!b.stream) return {ok:true,status:200,json:async()=>({usage:{input_tokens:1,output_tokens:1},...r})};
    const ev=[{type:'message_start',message:{id:'m',type:'message',role:'assistant',content:[],usage:{input_tokens:5,cache_read_input_tokens:100}}}];
    r.content.forEach((c,i)=>{ if(c.type==='text'){ ev.push({type:'content_block_start',index:i,content_block:{type:'text',text:''}}); const parts=c.text.match(/[\s\S]{1,9}/g)||[]; parts.forEach(p=>ev.push({type:'content_block_delta',index:i,delta:{type:'text_delta',text:p}})); }
      else { ev.push({type:'content_block_start',index:i,content_block:{type:'tool_use',id:c.id,name:c.name,input:{}}}); const j=JSON.stringify(c.input); ev.push({type:'content_block_delta',index:i,delta:{type:'input_json_delta',partial_json:j.slice(0,5)}},{type:'content_block_delta',index:i,delta:{type:'input_json_delta',partial_json:j.slice(5)}}); }
      ev.push({type:'content_block_stop',index:i}); });
    ev.push({type:'message_delta',delta:{stop_reason:r.stop_reason},usage:{output_tokens:7}},{type:'message_stop'});
    const text=ev.map(e=>`event: ${e.type}\r\ndata: ${JSON.stringify(e)}\r\n\r\n`).join(''); const chunks=text.match(/[\s\S]{1,37}/g); F.sent=0; F.total=chunks.length;
    return {ok:true,status:200,body:{getReader:()=>({read:async()=>{ if(F.gate) await F.gate; await wait(1); return F.sent<chunks.length?{value:enc.encode(chunks[F.sent++]),done:false}:{done:true}; }})}}; };
  return {dom,w,d:w.document,errs,F};
}
(async()=>{
  // the spoken form of chord names and degrees
  { const {w,errs}=mk(); await wait(60); const X=w.__fretDebug;
    const cases=[['Try E/G♯ next.','Try E over G sharp next.'],['Aadd9','A add 9'],['Dsus4 to D','D sus 4 to D'],['Cmaj7','C major 7'],['F#m7b5','F sharp minor 7 flat 5'],['Bb and Eb','B flat and E flat'],
      ['the ♭3 and b7','the flat 3 and flat 7'],['A minor','A minor'],['A chord','A chord'],['Am','A minor'],['E5 power chord','E 5 power chord'],['Dm/F','D minor over F'],['G7','G 7'],['I’d play CAGED shapes','I’d play CAGED shapes'],
      ['bars 5–8','bars 5 to 8'],['bars 3, 4 and 5','bars 3, 4 and 5'],['**Bar 5**: C♯dim','Bar 5: C sharp diminished'],['Dad','Dad'],['Add it','Add it'],['C → G','C to G']];
    for(const [a,b] of cases){ const got=X.tvSpoken(a); ok(got===b,`spoken: ${a}`,got); }
    ok(!errs.length,'spoken errors',errs.join(' | ')); w.close(); }

  // talking into the box: the picked microphone, words live, a pause ends it, nothing sent
  { const {w,d,errs,F}=mk({store:{tuMic:{id:'d-usbmic',label:'Microphone (USB Podcast Mic)'},tuVEnd:0.4}}); await wait(60); const X=w.__fretDebug, T=()=>d.getElementById('tutor');
    X.tuShow(true); const mic=()=>T().querySelector('.tu-mic'), down=()=>mic().dispatchEvent(pe(w,'pointerdown')), up=()=>d.dispatchEvent(pe(w,'pointerup'));
    ok(mic()&&!mic().disabled&&mic().dataset.tip,'mic button in the tutor');
    d.getElementById('tuIn').value='About bar 5:'; down(); up(); await wait(30);
    const rec=F.recs[0], g=F.gum[0]&&F.gum[0].audio;
    ok(X.TV.on&&rec&&rec.started&&rec.track&&rec.track.dev==='d-usbmic'&&g.deviceId.exact==='d-usbmic'&&g.echoCancellation===true,'the picked microphone feeds the recognizer',JSON.stringify(g));
    ok(rec.processLocally===true&&rec.interimResults===true&&rec.continuous===true&&rec.phrases.some(p=>p.phrase==='Mixolydian'),'on this computer, live words, guitar words',JSON.stringify([rec.processLocally,rec.phrases.length]));
    ok(/Listening/.test(d.getElementById('tuVMsg').textContent)&&mic().classList.contains('on')&&mic().getAttribute('aria-pressed')==='true','listening shows',d.getElementById('tuVMsg').textContent);
    rec.say('why does the'); await wait(10); ok(d.getElementById('tuIn').value==='About bar 5: why does the','words show live after what was typed',d.getElementById('tuIn').value);
    rec.say('why does the E over G sharp work',true); await wait(200); ok(X.TV.on,'still listening inside the pause');
    await wait(400); ok(!X.TV.on&&rec.aborted&&d.getElementById('tuIn').value==='About bar 5: why does the E over G sharp work'&&!F.calls.length,'a pause ends it; the words wait in the box',JSON.stringify([X.TV.on,d.getElementById('tuIn').value,F.calls.length]));
    ok(!mic().classList.contains('on')&&!/Listening/.test(d.getElementById('tuVMsg').textContent),'listening ends on screen');
    // held: ends on letting go, not on a pause
    d.getElementById('tuIn').value=''; down(); await wait(20); const r2=F.recs[1]; r2.say('D sus four'); await wait(520); ok(X.TV.on&&F.gum.length===1,'held: a pause doesn’t end it; the microphone was kept open',F.gum.length); up(); await wait(5);
    ok(!X.TV.on&&d.getElementById('tuIn').value==='D sus four','held: letting go ends it',d.getElementById('tuIn').value);
    // a second click stops; a click with nothing said says so
    down(); up(); await wait(20); down(); up(); await wait(10); ok(!X.TV.on&&/Didn’t hear anything/.test(d.getElementById('tuVMsg').textContent)&&d.querySelector('#tuVMsg [data-tu=set]'),'nothing heard: says what to check',d.getElementById('tuVMsg').textContent);
    // send when I stop talking: sent as soon as the pause ends, with the talking model; typed messages keep theirs
    X.saved.tuVSend=true; X.saved.tuVModel='claude-sonnet-5-5'; d.getElementById('tuIn').value=''; down(); up(); await wait(20); F.recs.at(-1).say('what key is this',true); await wait(600);
    const b1=F.calls[0]; ok(b1&&b1.model==='claude-sonnet-5-5'&&!b1.stream&&b1.messages.at(-1).content.at(-1).text==='what key is this'&&d.getElementById('tuIn').value==='','sent when I stop talking, with the talking model',JSON.stringify(b1&&[b1.model,b1.stream]));
    await wait(30); ok(/pause heard 0\.\d s/.test(d.getElementById('tuVMsg').textContent),'the timings show',d.getElementById('tuVMsg').textContent);
    d.getElementById('tuIn').value='typed'; T().querySelector('[data-tu=send]').click(); await wait(30); ok(F.calls[1].model==='claude-opus-5-5','a typed message keeps the usual model',F.calls[1].model);
    ok(!errs.length,'talking errors',errs.join(' | ')); w.close(); }

  // spoken replies: streamed, the opening said sentence by sentence as it comes, chords as words, the offer as a question
  { const {w,d,errs,F}=mk({store:{tuSpeak:true,tuVSend:true,tuVEnd:0.4,tuLog:'mem'}}); await wait(60); const X=w.__fretDebug, T=()=>d.getElementById('tutor');
    X.tuShow(true); ok(T().querySelector('[data-tv=spk][aria-pressed=true]'),'speaker toggle on in the tutor');
    const reply='Keep your ring finger planted going from E/G♯ to Aadd9. Move the other fingers as one.\n\n- **Bar 5**: slow it down\n- Bar 6: the change\nShape: 0-0-2-2-0-0 | bar 5 | E\nOffer: a five-minute session on that change';
    let open; F.gate=new Promise(r=>open=r); F.replies.push({content:[{type:'text',text:reply}],stop_reason:'end_turn'});
    d.getElementById('tuIn').value='help with this change'; T().querySelector('[data-tu=send]').click(); await wait(10);
    ok(F.calls[0].stream===true,'speaking asks for a stream');
    open(); F.gate=null; await wait(1);
    let firstAt=-1; for(let i=0;i<400&&X.tu.busy;i++){ await wait(1); if(firstAt<0&&F.spoken.length) firstAt=F.sent; }
    await wait(40);
    ok(firstAt>0&&firstAt<F.total*0.6,'the first sentence is spoken before the reply has finished arriving',`${firstAt} of ${F.total}`);
    const said=F.spoken.map(u=>u.text);
    ok(said.join(' | ')==='Keep your ring finger planted going from E over G sharp to A add 9. | Move the other fingers as one. | Bar 5: slow it down | Bar 6: the change | Want me to set up a five-minute session on that change?','the whole answer, chords as words, the shape skipped, the offer asked',said.join(' | '));
    const ai=X.tu.msgs.filter(m=>m.who==='ai').at(-1); ok(ai&&ai.t===reply&&JSON.stringify(X.tu.api.at(-1).content)===JSON.stringify([{type:'text',text:reply}]),'the streamed reply is shown and kept whole',ai&&ai.t);
    ok(X.tu.last&&X.tu.last.out===7&&X.tu.last.cr===100,'usage from the stream is counted',JSON.stringify(X.tu.last));
    ok(T().querySelector('.tu-msg.ai [data-tv=say]'),'each answer can be heard again');
    // Evan's answer (screenshot, 2026-12-18): a headline, four bullets, a closing line and a Note; all of it read, units said, the note skipped
    { const ev='It was better: you\'ve stopped rushing. In the second half, though, you started hanging behind the click.\n- **The rushing is gone:** only 10 early chords this time, against 80 last run. Passes 2–4 were on or just ahead of the click and very even.\n- **New tendency:** passes 5–7 came in 50–75 ms late, and the last third averaged 37 ms behind. That\'s probably "hold back" turning into dragging, or your attention drifting the other way.\n- **Your hands are fine:** only 6 notes missed. What\'s left is your sense of the beat, not the chord change.\n- **Next:** do one more one-minute run. Aim to strum so the click disappears under your strum, neither ahead of it nor after it. Then move to item 2 (G5 ↔ C5) and bring the same focus.\n\nMark this run "Mostly".\nNote: Gadd11/C↔G5 at 72: rushing fixed, but dragged 50–75 ms late mid-take; notes clean.';
      F.spoken.length=0; F.replies.push({content:[{type:'text',text:ev}],stop_reason:'end_turn'}); let at=-1;
      d.getElementById('tuIn').value='that was a little better i think'; T().querySelector('[data-tu=send]').click(); for(let i=0;i<600&&X.tu.busy;i++){ await wait(1); if(at<0&&F.spoken.length) at=F.sent; } await wait(40);
      const got=F.spoken.map(u=>u.text), want=['It was better: you’ve stopped rushing.','In the second half, though, you started hanging behind the click.','The rushing is gone: only 10 early chords this time, against 80 last run.','Passes 2 to 4 were on or just ahead of the click and very even.',
        'New tendency: passes 5 to 7 came in 50 to 75 milliseconds late, and the last third averaged 37 milliseconds behind.','That’s probably "hold back" turning into dragging, or your attention drifting the other way.','Your hands are fine: only 6 notes missed.','What’s left is your sense of the beat, not the chord change.',
        'Next: do one more one-minute run.','Aim to strum so the click disappears under your strum, neither ahead of it nor after it.','Then move to item 2 (G 5 and C 5) and bring the same focus.','Mark this run "Mostly".'];
      ok(got.map(t=>t.replace(/'/g,'’')).join(' | ')===want.join(' | '),'Evan’s answer: headline, every bullet as sentences, the closing line; the note skipped',got.join(' | '));
      ok(at>0&&at<F.total*0.3,'Evan’s answer: speaking starts on the first sentence',`${at} of ${F.total}`); }
    // a very long answer stops at a sentence past the cap and says so
    { F.spoken.length=0; const long=Array.from({length:40},(_,i)=>`Sentence number ${i+1} is here to make this long.`).join(' '); F.replies.push({content:[{type:'text',text:long}],stop_reason:'end_turn'});
      d.getElementById('tuIn').value='long one'; T().querySelector('[data-tu=send]').click(); for(let i=0;i<900&&X.tu.busy;i++) await wait(1); await wait(40);
      const t=F.spoken.map(u=>u.text); ok(t.length>15&&t.length<40&&t.at(-1)==='That’s the gist. The rest is on screen.'&&t.slice(0,-1).join(' ').length<=1500,'a long answer stops past the cap and says the rest is on screen',t.length+' '+t.at(-1)); }
    ok(F.spoken[0].voice&&F.spoken[0].voice.voiceURI==='v-local'&&F.spoken[0].rate===1.1,'a voice on this computer by default');
    // a lookup round streams too: the tool's input is put back together and the answer follows
    F.replies.push({content:[{type:'text',text:'Let me look.'},{type:'tool_use',id:'t1',name:'exercise_options',input:{ex:'box'}}],stop_reason:'tool_use'},{content:[{type:'text',text:'Box drills fit. Try one.'}],stop_reason:'end_turn'});
    F.spoken.length=0; d.getElementById('tuIn').value='what can box do?'; T().querySelector('[data-tu=send]').click(); for(let i=0;i<500&&X.tu.busy;i++) await wait(2); await wait(40);
    const tr=F.calls.at(-1).messages.at(-1).content[0]; ok(F.calls.at(-2).messages.at(-1).content.at(-1).text==='what can box do?'&&tr.type==='tool_result'&&tr.tool_use_id==='t1'&&!tr.is_error&&JSON.stringify(X.tu.api.at(-3).content[1].input)==='{"ex":"box"}','a streamed lookup round runs its tool',JSON.stringify(tr).slice(0,200));
    ok(F.spoken.map(u=>u.text).join(' | ')==='Let me look. | Box drills fit. | Try one.','both rounds are spoken',F.spoken.map(u=>u.text).join(' | '));
    // barge-in: the microphone stops the speech
    F.speakMs=2000; F.replies.push({content:[{type:'text',text:'A long answer starts here. And goes on.'}],stop_reason:'end_turn'}); d.getElementById('tuIn').value='more'; T().querySelector('[data-tu=send]').click(); for(let i=0;i<400&&X.tu.busy;i++) await wait(2); await wait(20);
    ok(X.TV.speaking&&/Speaking/.test(d.getElementById('tuVMsg').textContent)&&d.querySelector('#tuVMsg [data-tv=hush]'),'speaking shows with Stop',d.getElementById('tuVMsg').textContent);
    const c0=F.cancels; T().querySelector('.tu-mic').dispatchEvent(pe(w,'pointerdown')); d.dispatchEvent(pe(w,'pointerup')); await wait(20);
    ok(F.cancels>c0&&!X.TV.speaking&&X.TV.on,'pressing the microphone stops the speech and listens',JSON.stringify([F.cancels,c0,X.TV.speaking,X.TV.on]));
    X.tvStop('cancel'); await wait(5);
    // nothing is spoken while fretmap plays, and playing stops the speech
    F.speakMs=5; F.spoken.length=0; X.st.playing=true; F.replies.push({content:[{type:'text',text:'Quiet please.'}],stop_reason:'end_turn'}); d.getElementById('tuIn').value='while playing'; T().querySelector('[data-tu=send]').click(); for(let i=0;i<300&&X.tu.busy;i++) await wait(2); await wait(20);
    ok(!F.spoken.length&&!F.calls.at(-1).stream,'nothing spoken while fretmap plays',F.spoken.length); X.st.playing=false;
    F.speakMs=3000; X.tvHush(); F.replies.push({content:[{type:'text',text:'Long one. Still going.'}],stop_reason:'end_turn'}); d.getElementById('tuIn').value='x'; T().querySelector('[data-tu=send]').click(); for(let i=0;i<300&&X.tu.busy;i++) await wait(2); await wait(20);
    const c1=F.cancels; X.st.playing=true; await wait(320); ok(F.cancels>c1&&!X.TV.speaking,'playing stops the speech'); X.st.playing=false; F.speakMs=5;
    // listen again after a spoken reply (the microphone is off while it speaks)
    X.saved.tuVAgain=true; F.replies.push({content:[{type:'text',text:'Sure thing.'}],stop_reason:'end_turn'}); const n0=F.recs.length;
    T().querySelector('.tu-mic').dispatchEvent(pe(w,'pointerdown')); d.dispatchEvent(pe(w,'pointerup')); await wait(20); F.recs.at(-1).say('thanks',true);
    let offWhileSpeaking=true; for(let i=0;i<300;i++){ await wait(3); if(X.TV.speaking&&X.TV.on) offWhileSpeaking=false; if(F.recs.length>n0+1) break; }
    ok(offWhileSpeaking&&F.recs.length===n0+2&&X.TV.on&&X.TV.how==='again','the microphone opens again once the reply is spoken, not during it',JSON.stringify([offWhileSpeaking,F.recs.length-n0,X.TV.how]));
    X.tvStop('cancel'); X.saved.tuVAgain=false;
    const lg=w.localStorage.getItem('fret-tutor-log-v1')||''; ok(/"kind":"voice","spoken":true/.test(lg)&&/"firstWords":\d+/.test(lg)&&/"endpoint":\d+/.test(lg),'timings go to the developer log',lg.split('\n').filter(l=>/voice/.test(l)).slice(-1)[0]);
    ok(!errs.length,'speaking errors',errs.join(' | ')); w.close(); }

  // errors say what to do; fallbacks
  { const {w,d,errs,F}=mk({store:{tuVEnd:0.4}}); await wait(60); const X=w.__fretDebug, T=()=>d.getElementById('tutor'); X.tuShow(true);
    const go=async()=>{ T().querySelector('.tu-mic').dispatchEvent(pe(w,'pointerdown')); d.dispatchEvent(pe(w,'pointerup')); await wait(20); }, msg=()=>d.getElementById('tuVMsg').textContent;
    F.gumErr='NotAllowedError'; await go(); ok(!X.TV.on&&/microphone is blocked for this page/.test(msg()),'microphone blocked: how to allow it',msg()); F.gumErr=null;
    T().querySelector('[data-tv=errx]').click(); ok(!msg().trim(),'an error can be dismissed',msg());
    F.gumErr='NotFoundError'; await go(); ok(/No microphone was found/.test(msg()),'no microphone',msg()); F.gumErr=null;
    await go(); F.recs.at(-1).fail('network'); await wait(10); ok(!X.TV.on&&/online speech service/.test(msg()),'network error names the fix',msg());
    await go(); const n=F.recs.length; F.recs.at(-1).fail('phrases-not-supported'); await wait(10); ok(X.TV.on&&F.recs.length===n+1&&!F.recs.at(-1).phrases.length,'phrases refused: listens again without them'); X.tvStop('cancel');
    F.trackStartThrows=true; X.TV.noTrack=false; await go(); ok(X.TV.on&&F.recs.at(-1).started&&!F.recs.at(-1).track,'a browser that can’t take the track listens to the default microphone'); X.tvStop('cancel'); F.trackStartThrows=false;
    ok(!errs.length,'error errors',errs.join(' | ')); w.close(); }
  { const {w,d,errs,F}=mk({local:'downloadable'}); await wait(60); const X=w.__fretDebug; X.tuShow(true); X.TV.noTrack=false;
    d.getElementById('tutor').querySelector('.tu-mic').dispatchEvent(pe(w,'pointerdown')); await wait(20);
    ok(F.recs[0]&&F.recs[0].processLocally===false,'no model on this computer yet: the online service (Quickest available)'); X.tvStop('cancel');
    ok(!errs.length,'online errors',errs.join(' | ')); w.close(); }
  { const {w,d,errs}=mk({noSR:true}); await wait(60); const X=w.__fretDebug; X.tuShow(true); const m=d.querySelector('#tutor .tu-mic');
    ok(m&&m.disabled&&/Chrome and Edge can/.test(m.dataset.tip),'no speech recognition: the button says which browsers can');
    ok(!errs.length,'no-SR errors',errs.join(' | ')); w.close(); }

  // more fluid (Evan chose all three, 2026-12-18): spoken-style answers read whole, talking over it with headphones, a smarter end of turn
  { const {w,d,errs,F}=mk({store:{tuSpeak:true,tuVSend:true,tuVEnd:0.4}}); await wait(60); const X=w.__fretDebug, T=()=>d.getElementById('tutor'); X.tuShow(true);
    const talk=async(words,final=true)=>{ T().querySelector('.tu-mic').dispatchEvent(pe(w,'pointerdown')); d.dispatchEvent(pe(w,'pointerup')); await wait(20); F.recs.at(-1).say(words,final); };
    const idle=async()=>{ for(let i=0;i<500&&(X.tu.busy||X.TV.speaking);i++) await wait(2); await wait(20); };
    F.replies.push({content:[{type:'text',text:'Keep the ring finger down.\nShape: x-0-2-2-1-0 | bar 5 | Am\n- Then move the other two together.\nView: {"tab":"explore"} | the neck\nOffer: a short session on it'}],stop_reason:'end_turn'});
    await talk('how do I get from E to A minor'); await wait(450); await idle();
    const sent=F.calls[0].messages.at(-1).content.map(c=>c.text||'').join('\n');
    ok(/The player said this out loud and will hear your answer spoken\. Answer the way you would talk/.test(sent)&&/how do I get from E to A minor$/.test(sent),'a spoken message asks for a spoken answer',sent.slice(-300));
    ok(F.spoken.map(u=>u.text).join(' | ')==='Keep the ring finger down. | Then move the other two together. | Want me to set up a short session on it?','the whole answer is read, markup skipped',F.spoken.map(u=>u.text).join(' | '));
    d.getElementById('tuIn').value='typed one'; T().querySelector('[data-tu=send]').click(); await idle();
    ok(!/out loud/.test(F.calls[1].messages.at(-1).content.map(c=>c.text||'').join(' ')),'a typed message has no spoken-answer note');
    // headphones: the microphone stays open while it speaks, and talking cuts it off and is sent as the next turn
    X.saved.tuVPhones=true; F.speakMs=3000; F.spoken.length=0; F.replies.push({content:[{type:'text',text:'Here is a long answer. It keeps going.'}],stop_reason:'end_turn'},{content:[{type:'text',text:'Sure.'}],stop_reason:'end_turn'});
    await talk('tell me about it'); await wait(450); for(let i=0;i<300&&!X.TV.speaking;i++) await wait(2); await wait(10);
    ok(X.TV.speaking&&X.TV.on&&X.TV.how==='barge','with headphones it listens while it speaks',JSON.stringify([X.TV.speaking,X.TV.on,X.TV.how]));
    const c0=F.cancels, n0=F.calls.length; F.recs.at(-1).say('wait, slower',true); await wait(5);
    ok(F.cancels>c0&&!X.TV.speaking&&X.TV.on&&X.TV.how==='click','talking over it stops the voice',JSON.stringify([F.cancels-c0,X.TV.speaking,X.TV.how]));
    F.speakMs=5; await wait(500); await idle(); ok(F.calls.length===n0+1&&/wait, slower$/.test(F.calls.at(-1).messages.at(-1).content.at(-1).text),'what you said over it is sent',F.calls.length-n0);
    X.saved.tuVPhones=false; if(X.TV.on) X.tvStop('cancel'); await wait(10);
    // end of turn: longer after a word that leads on, shorter after a finished sentence
    X.saved.tuVSend=false; X.saved.tuSpeak=false;
    await talk('play the A to the',false); await wait(700); ok(X.TV.on,'a trailing word waits longer than the pause'); await wait(1000); ok(!X.TV.on,'…but still ends');
    X.saved.tuVEnd=1.2; d.getElementById('tuIn').value=''; await talk('can you suggest a good',true); await wait(850); ok(X.TV.on,'a finished-looking phrase still waits the whole pause (it cut Evan off)',X.TV.on); await wait(600); ok(!X.TV.on,'…then ends');
    // what the recognizer makes up (Evan's log, 2026-12-18): its own hint words, one repeated, from near-silence
    const junk='Dorian '+'palm mute '.repeat(19)+'boom-chuck';
    ok(X.tvClean(junk)===''&&X.tvClean('Dorian boom-chuck')===''&&X.tvClean('um um um')==='','hint words alone or one phrase said 3+ times running is nothing',X.tvClean(junk));
    ok(X.tvClean('how do I palm mute the D')==='how do I palm mute the D'&&X.tvClean('Mixolydian, please')==='Mixolydian, please'&&X.tvClean('play it again and again')==='play it again and again','real speech with hint words is kept');
    ok(X.tvClean('play the '+'palm mute '.repeat(5)+'part')==='play the part','a repeated run is cut out of real speech',X.tvClean('play the palm mute palm mute palm mute part'));
    ok(F.recs.at(-1)&&F.recs.at(-1).phrases.every(p=>p.boost===1),'hint words get a light boost',F.recs.at(-1)&&F.recs.at(-1).phrases[0]&&F.recs.at(-1).phrases[0].boost);
    d.getElementById('tuIn').value=''; await talk(junk,false); await wait(20); F.recs.at(-1).say(junk,true); await wait(1700);
    ok(d.getElementById('tuIn').value===''&&!X.TV.heard,'made-up words never reach the box',d.getElementById('tuIn').value); if(X.TV.on) X.tvStop('cancel'); await wait(10);
    // with headphones: made-up words don't stop the voice and aren't sent; real words still do
    X.saved.tuVPhones=true; X.saved.tuSpeak=true; X.saved.tuVSend=true; F.speakMs=3000; F.replies.push({content:[{type:'text',text:'Here is a long answer. It keeps going.'}],stop_reason:'end_turn'},{content:[{type:'text',text:'OK.'}],stop_reason:'end_turn'});
    d.getElementById('tuIn').value='go on'; T().querySelector('[data-tu=send]').click(); for(let i=0;i<300&&!(X.TV.speaking&&X.TV.on);i++) await wait(2); await wait(10);
    const nb=F.calls.length, cb=F.cancels; F.recs.at(-1).say('Dorian palm mute palm mute palm mute',false); await wait(5); F.recs.at(-1).say(junk,true); await wait(1700);
    ok(X.TV.speaking&&F.cancels===cb&&F.calls.length===nb&&d.getElementById('tuIn').value==='','made-up words don’t barge in, fill the box or send',JSON.stringify([X.TV.speaking,F.cancels-cb,F.calls.length-nb,d.getElementById('tuIn').value.slice(0,40)]));
    F.recs.at(-1).say(junk+' hold on',true); await wait(5); ok(F.cancels>cb&&!X.TV.speaking&&X.TV.how==='click'&&/hold on$/.test(d.getElementById('tuIn').value),'real words after them still barge in',d.getElementById('tuIn').value);
    X.saved.tuVPhones=false; X.saved.tuVSend=false; F.speakMs=5; X.TV.heard=''; if(X.TV.on) X.tvStop('cancel'); await idle();
    ok(!errs.length,'fluid errors',errs.join(' | ')); w.close(); }

  // Settings › Tutor › Voice: microphone list, test with a level and the words, switches, voice, speed, model
  { const {w,d,errs,F}=mk(); await wait(60); const X=w.__fretDebug; X.setOpen('tutor'); await wait(30); const S=()=>d.getElementById('setpage');
    const sel=S().querySelector('#tvMic'); ok(sel&&[...sel.options].map(o=>o.textContent).join('|')==='Default (the computer’s)|Line In 1 (USB Audio Interface)|Microphone (USB Podcast Mic)','every input is listed, outputs aren’t',sel&&[...sel.options].map(o=>o.textContent).join('|'));
    sel.value='d-usbmic'; sel.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.saved.tuMic&&X.saved.tuMic.id==='d-usbmic'&&X.saved.tuMic.label==='Microphone (USB Podcast Mic)','the microphone is remembered');
    S().querySelector('[data-tv=test]').click(); await wait(150);
    ok(X.TV.on&&X.TV.test&&F.gum.at(-1).audio.deviceId.exact==='d-usbmic'&&S().querySelector('#tvLv')&&+S().querySelector('#tvLv').style.getPropertyValue('--lv')>0.5,'Test listens with a level meter',S().querySelector('#tvLv')&&S().querySelector('#tvLv').style.getPropertyValue('--lv'));
    F.recs.at(-1).say('testing one two'); await wait(5); ok(/Heard: testing one two/.test(S().querySelector('#tvTest').textContent)&&d.getElementById('tuIn')?.value!=='testing one two','Test shows the words, not in the box',S().querySelector('#tvTest').textContent);
    S().querySelector('[data-tv=test]').click(); await wait(5); ok(!X.TV.on&&/Heard: testing one two/.test(S().querySelector('#tvTest').textContent),'Test stops and keeps what it heard');
    ok(/Model: on this computer/.test(S().textContent),'whether the speech model is on this computer',S().querySelector('#tvLocal')?.parentNode.textContent);
    const swb=k=>S().querySelector(`[data-tv=sw][data-v=${k}]`); for(const k of ['tuVSend','tuSpeak','tuVPhones','tuVAgain']){ const a=X.saved[k]; swb(k).click(); ok(X.saved[k]===!a&&swb(k).getAttribute('aria-pressed')===String(!a),`switch ${k}`); }
    const v=S().querySelector('#tvVoice'); ok([...v.options].map(o=>o.textContent).join('|')==='Local voice|Web voice (online)','voices: this computer’s first, online marked'); v.value='v-web'; v.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.saved.tuVoice==='v-web','voice remembered');
    const r=S().querySelector('#tvRate'); r.value='1.4'; r.dispatchEvent(new w.Event('input',{bubbles:true})); ok(S().querySelector('#tvRateV').textContent==='1.40×','speed shows as it moves'); r.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.saved.tuVRate===1.4,'speed remembered');
    S().querySelector('[data-tv=hear]').click(); await wait(5); ok(F.spoken.at(-1)&&F.spoken.at(-1).voice.voiceURI==='v-web'&&F.spoken.at(-1).rate===1.4&&/E over G sharp to A add 9/.test(F.spoken.at(-1).text),'Hear it uses the voice and speed');
    const m=S().querySelector('#tvModel'); m.value='claude-sonnet-5-5'; m.dispatchEvent(new w.Event('change',{bubbles:true})); ok(X.saved.tuVModel==='claude-sonnet-5-5','model when talking remembered');
    const untipped=[...S().querySelectorAll('.tu-set [data-tv]')].filter(b=>!b.dataset.tip&&b.tagName!=='SPAN'); ok(!untipped.length,'every voice control has a tip',untipped.map(b=>b.outerHTML.slice(0,80)).join(' '));
    ok(!errs.length,'settings errors',errs.join(' | ')); w.close(); }
  console.log(bad?`voice: ${bad} failed`:'voice: all passed'); process.exit(bad?1:0);
})();
