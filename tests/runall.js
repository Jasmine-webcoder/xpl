#!/usr/bin/env node
// Run the browser tests and write one line per test to reg.txt.
// Exits 1 if any test failed or crashed, so `npm test` is a real gate.
const {spawn}=require('child_process'),fs=require('fs'),path=require('path');
const dir=__dirname,out=path.join(dir,'reg.txt'),timeout=Number(process.env.TMO||150)*1000,live=!!process.env.LIVE;
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&!['harness.js','runall.js'].includes(f)).sort();
const native=fs.existsSync(path.join(dir,'..','native','www'));
const skip=f=>f==='test4.js'&&!live?'live Firebase test (set LIVE=1)'
  :['nativecheck.js','livecheck.js'].includes(f)&&!native?'needs native/www (run native/build.mjs)':null;
// Several tests at a time (JOBS=1 for one by one), each with its own port for the test server (9101 up: no test has one of those fixed).
const lines=[],jobs=Math.max(1,Number(process.env.JOBS)||Math.min(3,Math.floor(require('os').cpus().length*.75)));
function run(f,port){return new Promise(done=>{
  const why=skip(f);if(why)return done(`${f.slice(0,-3)} SKIP ${why}`);
  const c=spawn(process.execPath,[path.join(dir,f)],{env:{...process.env,TEST_PORT:port}});let text='',late=false;
  const tm=setTimeout(()=>{late=true;c.kill('SIGKILL')},timeout);
  c.stdout.on('data',d=>text+=d);c.stderr.on('data',d=>text+=d);
  c.on('close',code=>{clearTimeout(tm);const p=(text.match(/^PASS /gm)||[]).length,fl=(text.match(/^FAIL /gm)||[]).length;
    const crashed=late||code==null||(fl===0&&(code!==0||/TimeoutError|Error:|exceeded/.test(text)));
    if(fl)console.log(text.split('\n').filter(l=>/^FAIL /.test(l)).map(l=>'   '+l.slice(0,300)).join('\n'));
    done(`${f.slice(0,-3)} pass=${p} fail=${fl} rc=${late?'timeout':code} ${crashed?'crash':'ok'}`)})})}
(async()=>{
const queue=[...files];
await Promise.all(Array.from({length:jobs},async(_,i)=>{while(queue.length){const line=await run(queue.shift(),9101+i);lines.push(line);console.log(line)}}));
lines.sort();
fs.writeFileSync(out,lines.join('\n')+'\n');
const bad=lines.some(l=>/ fail=[1-9]| crash$| rc=timeout/.test(l));
console.log(bad?'TESTS FAILED':'ALL TESTS PASSED');
process.exitCode=bad?1:0;
})();
