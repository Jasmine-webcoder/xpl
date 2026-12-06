#!/usr/bin/env node
// Run each browser test in turn and write one line per test to reg.txt.
// Exits 1 if any test failed or crashed, so `npm test` is a real gate.
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path');
const dir=__dirname,out=path.join(dir,'reg.txt'),timeout=Number(process.env.TMO||150)*1000,live=!!process.env.LIVE;
const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&!['harness.js','runall.js'].includes(f)).sort();
const native=fs.existsSync(path.join(dir,'..','native','www'));
const skip=f=>f==='test4.js'&&!live?'live Firebase test (set LIVE=1)'
  :['nativecheck.js','livecheck.js'].includes(f)&&!native?'needs native/www (run native/build.mjs)':null;
const lines=[];
for(const f of files){
  const why=skip(f);
  if(why){lines.push(`${f.slice(0,-3)} SKIP ${why}`);console.log(lines[lines.length-1]);continue}
  const r=spawnSync(process.execPath,[path.join(dir,f)],{encoding:'utf8',timeout,maxBuffer:1<<30});
  const text=(r.stdout||'')+(r.stderr||''),p=(text.match(/^PASS /gm)||[]).length,fl=(text.match(/^FAIL /gm)||[]).length;
  const crashed=r.status==null||(fl===0&&(r.status!==0||/TimeoutError|Error:|exceeded/.test(text)));
  const line=`${f.slice(0,-3)} pass=${p} fail=${fl} rc=${r.status==null?'timeout':r.status} ${crashed?'crash':'ok'}`;
  lines.push(line);console.log(line);
}
fs.writeFileSync(out,lines.join('\n')+'\n');
const bad=lines.some(l=>/ fail=[1-9]| crash$| rc=timeout/.test(l));
console.log(bad?'TESTS FAILED':'ALL TESTS PASSED');
process.exitCode=bad?1:0;
