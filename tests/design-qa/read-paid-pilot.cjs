const fs=require('node:fs'), path=require('node:path');
const input=process.argv[2];
if(!input) throw new Error('Pass the captured staging output file.');
const events=fs.readFileSync(input,'utf8').split('\n').filter(line=>line.startsWith('CYB_PILOT_EVENT '))
  .map(line=>JSON.parse(line.slice('CYB_PILOT_EVENT '.length)));
const last=events.at(-1);
if(!last||!['finished','stopped'].includes(last.event)) throw new Error('Incomplete capture. Reconcile before any retry.');
const rows=events.filter(event=>event.event==='complete').map(event=>event.row);
if(last.event!=='finished'||rows.length!==10||last.generations!==10||last.edits!==10||last.reservedMicroUsd>1210000)
  throw new Error('Pilot stopped or incomplete. Preserve capture and reconcile before any retry.');
fs.writeFileSync(path.join(__dirname,'paid-sites.generated.json'),JSON.stringify(rows));
const out=path.resolve('docs/qa/commercial-paid-pilot-20261220');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'usage.json'),JSON.stringify({
  model:'gpt-5.4-mini-2026-03-17',approvedMaxUsd:1.21,
  ...last,events:events.filter(e=>e.event==='usage'||e.event==='rate_limit')
},null,2)+'\n');
console.log('Imported 10 synthetic pilot results. No provider calls made.');
