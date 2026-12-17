// npm run autostart: start fretmap's server (serve.js, hidden) whenever you log on to Windows, and start it now, so
// http://localhost:8000/ is always there with your data folder. `npm run autostart -- off` takes it away again.
// It puts a small script, fretmap-server.vbs, in your Startup folder (no admin rights needed). Port and data folder: serve.js.
const fs=require('fs'), path=require('path'), {spawn}=require('child_process');
const off=process.argv.includes('off'), root=path.resolve(__dirname,'..');
if(process.platform!=='win32'){
  console.log('This sets up Windows. On a Mac or Linux, have your login items run:\n  '+process.execPath+' '+path.join(root,'serve.js'));
  process.exit(0);
}
const dir=path.join(process.env.APPDATA,'Microsoft','Windows','Start Menu','Programs','Startup'), f=path.join(dir,'fretmap-server.vbs');
if(off){ fs.rmSync(f,{force:true}); console.log('fretmap no longer starts with Windows. (A server running now keeps running until you log off.)'); process.exit(0); }
const q=s=>s.replace(/"/g,'""'), env=process.env.FRETMAP_DATA?`sh.Environment("PROCESS")("FRETMAP_DATA") = "${q(process.env.FRETMAP_DATA)}"\r\n`:'';
fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(f,`' Starts fretmap's server hidden at log-on (made by npm run autostart in ${root}; npm run autostart -- off removes it).\r\n`+
  `Set sh = CreateObject("WScript.Shell")\r\nsh.CurrentDirectory = "${q(root)}"\r\n${env}sh.Run """${q(process.execPath)}"" serve.js", 0, False\r\n`);
spawn('wscript.exe',[f],{detached:true,stdio:'ignore'}).unref();
console.log(`fretmap now starts with Windows (${f}), and it's starting now.\nOpen http://localhost:8000/ in Chrome. Your data is kept in the folder serve.js names (Documents\\fretmap-data unless FRETMAP_DATA says otherwise).`);
