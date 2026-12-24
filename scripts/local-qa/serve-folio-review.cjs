// Read-only, loopback-only viewer for local synthetic comparison screenshots.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.CYB_COMPARISON_DIR||'.local-qa/folio-comparison');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
http.createServer((req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1');
    if(req.method!=='GET'){res.writeHead(405).end();return;}
    if(url.pathname==='/'){
      const {entries,source}=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
      const groups=new Map();
      for(const e of entries){
        const key=[e.industry,e.page,e.width].join('-');
        if(!groups.has(key))groups.set(key,{});
        groups.get(key)[e.phase]=e;
      }
      const cards=[...groups.values()].filter(g=>g.before&&g.after).map(({before,after})=>
        `<section><h2>${esc(before.industry)} · ${esc(before.title)} · ${before.width}px</h2>
        <div class="pair">${[before,after].map(e=>`<div><h3>${e.phase==='before'?'Before':'After'}</h3>
        <a href="/${esc(e.key)}.png" target="_blank" rel="noopener"><img loading="lazy" src="/${esc(e.key)}.png" alt="${esc(e.phase+' '+e.title+' complete page')}"></a></div>`).join('')}</div></section>`).join('');
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1">
      <title>CYB composition comparison</title><style>body{font:16px/1.5 system-ui;margin:24px;color:#222;background:#f4f3ef}h1,h2,h3{line-height:1.2}section{margin:32px 0;border-top:1px solid #999}.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.pair img{width:100%;height:auto;border:1px solid #aaa;background:white}@media(max-width:650px){.pair{grid-template-columns:1fr}}</style>
      <h1>CYB complete-page comparisons</h1><p>Open any image at full size. ${source?.includes('Synthetic mock')?'Synthetic mock compiler outputs compare the previous presentation with editable story and catalog treatments. These are not live AI generations.':'Saved sites compare the original rendering with new composition rules. Fresh sites compare the generated candidate with the automatically selected version. Replay sites show the latest deterministic compiler applied to a saved output.'} Human acceptance remains separate.</p>${cards}</html>`);
      return;
    }
    if(!/^\/[a-zA-Z0-9_-]+\.png$/.test(url.pathname)){res.writeHead(404).end();return;}
    const file=path.join(root,path.basename(url.pathname));
    if(!fs.existsSync(file)){res.writeHead(404).end();return;}
    res.setHeader('Content-Type','image/png');res.setHeader('X-Content-Type-Options','nosniff');
    fs.createReadStream(file).pipe(res);
  }catch{res.writeHead(404).end();}
}).listen(Number(process.env.CYB_COMPARISON_PORT)||4784,'127.0.0.1',()=>console.log('Loopback comparison viewer ready'));
