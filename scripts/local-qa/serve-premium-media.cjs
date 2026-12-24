// Read-only loopback object storage for synthetic QA assets only.
// No production credentials or external storage are used.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const roots=['final-20261224-f','final-20261224-g'].map(run=>path.resolve('.local-qa/live-provider',run,'media-store'));
if(process.env.NODE_ENV!=='test')throw Error('Test environment required.');
http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:4792'),prefix='/cyb-qa-local/';
  if(!['GET','HEAD'].includes(req.method)||!url.pathname.startsWith(prefix)){res.writeHead(404).end();return;}
  const key=decodeURIComponent(url.pathname.slice(prefix.length));
  const root=roots.find(dir=>{
   try{return !!JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'))[key];}catch{return false;}
  });
  if(!root){res.writeHead(404).end();return;}
  const entry=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'))[key];
  if(!entry||!/^[a-f0-9-]{36}$/.test(entry.file)){res.writeHead(404).end();return;}
  const file=path.join(root,entry.file),stat=fs.statSync(file);
  res.writeHead(200,{'Content-Type':entry.type,'Content-Length':stat.size,'Cross-Origin-Resource-Policy':'cross-origin'});
  if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(404).end();}
}).listen(4792,'127.0.0.1',()=>console.log('Synthetic QA object store on loopback.'));
