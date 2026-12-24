const {spawn}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const readline=require('node:readline');

// SSH startup can be retried before dispatch. Once a line has been written,
// its outcome is uncertain until the remote checkpoint is inspected.
function stagingBridge(){
 const source=fs.readFileSync(path.join(__dirname,'bridge-remote.cjs')).toString('base64');
 const command=`node -e "eval(Buffer.from('${source}','base64').toString())"`;
 let connection=null,closed=false;
 function connect(){
  const child=spawn('render',['ssh','srv-dbf7a6u7bikc73cevhjg','--output','text','--','-o','BatchMode=yes',command],
   {stdio:['pipe','pipe','pipe']});
  const pending=new Map();let sequence=0,dead=false,readyResolve,readyReject;
  const ready=new Promise((resolve,reject)=>{readyResolve=resolve;readyReject=reject;});
  ready.catch(()=>{});
  const startup=setTimeout(()=>{fail();child.kill();},90000);
  function fail(){
   if(dead)return;dead=true;clearTimeout(startup);
   readyReject(Error('Staging SSH bridge unavailable.'));
   for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('Staging SSH outcome uncertain.'));}
   pending.clear();if(connection===current)connection=null;
  }
  const current={child,ready,pending,fail,get dead(){return dead;},next:()=>++sequence};
  child.on('error',fail);child.on('exit',fail);child.stdin.on('error',fail);
  child.stderr.resume();
  readline.createInterface({input:child.stdout}).on('line',line=>{
   try{
    const message=JSON.parse(line);
    if(message.ready){clearTimeout(startup);readyResolve();return;}
    if(message.fatal){fail();child.kill();return;}
    const p=pending.get(message.id);
    if(p){clearTimeout(p.timer);pending.delete(message.id);
     p.resolve({ok:message.status>=200&&message.status<300,status:message.status,json:async()=>message.data});}
   }catch{fail();child.kill();}
  });
  return current;
 }
 async function fetcher(url,options={}){
  if(closed){const e=Error('Staging bridge closed.');e.beforeDispatch=true;throw e;}
  let current;
  for(let attempt=0;attempt<2;attempt++){
   current=connection||(connection=connect());
   try{await current.ready;if(current.dead)throw Error();break;}
   catch{
    current.fail();current.child.kill();
    if(attempt===1||closed){const e=Error('Staging SSH unavailable before dispatch.');e.beforeDispatch=true;throw e;}
   }
  }
  if(current.dead||closed){const e=Error('Staging SSH unavailable before dispatch.');e.beforeDispatch=true;throw e;}
  const id=current.next();
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{current.pending.delete(id);current.fail();current.child.kill();
    reject(Error('Staging SSH outcome uncertain.'));},200000);
   current.pending.set(id,{resolve,reject,timer});
   try{current.child.stdin.write(JSON.stringify({id,url:String(url),method:options.method||'GET',body:options.body})+'\n',error=>{
    if(error){clearTimeout(timer);current.pending.delete(id);reject(Error('Staging SSH outcome uncertain.'));}
   });}catch{clearTimeout(timer);current.pending.delete(id);reject(Error('Staging SSH outcome uncertain.'));}
  });
 }
 return {fetch:fetcher,close:()=>{closed=true;if(connection){const c=connection;c.fail();c.child.kill();}}};
}
module.exports={stagingBridge};
