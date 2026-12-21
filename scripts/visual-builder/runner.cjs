const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('@playwright/test');
const AxeBuilder=require('@axe-core/playwright').default;
const {createServer}=require('vite');
const {openLedger,estimateReservation,reserve,record}=require('./budget.cjs');
const {IMAGE_MODEL,imageMiddleware,generateHero}=require('./images.cjs');
const {stagingBridge}=require('./staging-bridge.cjs');
const {runFlexibleWebsiteExperiment}=require('../../backend/dist/flexible-website-generator');
const {flexibleMockProvider}=require('../../backend/dist/flexible-staging');
const {applyAiWebsiteOperations}=require('../../backend/dist/ai-website');
const {validateWebsite}=require('../../backend/dist/website-policy');
const {selectEditorialImage}=require('../../backend/dist/builder-editorial');
const {reviewGeneratedWebsite}=require('../../backend/dist/builder-quality');

const strong='gpt-5.4-2026-03-05', mini='gpt-5.4-mini-2026-03-17';
const root=path.resolve('artifacts/visual-builder');
const briefs=[
 {id:'jewelry',name:'Atelier Vela',industry:'jewelry',language:'en',
  brief:'An independent contemporary jewelry atelier focused on sculptural silver earrings. Present material and form studies and invite commission inquiries. Restrained, gallery-like identity. No prices, claims or testimonials.'},
 {id:'fashion',name:'Mendline',industry:'fashion',language:'en',
  brief:'An editorial clothing repair atelier specializing in sleeve and closure alterations. Explain the assessment and repair conversation. Use a tactile, modern fashion editorial approach. No invented credentials or prices.'},
 {id:'restaurant',name:'فناء الصباح',industry:'restaurant',language:'ar',
  brief:'مقهى يقدم وجبات فطور نباتية متغيرة. صمم موقعاً عربياً يشرح تجربة الزيارة والاستفسار عن القائمة. استخدم هوية دافئة وتخطيطاً مناسباً للقراءة من اليمين إلى اليسار. لا تخترع أطباقاً أو أسعاراً أو ساعات عمل.'},
 {id:'technology',name:'Access Signal',industry:'technology',language:'en',
  brief:'A SaaS accessibility reporting workspace for product teams. Explain how a team requests, reviews and shares reports. Use a clear contemporary technical identity. Avoid compliance guarantees, invented metrics and testimonials.'}
];
// Synthetic corrections exercise the editing path without a provider call.
const mockHeadlines={jewelry:'Silver forms and commissions',fashion:'Clothing repair and alterations',
 restaurant:'فطور نباتي في فناء الصباح',technology:'Accessibility reporting workspace'};
const editRequests={jewelry:'Revise the homepage introduction to invite a commission inquiry.',
 fashion:'Revise the homepage introduction to invite a conversation about sleeve and closure alterations.',
 restaurant:'عدّل مقدمة الصفحة الرئيسية لتدعو الزائر للاستفسار عن قائمة الفطور النباتي.',
 technology:'Revise the homepage introduction to explain the request, review and sharing workflow.'};
const mockIntroductions={jewelry:'Explore silver forms and get in touch to discuss a commission.',
 fashion:'Discuss sleeve and closure alterations with the atelier.',
 restaurant:'استفسر عن قائمة الفطور النباتي المتغيرة قبل زيارتك.',
 technology:'Request a report, review the findings and share them with your team.'};
const object=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const nullable={type:['string','null']};
const reviewSchema=object({
 findings:{type:'array',items:{type:'string'},maxItems:8},
 changes:{type:'array',maxItems:6,items:object({
  pageId:{type:'string'},sectionId:{type:'string'},title:nullable,body:nullable,
  heroLayout:{type:['string','null'],enum:['split','masthead','image-first','overlay',null]},
  style:{type:['object','null'],properties:{
   fontFamily:{type:['string','null'],enum:['Georgia','Arial','Verdana','Trebuchet MS',null]},
   fontSize:{type:['number','null']},paddingY:{type:['number','null']},
   color:nullable,backgroundColor:nullable
  },required:['fontFamily','fontSize','paddingY','color','backgroundColor'],additionalProperties:false}
 })},
 verdict:{type:'string',enum:['needs-work','reviewable']}
});
function changesToOperations(result,model) {
 if(!Array.isArray(result.changes)||result.changes.length>6)throw Error('Invalid review changes.');
 const operations=[];
 for(const change of result.changes) {
  const page=model.pages.find(p=>p.id===change.pageId);
  const find=sections=>{for(const s of sections){if(s.id===change.sectionId)return s;const child=Array.isArray(s.children)&&find(s.children);if(child)return child;}return null;};
  const section=page&&find(page.sections);
  if(!section||section.locked||section.type==='group')throw Error('Review targeted an unavailable section.');
  const fields={};
  for(const field of ['title','body','heroLayout'])if(change[field]!=null)fields[field]=change[field];
  if(fields.heroLayout&&!['split','masthead','image-first','overlay'].includes(fields.heroLayout))throw Error('Invalid hero layout.');
  if(fields.heroLayout&&section.type!=='hero')throw Error('Invalid hero target.');
  if(change.style) {
   const style=Object.fromEntries(Object.entries(change.style).filter(([,v])=>v!==null));
   if(Object.keys(style).length)fields.style=style;
  }
  if(Object.keys(fields).length)operations.push({type:'update_section',pageId:page.id,sectionId:section.id,fields});
 }
 return operations;
}
const outputText=data=>data.output_text||data.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('');
const readJson=async file=>{try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
const writeJson=async(file,value)=>{await fs.writeFile(file+'.tmp',JSON.stringify(value,null,2));await fs.rename(file+'.tmp',file);};
async function main(){
 const live=process.argv.includes('--live');
 const resume=process.argv.includes('--resume');
 if(resume&&!live)throw Error('Resume requires live mode.');
 const imagesEnabled=process.argv.includes('--images');
 if(imagesEnabled&&!live)throw Error('Image generation requires explicit live mode.');
 if(live){
  try{await fs.access('.env.visual-builder.local');process.loadEnvFile('.env.visual-builder.local');}
  catch{/* The credential may be supplied by the secure process environment instead. */}
 }
 const useBridge=live&&process.env.CYB_VISUAL_PROVIDER==='render-staging';
 if(live&&!useBridge&&!process.env.OPENAI_API_KEY?.trim())throw Error('A secure API credential or staging bridge is required. No paid calls made.');
 await fs.mkdir(root,{recursive:true});
 if(live&&!resume&&(await fs.readdir(root)).some(name=>name.startsWith('live-')))
  throw Error('A live run already has evidence. Reconcile the ledger and preserve its outputs before resuming.');
 const ledger=openLedger(path.join(root,'budget.sqlite'));
 const bridge=useBridge?stagingBridge():null,providerFetch=bridge?.fetch||fetch;
 const report=resume?(await readJson(path.join(root,'live-report.json'))||[]):[];
 const usage=resume?(await readJson(path.join(root,'live-usage.json'))||[]):[];
 const request=async(model,stage,body,images=[])=>{
  if(!live)throw Error('Live provider disabled.');
  const cache=path.join(root,'live-cache-'+stage+'.json');
  if(resume){const saved=await readJson(cache);if(saved)return saved;}
  if(ledger.prepare('SELECT id FROM reservations WHERE stage=?').get(stage))
   throw Error('A prior '+stage+' reservation needs reconciliation. No repeat call was made.');
  const payload={model,reasoning:{effort:'none'},...body};
  const amount=estimateReservation(model,payload,images.length);
  const id=reserve(ledger,model,stage,amount),started=Date.now();
  if(images.length)payload.input=[{role:'user',content:[
   {type:'input_text',text:String(body.input)},...images.map(url=>({type:'input_image',image_url:url,detail:'high'}))
  ]}];
  let response,data;
  try {
   response=await providerFetch('https://api.openai.com/v1/responses',{method:'POST',
    headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify(payload),signal:AbortSignal.timeout(90000)});
   data=await response.json();
  }catch(e){record(ledger,id,model,null,'network-failure');throw Error('Provider request failed; reservation retained.');}
  record(ledger,id,model,data.usage,response.ok?'completed':'provider-error');
  usage.push({stage,model,reservedMicroUsd:amount,elapsedMs:Date.now()-started,
   inputTokens:data.usage?.input_tokens,outputTokens:data.usage?.output_tokens});
  if(!response.ok||data.status!=='completed'||data.model!==model||
    !Number.isSafeInteger(data.usage?.input_tokens)||!Number.isSafeInteger(data.usage?.output_tokens)||
    data.usage.input_tokens<0||data.usage.output_tokens<0)
   throw Error('Provider returned an unsuccessful or unexpected response; reservation retained.');
  const result=JSON.parse(outputText(data));
  await writeJson(cache,result);
  return result;
 };
 let server,browser;
 try {
  if(live)for(const model of [strong,mini,...(imagesEnabled?[IMAGE_MODEL]:[])]){
   const r=await providerFetch('https://api.openai.com/v1/models/'+model,{headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY},signal:AbortSignal.timeout(20000)});
   if(!r.ok||(await r.json()).id!==model)throw Error('Required API model is unavailable. No generation started.');
  }
  server=await createServer({configFile:'vite.config.js',plugins:[{name:'isolated-review-images',configureServer(s){
   s.middlewares.use(imageMiddleware(path.join(root,'assets')));
  }}],server:{host:'127.0.0.1',port:4193,strictPort:true},logLevel:'error'});
  await server.listen();
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  for(const brief of briefs) {
   const site=(live?'live-':'mock-')+brief.id;
   if(resume&&report.some(r=>r.site===site))continue;
   const assets=[false,true].map((alt,i)=>{
    const image=selectEditorialImage(brief.industry,brief.brief,alt,brief.language==='ar');
    return image?{id:'editorial-'+i,url:image.image,alt:image.alt||''}:null;
   }).filter(Boolean).filter((a,i,all)=>all.findIndex(b=>b.url===a.url)===i);
   const beforeFile=path.join(root,site+'-before.json');
   const savedModel=resume?await readJson(beforeFile):null;
   if(imagesEnabled&&!savedModel){
    const assetFile=path.join(root,site+'-assets.json');
    let image=resume?await readJson(assetFile):null;
    if(!image){image=await generateHero({brief:brief.brief,ledger,root:path.join(root,'assets'),
     apiKey:process.env.OPENAI_API_KEY,fetcher:providerFetch,stage:'hero-image:'+site});
     await writeJson(assetFile,image);}
    assets.unshift(image);
   }
   const merchant={...brief,assets,capabilities:{}};
   const model=savedModel|| (await runFlexibleWebsiteExperiment(merchant,async(stage,input)=>{
    if(!live)return flexibleMockProvider(stage,input);
    return request(strong,site+'-'+stage,{max_output_tokens:7000,instructions:String(input.instructions),
     input:JSON.stringify({...input,instructions:undefined,schema:undefined}),
     text:{format:{type:'json_schema',name:'cyb_'+stage,strict:true,schema:input.schema}}});
   })).model;
   if(imagesEnabled&&!savedModel){
    const hero=model.pages[0].sections[0];
    hero.image=assets[0].url;hero.alt='AI-generated editorial concept for '+brief.name;
    delete hero.media;delete hero.images;model.sections=model.pages[0].sections;
    validateWebsite(model,true);
   }
   const save=async(version,m)=>writeJson(path.join(root,site+'-'+version+'.json'),m);
   await save('before',model);
   const checks=[];
   const shots=async(version,m,devices)=>{
    const images=[];
    for(const [device,width,height] of devices){
     const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
     try{
      const page=await context.newPage();
      for(const [i,p] of m.pages.entries()){
       const url=new URL('http://127.0.0.1:4193/scripts/visual-builder/preview.html');
       url.search=new URLSearchParams({site,version,slug:p.slug}).toString();
       await page.goto(url.href,{waitUntil:'networkidle'});
       await page.locator('.cyb-site').waitFor();
       await page.locator('.cyb-site img').evaluateAll(xs=>Promise.race([
        Promise.all(xs.map(x=>{x.loading='eager';return x.decode();})),
        new Promise((_,reject)=>setTimeout(()=>reject(Error('Image decoding timed out.')),20000))]));
       await page.evaluate(()=>document.fonts.ready);
       const file=path.join(root,site+'-'+version+'-'+device+'-page'+i+'.png');
       const image=await page.screenshot({path:file});
       if(device==='desktop'&&i<2)images.push('data:image/png;base64,'+image.toString('base64'));
       if(version==='after'&&i===0){
        const state=await page.locator('.cyb-site').evaluate(el=>({
         overflow:el.scrollWidth>el.clientWidth+2,brokenImages:[...el.querySelectorAll('img')].filter(i=>!i.naturalWidth).length,
         headings:el.querySelectorAll('main h1').length}));
        const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
        checks.push({device,...state,axe:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))});
       }
      }
     }finally{await context.close();}
    }
    return images;
   };
   const desktop=[['desktop',1440,900]], mobile=[['tablet',820,1180],['mobile',390,844]];
   const before=await shots('before',model,desktop);
   await shots('before',model,mobile);
   const inventory=JSON.stringify(model);
   const reviewInstructions='Review the rendered screenshots against the brief and editable website JSON. Identify specific visible design, typography, image relevance, hierarchy or content weaknesses. Propose only targeted edits to existing sections using exact IDs. Preserve facts, language, links, assets and unrelated content. No invented claims. Return no changes if evidence does not justify them. This review cannot certify functionality or a 9.5 score.';
   const reviewInput=brief.brief+'\nEditable website: '+inventory;
   const review=live?await request(strong,site+'-visual-review',{max_output_tokens:2500,
    instructions:reviewInstructions,input:reviewInput,text:{format:{type:'json_schema',name:'cyb_review',strict:true,schema:reviewSchema}}},before):
    {findings:['Mock review exercises a targeted hero edit; no visual judgment was made.'],verdict:'needs-work',
     changes:[{pageId:model.pages[0].id,sectionId:model.pages[0].sections[0].id,
       title:mockHeadlines[brief.id],body:null,heroLayout:null,style:null}]};
   const ops=changesToOperations(review,model);
   const revised=ops.length?applyAiWebsiteOperations(model,{operations:ops},'Adjust the specified sections.').model:model;
   validateWebsite(revised,true);
   const deterministicReview=reviewGeneratedWebsite(revised,{brief:brief.brief,industry:brief.industry,preserveAssets:true});
   await save('after',revised);
   const after=await shots('after',revised,desktop);
   await shots('after',revised,mobile);
   const verification=live?await request(strong,site+'-visual-verification',{max_output_tokens:2000,
    instructions:'Compare the first screenshot (before) with the second (after) for the home page. Report remaining visible weaknesses and any regressions against the brief. Do not claim independently verified quality or propose changes.',
    input:brief.brief,text:{format:{type:'json_schema',name:'cyb_verify',strict:true,schema:reviewSchema}}},[before[0],after[0]]):
    {findings:['Mock verification only.'],changes:[],verdict:'needs-work'};
   const hero=revised.pages[0].sections[0];
   const edit=live?await request(mini,site+'-conversation-edit',{max_output_tokens:800,
    instructions:'Edit only the supplied homepage hero body in the website language. Preserve facts. Return the revised body only in JSON.',
    input:JSON.stringify({request:editRequests[brief.id],body:hero.body}),
    text:{format:{type:'json_schema',name:'cyb_hero_edit',strict:true,schema:object({body:{type:'string'}})}}}):
    {body:mockIntroductions[brief.id]};
   const applied=typeof edit.body==='string'&&edit.body.trim()!==String(hero.body||'').trim();
   const edited=applied?applyAiWebsiteOperations(revised,{operations:[{type:'update_section',pageId:revised.pages[0].id,
    sectionId:hero.id,fields:{body:edit.body}}]},editRequests[brief.id]).model:revised;
   validateWebsite(edited,true);
   reviewGeneratedWebsite(edited,{brief:brief.brief,industry:brief.industry,preserveAssets:true});
   await save('edited',edited);
   await shots('edited',edited,desktop);
   report.push({site,mode:live?'live':'mock',review,verification,deterministicReview,checks,
    conversation:{request:editRequests[brief.id],applied,...(!applied?{reason:'Provider returned unchanged text.'}:{})},
    ...(resume&&brief.id==='jewelry'?{reviewLimitation:'Initial visual review preceded the overlay width fix. Original screenshots are preserved.'}:{}),
    changed:ops.length>0});
   await writeJson(path.join(root,live?'live-report.json':'mock-report.json'),report);
   if(live)await writeJson(path.join(root,'live-usage.json'),usage);
   console.log('Rendered',site,'changed:',ops.length>0);
  }
 }finally{if(browser)await browser.close();if(server)await server.close();if(bridge)bridge.close();ledger.close();}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={changesToOperations,reviewSchema};
