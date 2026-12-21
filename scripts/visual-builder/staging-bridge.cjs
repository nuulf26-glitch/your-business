const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const readline=require('node:readline');
function stagingBridge(){
 const source=fs.readFileSync(path.join(__dirname,'bridge-remote.cjs')).toString('base64');
 // The command contains code only. Authentication uses Render's existing SSH session.
 const command='node -e "eval(Buffer.from(\''+source+'\',\'base64\').toString())"';
 const child=spawn('render',['ssh','srv-dbf7a6u7bikc73cevhjg','--output','text','--','-o','BatchMode=yes',command],
  {stdio:['pipe','pipe','pipe']});
 const pending=new Map();let sequence=0,closed=false;
 const fail=()=>{closed=true;for(const p of pending.values())p.reject(Error('Staging SSH bridge closed.'));pending.clear();};
 child.on('error',fail);child.on('exit',fail);
 // Drain SSH diagnostics without emitting them.
 child.stderr.resume();
 readline.createInterface({input:child.stdout}).on('line',line=>{
  try{const message=JSON.parse(line);if(message.fatal)return fail();const p=pending.get(message.id);
   if(p){pending.delete(message.id);p.resolve({ok:message.status>=200&&message.status<300,status:message.status,
    json:async()=>message.data});}}catch{fail();}
 });
 const fetcher=async(url,options={})=>{
  if(closed)throw Error('Staging SSH bridge unavailable.');
  const id=++sequence;
  return new Promise((resolve,reject)=>{
   pending.set(id,{resolve,reject});
   child.stdin.write(JSON.stringify({id,url:String(url),method:options.method||'GET',body:options.body})+'\n',error=>{
    if(error){pending.delete(id);reject(Error('Staging SSH bridge unavailable.'));}
   });
  });
 };
 return {fetch:fetcher,close:()=>{child.stdin.end();child.kill();fail();}};
}
module.exports={stagingBridge};
