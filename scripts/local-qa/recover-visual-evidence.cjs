// Render saved isolated QA checkpoints without calling any AI provider.
const fs=require('node:fs'),path=require('node:path');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {chromium}=require('@playwright/test');
const db=new PrismaClient(),out=path.resolve('.local-qa/live-provider/evidence/technology/recovered');
const requestId='42bce653-3776-43b9-bcea-b7d05fc5dd65';
fs.mkdirSync(out,{recursive:true,mode:0o700});
function save(name,data){const f=path.join(out,name);fs.writeFileSync(f+'.tmp',JSON.stringify(data,null,2),{mode:0o600});fs.renameSync(f+'.tmp',f);}
(async()=>{
 let browser;
 try{
  const job=await db.websiteGenerationJob.findFirst({where:{requestId}});
  if(!job?.checkpoints?.generated||!job.checkpoints.corrected)throw Error('Saved candidates unavailable.');
  const business=await db.business.findFirst({where:{id:job.input.businessId,ownerId:job.ownerId}});
  if(!business)throw Error('Owned business unavailable.');
  const rows=await db.product.findMany({where:{businessId:business.id},select:{id:true,name:true,data:true}});
  const products=rows.filter(r=>!['hidden','archived'].includes(String(r.data?.status||'')))
   .map(r=>({id:r.id,name:r.name,...r.data}));
  const catalog=business.settings?.businessCatalog||business.settings?.catalog||{};
  browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  const manifest=[];
  for(const [phase,model] of [['initial',job.checkpoints.generated],['proposed',job.checkpoints.corrected]]){
   const views=[...model.pages.map(p=>({id:p.id,slug:p.slug})),...products.map(p=>({id:'product:'+p.id,productId:p.id}))];
   for(const view of views)for(const device of ['desktop','mobile']){
    const file=phase+'-'+view.id.replace(/[^a-zA-Z0-9_-]/g,'_')+'-'+device+'.png';
    const context=await browser.newContext({viewport:device==='desktop'?{width:1280,height:800}:{width:390,height:844},serviceWorkers:'block'});
    try{
     await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4782'?r.continue():r.abort());
     await context.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data},{model,products,catalog,slug:view.slug,productId:view.productId,device});
     const page=await context.newPage();
     await page.goto('http://127.0.0.1:4782/visual-render.html',{waitUntil:'networkidle',timeout:30000});
     await page.locator(view.productId?'.product-page':'.cyb-site').waitFor({timeout:15000});
     const checks=await page.evaluate(async()=>{
      const images=[...document.images];await Promise.all(images.map(async i=>{i.loading='eager';try{await i.decode();}catch{}}));
      return {title:document.title,h1:[...document.querySelectorAll('h1')].map(x=>x.textContent.trim()),
       brokenImages:images.filter(i=>!i.naturalWidth).length,overflow:document.documentElement.scrollWidth>innerWidth+1,
       description:document.querySelector('meta[name="description"]')?.content||null};
     });
     await page.screenshot({path:path.join(out,file),fullPage:true,timeout:30000});
     manifest.push({phase,view:view.id,device,file,checks});
     save('manifest.json',{source:'saved checkpoints; no fresh AI',reviewed:false,entries:manifest});
    }finally{await context.close();}
   }
  }
  console.log('Saved',manifest.length,'checkpoint screenshots to',out);
 }finally{await browser?.close();await db.$disconnect();}
})().catch(e=>{console.error('Evidence capture stopped:',e.message);process.exitCode=1;});
