// Serve the saved synthetic review site on loopback without API or provider access.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../../dist');
const model=require('../../docs/qa/staging-arabic-review/model.json');
const catalog=require('../../tests/fixtures/rich-merchant-catalogs.cjs').restaurant;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
if(!fs.existsSync(path.join(root,'visual-render.html')))throw Error('Build the frontend first with npm run build.');
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 res.setHeader('Content-Security-Policy',"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'");
 res.setHeader('Cache-Control','no-store');
 if(url.pathname==='/review'||url.pathname.startsWith('/review/')){
  const slug=url.pathname.slice('/review'.length).replace(/^\//,'');
  if(!model.pages.some(p=>(p.slug||'')===slug)){res.writeHead(404).end();return;}
  const device=['desktop','tablet','mobile'].includes(url.searchParams.get('device'))?url.searchParams.get('device'):'auto';
  const data=JSON.stringify({model,catalog,products:[],slug,device,baseUrl:'/review'}).replace(/</g,'\\u003c');
  const html=fs.readFileSync(path.join(root,'visual-render.html'),'utf8').replace('</head>','<script>window.__CYB_VISUAL_INPUT__='+data+';</script></head>');
  res.writeHead(200,{'content-type':types['.html']}).end(html);return;
 }
 let file;
 try{file=path.resolve(root,'.'+decodeURIComponent(url.pathname));}catch{res.writeHead(400).end();return;}
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
const port=Number(process.env.CYB_REVIEW_PORT||4796);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid review port.');
server.listen(port,'127.0.0.1',()=>console.log('Independent review at http://127.0.0.1:'+port+'/review'));
