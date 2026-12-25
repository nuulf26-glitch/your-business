// Local-only screenshot service. Start explicitly with a token and Chromium.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {measureMobileStoryCrops,measureSectionSpacing}=require('./render-diagnostics.cjs');
const token=process.env.CYB_VISUAL_RENDERER_TOKEN;
if(!token||token.length<24)throw Error('A strong local renderer token is required.');
const root=path.resolve(__dirname,'../../dist'),port=Number(process.env.CYB_VISUAL_RENDERER_PORT||4781);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'};
let busy=false;
const server=http.createServer(async(req,res)=>{
 let acquired=false;
 try{
  if(req.method==='GET'){
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   const file=path.resolve(root,'.'+pathname);
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
   res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);return;
  }
  if(req.method!=='POST'||req.url!=='/render'||req.headers.authorization!=='Bearer '+token||busy){res.writeHead(403).end();return;}
  busy=true;acquired=true;
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>30000000){res.writeHead(413).end();busy=false;return;}chunks.push(chunk);}
  const {model,products,catalog,viewIds,includeTablet}=JSON.parse(Buffer.concat(chunks));
  if(!Array.isArray(model?.pages)||model.pages.length>12||!model.pages.length)throw Error('Invalid pages');
  const browser=await chromium.launch({headless:true,chromiumSandbox:true,...(process.env.CYB_CHROMIUM_PATH?{executablePath:process.env.CYB_CHROMIUM_PATH}:{})});
  try{
   const frames=[];
   if(!Array.isArray(products||[])||(products||[]).length>30)throw Error('Product limit');
   let views=[...model.pages.map(p=>({id:p.id,slug:p.slug})),...(products||[]).map(p=>({id:'product:'+p.id,productId:p.id}))];
   if(viewIds!==undefined){
    if(!Array.isArray(viewIds)||!viewIds.length||viewIds.length>2||new Set(viewIds).size!==viewIds.length||
      viewIds.some(id=>!views.some(v=>v.id===id)))throw Error('Invalid view selection');
    views=views.filter(v=>viewIds.includes(v.id));
   }
   for(const page of views)for(const device of (includeTablet===true?['desktop','tablet','mobile']:['desktop','mobile'])){
    const context=await browser.newContext({viewport:device==='desktop'?{width:1280,height:800}:device==='tablet'?{width:768,height:1024}:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
    const origin='http://127.0.0.1:'+port;
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    await context.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data;},{model,products,catalog,slug:page.slug,productId:page.productId,device});
    const tab=await context.newPage();
    await tab.goto(origin+'/visual-render.html',{waitUntil:'networkidle',timeout:15000});
    await tab.locator(page.productId?'.product-page':'.cyb-site').waitFor({timeout:10000});
    const missing=await tab.locator('img').evaluateAll(async imgs=>{
      await Promise.all(imgs.map(async img=>{img.loading='eager';try{await img.decode();}catch{}}));
      return imgs.filter(i=>!i.complete||!i.naturalWidth).length;
    });
    if(missing)throw Error('A website image could not be rendered.');
    // JPEG keeps complete product grids within the provider and SSH payload
    // limits while retaining the full page for visual review.
    const image=await tab.screenshot({type:'jpeg',quality:82,fullPage:true,animations:'disabled',timeout:15000});
    const storyCropRisks=device==='mobile'&&!page.productId?await tab.evaluate(measureMobileStoryCrops):[];
    const sectionSpacing=!page.productId?await tab.evaluate(measureSectionSpacing):[];
    frames.push({pageId:page.id,device,image:'data:image/jpeg;base64,'+image.toString('base64'),
      ...(storyCropRisks.length?{storyCropRisks}:{}),...(sectionSpacing.length?{sectionSpacing}:{})});
    await context.close();
   }
   await browser.close();busy=false;
   res.setHeader('Content-Type','application/json');res.end(JSON.stringify({frames}));
  }finally{await browser.close();}
 }catch(error){console.error('Render failed:',error.name);if(!res.headersSent)res.writeHead(500);res.end();}finally{if(acquired)busy=false;}
});
server.listen(port,'127.0.0.1');
