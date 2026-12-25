// Read-only contrast inspection of the twelve inconclusive synthetic QA views.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('@playwright/test'),{AxeBuilder}=require('@axe-core/playwright');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {prepareVisualAssets}=require('../../backend/dist/visual-private-assets');
const {applyWebsiteVisualReview}=require('../../backend/dist/website-visual-review');
const {scopeNamedCatalogSections,ensurePageFooters,repairCollectionHeroActions}=require('../../backend/dist/flexible-website-generator');
const {compareVisualCandidates}=require('../../backend/dist/visual-correction-pipeline');
const u=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||u.hostname!=='127.0.0.1'||u.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const root=path.resolve('.local-qa/live-provider/final-20261224-g'),out=path.join(root,process.argv.includes('--after')?'v1-contrast-after':'v1-contrast-verified');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2),{mode:0o600});
fs.mkdirSync(out,{recursive:true,mode:0o700});
// Compare rendered glyph pixels with the same pixels after suppressing text.
// Anti-aliased edge pixels are excluded. This is a conservative local aid for
// visual inspection, not a substitute for a human WCAG assessment.
async function measure(page,original,background,info){
 return page.evaluate(async([a,b,info])=>{
  const decode=async data=>{const im=new Image();im.src='data:image/png;base64,'+data;await im.decode();
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');
   ctx.drawImage(im,0,0);return ctx.getImageData(0,0,c.width,c.height).data;};
  const x=await decode(a),y=await decode(b);if(x.length!==y.length)return {error:'Different dimensions'};
  const lum=(r,g,b)=>{const f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};return .2126*f(r)+.7152*f(g)+.0722*f(b);};
  const pairs=[];let max=0;
  for(let i=0;i<x.length;i+=4){const d=Math.max(...[0,1,2].map(k=>Math.abs(x[i+k]-y[i+k])));if(d>max)max=d;if(d>12)pairs.push([i,d]);}
  const rgb=info.color.match(/[\d.]+/g)?.map(Number)||[];
  const ratios=pairs.filter(([,d])=>d>=Math.max(20,max*.85)).map(([i])=>{
   const nominal=[0,1,2].map(k=>rgb[k]*info.opacity+y[i+k]*(1-info.opacity));
   const p=lum(...nominal),q=lum(y[i],y[i+1],y[i+2]);return (Math.max(p,q)+.05)/(Math.min(p,q)+.05);
  }).sort((a,b)=>a-b);
  return {glyphPixels:ratios.length,minimum:ratios[0]??null,p05:ratios[Math.floor(ratios.length*.05)]??null};
 },[original.toString('base64'),background.toString('base64'),info]);
}
(async()=>{const db=new PrismaClient(),browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});const results=[],layout=[],views=[];
 try{for(const industry of ['fashion','jewelry']){
  const dir=path.join(root,industry),state=read(path.join(dir,'state.json')),job=await db.websiteGenerationJob.findFirst({where:{requestId:state.requestId}}),
   business=await db.business.findUnique({where:{slug:state.slug}});
  if(!state.complete||job?.status!=='completed'||business?.settings?.syntheticQA!==true||job.ownerId!==business.ownerId)throw Error('Owned synthetic job required.');
  const products=(await db.product.findMany({where:{businessId:business.id}})).filter(p=>!['hidden','archived'].includes(p.data?.status)).map(p=>({...p.data,id:p.id,name:p.name}));
  const cp=job.checkpoints;
  const winner=process.argv.includes('--after')&&cp['candidate-v1']?.model&&cp.reassessed&&
   compareVisualCandidates(cp['candidate-v0'].model,cp['candidate-v1'].model,cp['candidate-v0'].assessment,cp.reassessed).accepted;
  const model=process.argv.includes('--after')?structuredClone(winner?cp['candidate-v1'].model:cp['candidate-v0'].model):
   applyWebsiteVisualReview(cp['candidate-v0'].model,cp['candidate-v0'].assessment.corrections,products.map(p=>p.id)).model;
  if(industry==='jewelry')scopeNamedCatalogSections(model,products.map(p=>({category:p.category,details:p.productDetails})));
  if(process.argv.includes('--after')){repairCollectionHeroActions(model);ensurePageFooters(model);}
  const store=path.join(root,'media-store'),manifest=read(path.join(store,'manifest.json'));
  const visual=await prepareVisualAssets({model,products,catalog:business.settings.businessCatalog||{}},async id=>{
   const asset=await db.mediaAsset.findFirst({where:{id,ownerId:business.ownerId,status:'READY'}});
   if(!asset||manifest[asset.objectKey]?.file!==id)throw Error('Owned fixture required.');
   const bytes=fs.readFileSync(path.join(store,id));if(crypto.createHash('sha256').update(bytes).digest('base64')!==asset.checksum)throw Error('Checksum mismatch.');
   return 'data:'+asset.contentType+';base64,'+bytes.toString('base64');
  });
  const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});
  try{
   await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4789'?r.continue():r.abort());
   await context.addInitScript(data=>{const q=new URLSearchParams(location.search);window.__CYB_VISUAL_INPUT__={...data,slug:q.get('slug'),device:q.get('device')};},visual);
   const page=await context.newPage(),audit=read(path.join(dir,industry==='jewelry'?'catalog-scope-replay':'correction-audit-local','accessibility.json'));
   for(const item of audit.filter(x=>x.audit.incomplete.includes('color-contrast')&&
    (!process.argv.includes('--focus')||(x.width===390&&['page-9','page-11'].includes(x.id))))){
    const target=model.pages.find(p=>p.id===item.id);if(!target)throw Error('Page unavailable.');
    await page.setViewportSize({width:item.width,height:900});
    await page.goto('http://127.0.0.1:4789/visual-render.html?'+new URLSearchParams({slug:target.slug||'',device:item.width===390?'mobile':'desktop'}));
    await page.locator('.cyb-site').waitFor();await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(async i=>{i.loading='eager';try{await i.decode();}catch{}}));});
    const axe=await new AxeBuilder({page}).withRules(['color-contrast']).analyze(),nodes=axe.incomplete.flatMap(v=>v.nodes);
    if(process.argv.includes('--after')){
     views.push({industry,pageId:item.id,width:item.width,incomplete:nodes.length,
      violations:axe.violations.flatMap(v=>v.nodes).length});save(path.join(out,'views.json'),views);
     // Recheck the three formerly failing prices even when axe now passes them.
     if(item.width===390&&((industry==='fashion'&&['page-9','page-11'].includes(item.id))||
       (industry==='jewelry'&&item.id==='page-9'))){
      const price=page.locator('.cyb-product strong').first();
      if(await price.count())nodes.push({target:['.cyb-product strong'],html:await price.evaluate(el=>el.outerHTML)});
     }
    }
    if(item.width===390&&['page-9','page-11'].includes(item.id))
     await page.screenshot({path:path.join(out,industry+'-'+item.id+'-full.png'),fullPage:true,animations:'disabled'});
    if(process.argv.includes('--after')){
     const bounds=await page.evaluate(()=>[...document.querySelectorAll('.cyb-type-product')].map(section=>{
      const box=section.getBoundingClientRect(),product=section.querySelector('.cyb-product')?.getBoundingClientRect();
      return product?{contained:product.top>=box.top-1&&product.bottom<=box.bottom+1,
       sectionHeight:box.height,productHeight:product.height}:null;
     }).filter(Boolean));
     layout.push({industry,pageId:item.id,width:item.width,bounds});save(path.join(out,'layout.json'),layout);
    }
    for(const [index,node] of nodes.entries()){
     const matches=page.locator(node.target.join(' '));
     let loc=matches.first();
     if(await matches.count()>1){
      const index=await matches.evaluateAll((els,html)=>els.findIndex(el=>el.outerHTML.startsWith(html.replace(/>.*$/s,'>'))),node.html);
      if(index<0)throw Error('Ambiguous contrast target.');loc=matches.nth(index);
     }
     await loc.scrollIntoViewIfNeeded();
     const info=await loc.evaluate(el=>{const s=getComputedStyle(el);let opacity=1;for(let p=el;p;p=p.parentElement)opacity*=Number(getComputedStyle(p).opacity);
      const ancestors=[];for(let p=el;p&&ancestors.length<8;p=p.parentElement){const c=getComputedStyle(p),r=p.getBoundingClientRect();
       ancestors.push({className:p.className,background:c.backgroundColor,color:c.color,height:r.height,top:r.top+scrollY,
        position:c.position,overflow:c.overflow});}
      return {text:el.textContent.trim().slice(0,100),color:s.color,opacity,fontSize:s.fontSize,fontWeight:s.fontWeight,ancestors};});
     const name=[industry,item.id,item.width,index].join('-');
     const original=await loc.screenshot({animations:'disabled'});
     const previous=await loc.getAttribute('style');
     await loc.evaluate(el=>{el.style.setProperty('-webkit-text-fill-color','transparent','important');el.style.setProperty('text-shadow','none','important');});
     const background=await loc.screenshot({animations:'disabled'});
     await loc.evaluate((el,style)=>style===null?el.removeAttribute('style'):el.setAttribute('style',style),previous);
     fs.writeFileSync(path.join(out,name+'.png'),original,{mode:0o600});
     const metrics=await measure(page,original,background,info),size=parseFloat(info.fontSize),bold=Number(info.fontWeight)>=700;
     const threshold=size>=24||(size>=18.66&&bold)?3:4.5;
     results.push({industry,pageId:item.id,width:item.width,target:node.target,...info,...metrics,threshold,
      status:metrics.minimum!=null&&metrics.minimum>=threshold?'sample-pass':'needs-review',image:name+'.png'});
     save(path.join(out,'results.json'),results);
    }
   }
  }finally{await context.close();}
 }}finally{await browser.close();await db.$disconnect();}
 console.log('Contrast nodes checked:',results.length,'views:',new Set(results.map(r=>[r.industry,r.pageId,r.width].join(':'))).size);
})().catch(e=>{console.error(e.message);process.exitCode=1;});
