const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('@playwright/test');
const {createServer}=require('vite');
const AxeBuilder=require('@axe-core/playwright').default;
const {openLedger,estimateReservation,reserve,record}=require('./budget.cjs');
const {generateHero,imageMiddleware,IMAGE_MODEL}=require('./images.cjs');
const {stagingBridge}=require('./staging-bridge.cjs');
const {changesToOperations,reviewSchema}=require('./runner.cjs');
const {runFlexibleWebsiteExperiment,refineGeneratedTypography,completeInquiryRoutes}=require('../../backend/dist/flexible-website-generator');
const {applyAiWebsiteOperations}=require('../../backend/dist/ai-website');
const {validateWebsite}=require('../../backend/dist/website-policy');
const root=path.resolve('artifacts/visual-builder');
const strong='gpt-5.4-2026-03-05';
const cases=[
 {id:'jewelry',name:'Atelier Vela',industry:'jewelry',language:'en',
 brief:'An independent contemporary jewelry atelier focused on sculptural silver earrings. Present material and form studies and invite commission inquiries. Restrained, gallery-like identity. No prices, claims or testimonials.',
 art:'Museum catalogue macro photograph of a pair of sculptural silver earrings alone on warm off-white archival paper. Dramatic soft raking daylight reveals brushed metal, delicate shadows and subtle surface detail. Tight elegant composition, no props, no lettering.',
 direction:'Use a quiet museum catalogue composition, understated typography, generous but controlled negative space. Make studies a material and form narrative and give commission inquiries a prominent route. Avoid lifestyle props.'},
 {id:'fashion',name:'Mendline',industry:'fashion',language:'en',
 brief:'An editorial clothing repair atelier specializing in sleeve and closure alterations. Explain the assessment and repair conversation. Use a tactile, modern fashion editorial approach. No invented credentials or prices.',
 art:'Close editorial fashion photograph of hands carefully assessing the cuff and closure of a tailored garment on an atelier table, tactile fabric, soft directional daylight, neutral muted palette, sophisticated cropped composition, no machinery as the main subject, no text.',
 direction:'Build an editorial narrative around inspection, discussion and confirmation. Put the assessment conversation into visible distinct sections on the homepage and process page. Use restrained type and varied text/image composition.'},
 {id:'restaurant',name:'فناء الصباح',industry:'restaurant',language:'ar',
 brief:'مقهى يقدم وجبات فطور نباتية متغيرة. صمم موقعاً عربياً يشرح تجربة الزيارة والاستفسار عن القائمة. استخدم هوية دافئة وتخطيطاً مناسباً للقراءة من اليمين إلى اليسار. لا تخترع أطباقاً أو أسعاراً أو ساعات عمل.',
 art:'Warm editorial overhead photograph of a plausible plant-based breakfast table in a sunlit contemporary courtyard café, fresh plant ingredients, ceramic plates, soft amber morning light and natural linen. No text, no signage. Concept imagery only.',
 direction:'Write natural Arabic visitor-facing copy without describing RTL or the design. Explain visiting and asking about the changing menu without naming dishes or inventing details. Keep headlines concise and body copy comfortable. Compose for RTL reading order.'},
 {id:'technology',name:'Access Signal',industry:'technology',language:'en',
 brief:'A SaaS accessibility reporting workspace for product teams. Explain how a team requests, reviews and shares reports. Use a clear contemporary technical identity. Avoid compliance guarantees, invented metrics and testimonials.',
 art:'Premium abstract product design illustration of a restrained dark-indigo accessibility reporting workspace, crisp layered dashboard panels and simple abstract report rows, subtle cyan accents, precise grid, no legible text, no logos, no people, no laptop or desk photograph. This is a conceptual interface illustration.',
 direction:'Make the product workflow visible on the homepage using separately titled request, review and share sections. Create distinct page compositions and concise technical typography. Use the conceptual interface art once, avoid generic lifestyle imagery and avoid invented product metrics.'}
];
const read=async f=>{try{return JSON.parse(await fs.readFile(path.join(root,f+'.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
const save=async(f,data)=>{const file=path.join(root,f+'.json');await fs.writeFile(file+'.tmp',JSON.stringify(data,null,2));await fs.rename(file+'.tmp',file);};
const obj=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const out=data=>data.output_text||data.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('');
function permittedDraftSchema(schema,capabilities){
 const copy=structuredClone(schema);
 const type=copy.properties.pages.items.properties.sections.items.properties.type;
 type.enum=type.enum.filter(t=>!(t==='collection'&&!capabilities.commerce)&&!(t==='menu'&&!capabilities.menu)&&!(t==='booking'&&!capabilities.booking));
 return copy;
}
async function main(){
 const live=process.argv.includes('--live');
 if(live){try{process.loadEnvFile('.env.visual-builder.local');}catch{}
  if(process.env.CYB_VISUAL_PROVIDER!=='render-staging')throw Error('Authorized staging bridge required.');}
 const db=openLedger(path.join(root,'budget.sqlite'));
 // SSH sessions can expire during browser rendering. Open a fresh authenticated
 // bridge per request, retaining any failed request's reservation.
 const bridge=live?{fetch:async(...args)=>{const connection=stagingBridge();
  try{return await connection.fetch(...args);}finally{connection.close();}},close:()=>{}}:null;
 let server,browser;
 const request=async(stage,body,images=[])=>{
  const cache='cycle2-cache-'+stage,prior=await read(cache);if(prior)return prior;
  if(!live)throw Error('Live provider disabled.');
  let ledgerStage='cycle2-'+stage;
  const previous=db.prepare('SELECT status FROM reservations WHERE stage=?').get(ledgerStage);
  if(previous){
   if(previous.status==='completed'||previous.status==='provider-error')throw Error('Prior reservation needs reconciliation.');
   ledgerStage+='-retry1';
   if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(ledgerStage)){
    ledgerStage=ledgerStage.replace(/-retry1$/,'-retry2');
    if(db.prepare('SELECT id FROM reservations WHERE stage=?').get(ledgerStage))throw Error('Transport retries exhausted.');
   }
  }
  const payload={model:strong,reasoning:{effort:'none'},...body};
  const id=reserve(db,strong,ledgerStage,estimateReservation(strong,payload,images.length));
  if(images.length)payload.input=[{role:'user',content:[{type:'input_text',text:String(body.input)},...images.map(image_url=>({type:'input_image',image_url,detail:'high'}))]}];
  let r,d;
  try{r=await bridge.fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify(payload)});d=await r.json();}
  catch{record(db,id,strong,null,'network-failure');throw Error('Staging provider failed; reservation retained.');}
  record(db,id,strong,d.usage,r.ok&&d.model===strong&&d.status==='completed'?'completed':'provider-error');
  if(!r.ok||d.model!==strong||d.status!=='completed'||!Number.isSafeInteger(d.usage?.input_tokens)||!Number.isSafeInteger(d.usage?.output_tokens))throw Error('Provider response invalid.');
  const result=JSON.parse(out(d));await save(cache,result);return result;
 };
 try{
  if(live)for(const model of [strong,IMAGE_MODEL]){
   const r=await bridge.fetch('https://api.openai.com/v1/models/'+model);
   if(!r.ok||(await r.json()).id!==model)throw Error('Approved model unavailable.');
  }
  server=await createServer({configFile:'vite.config.js',plugins:[{name:'cycle2-images',configureServer(s){s.middlewares.use(imageMiddleware(path.join(root,'assets')));}}],server:{host:'127.0.0.1',port:4193,strictPort:true},logLevel:'error'});
  await server.listen();
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  const render=async(site,version,model,full=false)=>{
   const imgs=[],checks=[];
   for(const [device,width,height] of (full?[['desktop',1440,900],['tablet',820,1180],['mobile',390,844]]:[['desktop',1440,900]])){
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
    const page=await context.newPage();
    try{
     for(const [i,p] of model.pages.entries()){
      if(!full&&i>1)break;
      const url=new URL('http://127.0.0.1:4193/scripts/visual-builder/preview.html');
      url.search=new URLSearchParams({site,version,slug:p.slug}).toString();
      await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:60000});await page.locator('.cyb-site').waitFor({timeout:60000});
      await page.locator('.cyb-site img').evaluateAll(xs=>Promise.race([Promise.all(xs.map(x=>{x.loading='eager';return x.decode();})),new Promise((_,reject)=>setTimeout(()=>reject(Error('Image timeout')),20000))]));
      const shot=await page.screenshot({path:path.join(root,site+'-'+(version==='final'?'cycle2-baseline':version)+'-'+device+'-page'+i+'.png')});
      if(full)await page.screenshot({path:path.join(root,site+'-cycle2-full-'+device+'-page'+i+'.png'),fullPage:true});
      if(device==='desktop'&&i<2){
       // JPEG reduces SSH payload size substantially. Keep PNG evidence on disk.
       const vision=await page.screenshot({type:'jpeg',quality:75,scale:'css'});
       imgs.push('data:image/jpeg;base64,'+vision.toString('base64'));
      }
      if(full){
       const state=await page.locator('.cyb-site').evaluate(el=>({overflow:el.scrollWidth>el.clientWidth+2,brokenImages:[...el.querySelectorAll('img')].filter(x=>!x.naturalWidth).length,rtl:el.dir==='rtl',h1:el.querySelectorAll('main h1').length}));
       const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
       checks.push({device,page:i,...state,axe:axe.violations.map(v=>v.id)});
      }
     }
    }finally{await context.close();}
   }
   return {imgs,checks};
  };
  const report=await read('cycle2-report')||[];
  for(const c of cases){
   const site='live-'+c.id,old=await read(site+'-final');
   if(!old)throw Error('Missing preserved baseline.');
   if(report.some(item=>item.site===site))continue;
   const before=await render(site,'final',old);
   let asset=await read('cycle2-'+c.id+'-asset');
   if(!asset){
    if(!live)throw Error('No cached cycle image. Use --live only with approval.');
    asset=await generateHero({brief:c.brief,artDirection:c.art,ledger:db,root:path.join(root,'assets'),fetcher:bridge.fetch,stage:'hero-image:cycle2-'+c.id});
    asset.alt=c.art;await save('cycle2-'+c.id+'-asset',asset);
   }
   const merchant={...c,assets:[asset],capabilities:{}};
   let model=await read(site+'-iteration');
   if(!model){
    if(!live)throw Error('No cached iteration.');
    const generated=await runFlexibleWebsiteExperiment(merchant,async(stage,input)=>{
     const instructions=String(input.instructions)+'\nArt direction: '+c.direction+'\nUse the supplied image only where it strengthens the page; do not repeat it across pages. The screenshots show the previous design, which must be meaningfully improved.';
     const result=await request(c.id+'-'+stage,{max_output_tokens:7000,instructions,
      input:JSON.stringify({...input,instructions:undefined,schema:undefined}),
      text:{format:{type:'json_schema',name:'cyb_cycle2_'+stage,strict:true,schema:stage==='draft'?permittedDraftSchema(input.schema,merchant.capabilities):input.schema}}},stage==='draft'?before.imgs:[]);
     // A cached draft predating the capability-specific schema used a
     // collection as a page index. Preserve its editorial text without
     // exposing an unavailable commerce integration.
     if(stage==='draft'&&c.id==='jewelry')for(const p of result.pages)for(const s of p.sections){
      if(s.type==='collection'&&s.title==='Current Pages'&&!s.buttonText)s.type='text';
     }
     return result;
    });
    model=generated.model;
    const hero=model.pages[0].sections[0];hero.image=asset.url;hero.alt=asset.alt;delete hero.media;delete hero.images;
    model.sections=model.pages[0].sections;validateWebsite(model,true);
    await save(site+'-iteration',model);
   }
   model=completeInquiryRoutes(refineGeneratedTypography(model),c.brief);validateWebsite(model,true);
   await save(site+'-iteration',model);
   const initial=await render(site,'iteration',model);
   let review=await read('cycle2-'+c.id+'-review');
   if(!review&&db.prepare('SELECT id FROM reservations WHERE stage=?').get('cycle2-'+c.id+'-review'))
    review={findings:['Prior review connection failed; its reservation remains held. Deterministic typography correction applied.'],changes:[],verdict:'needs-work'};
   if(!review){
    if(!live)throw Error('No cached visual review.');
    review=await request(c.id+'-review',{max_output_tokens:2500,
     instructions:'Review the actual rendered screenshots against the brief and editable JSON. Correct specific visible weaknesses in existing sections, preserving facts and IDs. Avoid generic copy, oversized typography and weak hierarchy. Return findings and only justified changes. '+c.direction,
     input:c.brief+'\nWebsite: '+JSON.stringify(model),
     text:{format:{type:'json_schema',name:'cyb_cycle2_review',strict:true,schema:reviewSchema}}},initial.imgs);
    await save('cycle2-'+c.id+'-review',review);
   }
   let corrected=model,correctionError=null;
   try{
    const ops=changesToOperations(review,model);
    if(ops.length)corrected=applyAiWebsiteOperations(model,{operations:ops},'Apply visual review corrections.').model;
    corrected=refineGeneratedTypography(corrected);validateWebsite(corrected,true);
   }catch(e){correctionError='Review changes failed validation; original retained.';}
   await save(site+'-iteration-corrected',corrected);
   const final=await render(site,'iteration-corrected',corrected,true);
   const priorHome=before.imgs[0];
   // The separate evidence scorecard compares both screenshots. Do not
   // repeat a comparison request whose provider outcome is unknown.
   const comparison=await read('cycle2-'+c.id+'-comparison')||
     {findings:['Comparison deferred to the evidence scorecard.'],verdict:'needs-work'};
   report.push({site,review,comparison,correctionError,checks:final.checks});
   await save('cycle2-report',report);console.log('Completed',site);
  }
 }finally{if(browser)await browser.close();if(server)await server.close();if(bridge)bridge.close();db.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
