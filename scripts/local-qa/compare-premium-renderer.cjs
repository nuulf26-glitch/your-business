// Compare the same saved merchant document in the old and new local renderers.
// No provider calls. Private fixture bytes are checked against the owned record.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('@playwright/test');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {prepareVisualAssets}=require('../../backend/dist/visual-private-assets');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const root=path.resolve('.local-qa/live-provider/final-20261224-f'),db=new PrismaClient();
const revision=process.env.CYB_RENDER_REVISION||'v2';
if(!['v2','v3','v4'].includes(revision))throw Error('Invalid renderer revision.');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const save=(f,v)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(v,null,2),{mode:0o600});fs.renameSync(f+'.tmp',f);};
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{for(const industry of process.argv.slice(2)){
  if(!['fashion','jewelry','restaurant','technology'].includes(industry))throw Error('Invalid scope.');
  const dir=path.join(root,industry),state=read(path.join(dir,'state.json'));
  if(!state.complete)throw Error('Completed source required.');
  const business=await db.business.findUnique({where:{slug:state.slug},include:{website:true}});
  if(business?.settings?.syntheticQA!==true||!business.website?.published)throw Error('Synthetic publication required.');
  const model=business.website.published;
  const products=(await db.product.findMany({where:{businessId:business.id}}))
   .filter(r=>!['hidden','archived'].includes(r.data?.status)).map(r=>({...r.data,id:r.id,name:r.name}));
  const visual=await prepareVisualAssets({model,products,catalog:business.settings.businessCatalog||{}},async id=>{
   const asset=await db.mediaAsset.findFirst({where:{id,ownerId:business.ownerId,status:'READY'}});
   const store=path.join(root,'media-store'),manifest=read(path.join(store,'manifest.json'));
   if(!asset||manifest[asset.objectKey]?.file!==id)throw Error('Owned fixture missing.');
   const bytes=fs.readFileSync(path.join(store,id));
   if(crypto.createHash('sha256').update(bytes).digest('base64')!==asset.checksum)throw Error('Fixture checksum mismatch.');
   return 'data:'+asset.contentType+';base64,'+bytes.toString('base64');
  });
  const out=path.join(dir,'renderer-comparison-'+revision);fs.mkdirSync(out,{recursive:true,mode:0o700});
  const manifest=path.join(out,'manifest.json');
  const entries=fs.existsSync(manifest)?read(manifest).entries:[];
  for(const [label,origin] of [['before',revision!=='v2'?'http://127.0.0.1:4789':'http://127.0.0.1:4795'],['after','http://127.0.0.1:4794']]){
   const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await context.addInitScript(data=>{const q=new URLSearchParams(location.search);
     window.__CYB_VISUAL_INPUT__={...data,slug:q.get('slug')||'',device:q.get('device')};},visual);
    const page=await context.newPage();
    for(const target of model.pages)for(const width of [1440,768,390]){
     if(entries.some(e=>e.label===label&&e.pageId===target.id&&e.width===width))continue;
     const query=new URLSearchParams({slug:target.slug||'',device:width===390?'mobile':width===768?'tablet':'desktop'});
     await page.setViewportSize({width,height:900});
     await page.goto(origin+'/visual-render.html?'+query,{waitUntil:'load'});
     await page.locator('.cyb-site').waitFor();
     const checks=await page.evaluate(async()=>{await document.fonts.ready;
      await Promise.all([...document.images].map(async i=>{i.loading='eager';try{await i.decode();}catch{}}));
      return {purpose:document.querySelector('.cyb-site')?.dataset.pagePurpose||null,
       catalogColumns:[...document.querySelectorAll('.cyb-shop-grid')].map(e=>getComputedStyle(e).gridTemplateColumns),
       overflow:document.documentElement.scrollWidth>innerWidth+1,
       brokenImages:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.alt)};});
     const file=[label,target.id,width].join('-')+'.png';
     await page.screenshot({path:path.join(out,file),fullPage:true,timeout:30000});
     entries.push({label,pageId:target.id,title:target.title,width,file,...checks});
     save(manifest,{source:'Same authenticated synthetic publication in two local renderer builds',entries});
    }
   }finally{await context.close();}
  }
  console.log(industry,'renderer comparisons',entries.length);
 }}finally{await browser.close();await db.$disconnect();}
})().catch(e=>{console.error('Renderer comparison stopped:',e.message.slice(0,160));process.exitCode=1;});
