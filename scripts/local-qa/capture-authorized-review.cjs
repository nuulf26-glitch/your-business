// Non-billable screenshots and accessibility evidence from the saved synthetic result.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('@playwright/test'), AxeBuilder=require('@axe-core/playwright').default;
const root=path.resolve('dist'),dir=path.resolve('.local-qa/live-provider/authorized-20261226-v2');
const model=require('../../docs/qa/staging-arabic-review/model.json');
const catalog=require('../../tests/fixtures/rich-merchant-catalogs.cjs').restaurant;
const out=path.join(dir,'review');fs.mkdirSync(out,{recursive:true,mode:0o700});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
 res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CYB_CHROMIUM_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const results=[];
 try{
  for(const page of model.pages.filter(p=>!process.env.CYB_REVIEW_PAGE||p.id===process.env.CYB_REVIEW_PAGE))for(const [device,width,height] of [['desktop',1280,800],['tablet',768,1024],['mobile',390,844]]){
   const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
   await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   await context.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data;},{model,products:[],catalog,slug:page.slug,device});
   const tab=await context.newPage();await tab.goto(origin+'/visual-render.html',{waitUntil:'networkidle'});
   await tab.locator('.cyb-site').waitFor();
   await tab.locator('img').evaluateAll(async imgs=>Promise.all(imgs.map(async i=>{i.loading='eager';try{await i.decode();}catch{}})));
   const scan=await new AxeBuilder({page:tab}).analyze();
   const layout=await tab.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,
    brokenImages:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length,
    lang:document.documentElement.lang,dir:document.documentElement.dir,
    headings:document.querySelectorAll('h1,h2,h3').length,main:document.querySelectorAll('main').length}));
   await tab.locator('.cyb-site').screenshot({path:path.join(out,page.id+'-'+device+'.png'),animations:'disabled'});
   results.push({page:page.id,device,layout,violations:scan.violations.map(v=>v.id),details:scan.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target),summary:v.nodes.map(n=>n.failureSummary)})),incomplete:scan.incomplete.map(v=>v.id)});
   await context.close();
  }
 }finally{await browser.close();server.close();}
 fs.writeFileSync(path.join(out,process.env.CYB_REVIEW_PAGE?'diagnostic.json':'automated.json'),JSON.stringify(results,null,2),{mode:0o600});
 console.log(JSON.stringify({views:results.length,violations:results.reduce((n,r)=>n+r.violations.length,0),
  incomplete:[...new Set(results.flatMap(r=>r.incomplete))],overflow:results.filter(r=>r.layout.overflow).length,
  brokenImages:results.reduce((n,r)=>n+r.layout.brokenImages,0)}));
})().catch(e=>{server.close();console.error(e.message);process.exitCode=1;});
