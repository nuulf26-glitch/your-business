// Read-only replay of isolated synthetic publications. No provider calls.
const fs=require('node:fs'),path=require('node:path');
const dbUrl=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||dbUrl.hostname!=='127.0.0.1'||dbUrl.pathname!=='/cyb_live_qa')
  throw Error('Isolated QA database required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {applyFolioComposition,normalizeCatalogNarrative}=require('../../backend/dist/folio-composition');
const {chromium}=require('@playwright/test');
const {AxeBuilder}=require('@axe-core/playwright');
const root=path.resolve('.local-qa'),out=path.join(root,'folio-comparison');
const replayCompiler=process.argv.includes('--compiler-replay');
const fresh=process.argv.includes('--fresh')||replayCompiler;
const run=fresh?'final-20261224-d':'final-20261224-b';
const selected=process.argv.find(a=>a.startsWith('--industries='))?.slice(13).split(',');
const sectionType=process.argv.find(a=>a.startsWith('--type='))?.slice(7);
const industries=(fresh?['technology','fashion']:['technology','fashion','jewelry','restaurant'])
  .filter(i=>!selected||selected.includes(i));
fs.mkdirSync(out,{recursive:true,mode:0o700});
const manifestFile=path.join(out,'manifest.json');
const manifest=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile)):{entries:[],source:'Saved AI outputs, deterministic composition replay'};
function save(){fs.writeFileSync(manifestFile+'.tmp',JSON.stringify(manifest,null,2),{mode:0o600});fs.renameSync(manifestFile+'.tmp',manifestFile);}
async function loaded(page){
  await page.locator('.cyb-site, .product-page').first().waitFor({timeout:20000});
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode().catch(()=>{});}));
  });
}
(async()=>{
  const db=new PrismaClient(),browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
  try{
    for(const industry of industries){
      const siteRun=industry==='restaurant'?'final-20261224-c':run;
      const dir=path.join(root,'live-provider',siteRun,industry);
      const state=JSON.parse(fs.readFileSync(path.join(dir,'state.json')));
      if(!state.complete||state.slug!==siteRun+'-'+industry)throw Error('Completed synthetic site required.');
      const business=await db.business.findUnique({where:{slug:state.slug}});
      if(business?.settings?.syntheticQA!==true)throw Error('Synthetic site required.');
      const rows=await db.product.findMany({where:{businessId:business.id},select:{id:true,name:true,data:true}});
      const products=rows.filter(r=>!['hidden','archived'].includes(r.data?.status)).map(r=>({...r.data,id:r.id,name:r.name}));
      const catalog=business.settings.businessCatalog||{};
      const replay=path.join(dir,'replay/edited-model.json');
      let before,after;
      if(fresh){
        const job=await db.websiteGenerationJob.findFirst({where:{requestId:state.requestId}});
        if(job?.status!=='completed'||!job.checkpoints?.generated||!job.result?.model?.folioSystem)
          throw Error('Completed fresh folio job required.');
        before=replayCompiler?job.result.model:job.checkpoints.generated;
        after=replayCompiler?normalizeCatalogNarrative(structuredClone(job.result.model),catalog):job.result.model;
      }else{
        before=fs.existsSync(replay)?JSON.parse(fs.readFileSync(replay)):
          JSON.parse(fs.readFileSync(path.join(dir,'edited.json'))).model;
        after=applyFolioComposition(structuredClone(before));
      }
      const label=replayCompiler?'replay-'+industry:fresh?'fresh-'+industry:industry;
      const containsType=s=>s.type===sectionType||(s.children||[]).some(containsType);
      const targets=[...before.pages.filter(p=>!sectionType||p.sections.some(containsType)).map(p=>({key:p.id,slug:p.slug,title:p.title})),
        ...(!sectionType&&products.length?[{key:'product',productId:products[0].id,title:products[0].name}]:[])];
      for(const phase of (process.argv.includes('--after-only')?['after']:['before','after']))for(const target of targets)for(const width of [1440,390]){
        const key=[label,phase,target.key,width].join('-');
        if(manifest.entries.some(e=>e.key===key))continue;
        const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
        try{
          await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4782'?r.continue():r.abort());
          await context.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data;},
            {model:phase==='before'?before:after,products,catalog,slug:target.slug,productId:target.productId,device:width<500?'mobile':'desktop'});
          const page=await context.newPage();
          await page.goto('http://127.0.0.1:4782/visual-render.html',{waitUntil:'networkidle',timeout:30000});
          await loaded(page);
          const checks=await page.evaluate(()=>({
            overflow:document.documentElement.scrollWidth>innerWidth+2,
            brokenImages:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.alt),
            headings:[...document.querySelectorAll('h1')].map(x=>x.textContent),
          }));
          const violations=phase==='after'?(await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations.map(v=>({
            id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))
          })):undefined;
          await page.screenshot({path:path.join(out,key+'.png'),fullPage:true,timeout:30000});
          manifest.entries.push({key,industry:label,phase,page:target.key,title:target.title,width,...checks,violations});
          save();
        }finally{await context.close();}
      }
      console.log(industry,'paired captures complete');
    }
  }finally{await browser.close();await db.$disconnect();}
})().catch(e=>{console.error('Capture stopped:',e.message.slice(0,200));process.exitCode=1;});
