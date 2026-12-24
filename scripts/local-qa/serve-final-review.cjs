// Loopback-only evidence viewer. Account files, models and ledgers are never served.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const run=process.argv[2];
if(!/^final-[a-z0-9-]{8,60}$/.test(run||''))throw Error('Isolated QA run required.');
const root=path.resolve('.local-qa/live-provider',run);
http.createServer((req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  const match=pathname.match(/^\/(technology|fashion|jewelry|restaurant|fresh-restaurant)\/(browser|browser-current|candidates|replay|grid-before|page-before)\/([a-zA-Z0-9_-]+\.png)$/);
  if(req.method!=='GET'||!(pathname==='/'||pathname==='/review.html'||match)){res.writeHead(404).end();return;}
  let file=path.join(root,'review.html');
  if(match){
   if(match[1]==='fresh-restaurant'){
    if(run!=='final-20261224-b'){res.writeHead(404).end();return;}
    file=path.join(path.dirname(root),'final-20261224-c','restaurant',match[2],match[3]);
   }else file=path.join(root,match[1],match[2],match[3]);
  }
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.setHeader('Content-Type',file.endsWith('.png')?'image/png':'text/html; charset=utf-8');
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'");
  fs.createReadStream(file).pipe(res);
 }catch{res.writeHead(400).end();}
}).listen(4783,'127.0.0.1',()=>console.log('Review evidence at http://127.0.0.1:4783'));
