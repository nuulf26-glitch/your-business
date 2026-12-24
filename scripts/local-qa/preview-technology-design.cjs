// Offline design evidence. No provider requests or saved website changes.
const fs=require('node:fs'),path=require('node:path');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')
 throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {buildAiWebsite}=require('../../backend/dist/ai-website-builder');
const {chromium}=require('@playwright/test');
const {AxeBuilder}=require('@axe-core/playwright');
const db=new PrismaClient(),out=path.resolve('.local-qa/technology-design-review');
fs.mkdirSync(out,{recursive:true,mode:0o700});
const plan={industry:'technology',features:{},palette:{primaryColor:'#3b487d',backgroundColor:'#f2f3fa',
 textColor:'#222638',headingFont:'Arial',bodyFont:'Arial'},
 design:{composition:'product',heroVariant:'split',sectionVariant:'columns',density:'compact',artDirection:'illustration'},
 pages:{home:{heading:'Coordinate review across operations teams',intro:'Explore how requests move from intake to review.',
  blocks:['offering','about','contact'],previews:{about:{heading:'The workspace',intro:'See how the workspace supports handoffs.'},
  offering:{heading:'Workflow tools',intro:'Review the available task and handoff tools.'},
  contact:{heading:'Discuss your workflow',intro:'Send your questions about the workspace.'}}},
 about:{heading:'About the workspace',intro:'A shared workspace for reviewing operations requests.'},
 offering:{heading:'Workflow tools',intro:'Explore the steps in a request review.',highlights:[
  {name:'Request intake',description:'Collect the details needed for a review.'},
  {name:'Review handoff',description:'Pass the request to the next reviewer.'}]},
 contact:{heading:'Discuss your workflow',intro:'Send your questions about the workspace.'}},
 journey:{heading:'How requests move',intro:'Follow a request through its review stages.',steps:[
  {name:'Submit a request',description:'Add the details for the reviewer.'},
  {name:'Review the request',description:'Check the information and record the decision.'}]},
 extraPages:[{title:'Use cases',heading:'Operations use cases',intro:'Explore request review and team handoffs.',
  sections:[{heading:'Review a new request',intro:'Check the submitted details before making a decision.'},
   {heading:'Hand off a reviewed request',intro:'Pass the reviewed request to the next team.'}]}]};
function rgb(s){const a=s.match(/[\d.]+/g);return a?a.slice(0,3).map(Number):null;}
function luminance(c){return c.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
 .reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);}
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  const job=await db.websiteGenerationJob.findFirst({where:{requestId:'42bce653-3776-43b9-bcea-b7d05fc5dd65'}});
  if(!job?.checkpoints?.generated)throw Error('Saved checkpoint missing.');
  const synthetic=buildAiWebsite(plan,'Synthetic Operations Workspace','Workflow software for operations teams').model;
  const views=[['saved',job.checkpoints.generated,''],['synthetic',synthetic,''],
   ['synthetic-use-cases',synthetic,'use-cases'],['synthetic-journey',synthetic,'how-it-works']];
  const results=[];
  for(const [name,model,slug] of views)for(const width of [1280,390]){
   const context=await browser.newContext({viewport:{width,height:width===1280?800:844},serviceWorkers:'block'});
   try{
    await context.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4782'?r.continue():r.abort());
    await context.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data;},{model,products:[],catalog:{},slug,
     device:width<500?'mobile':'desktop'});
    const page=await context.newPage();
    await page.goto('http://127.0.0.1:4782/visual-render.html',{waitUntil:'networkidle'});
    await page.locator('.cyb-site').waitFor();
    const result=await page.evaluate(async()=>{
     await Promise.all([...document.images].map(async i=>{i.loading='eager';try{await i.decode();}catch{}}));
     const heading=document.querySelector('.cyb-hero h1'),section=document.querySelector('.cyb-type-hero');
     return {heading:heading?.textContent,foreground:heading&&getComputedStyle(heading).color,
      heroBackground:section&&getComputedStyle(section).backgroundColor,
      siteBackground:getComputedStyle(document.querySelector('.cyb-site')).backgroundColor,
      brokenImages:[...document.images].filter(i=>!i.naturalWidth).length,
      overflow:document.documentElement.scrollWidth>innerWidth};
    });
    if(result.foreground&&result.heroBackground){
     const fg=rgb(result.foreground),bg=rgb(result.heroBackground);
     if(fg&&bg&&result.heroBackground!=='rgba(0, 0, 0, 0)'){
      const a=luminance(fg),b=luminance(bg);result.heroContrast=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
     }
    }
    const axe=await new AxeBuilder({page}).include('.cyb-site').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    result.accessibility={passes:axe.passes.length,violations:axe.violations.map(v=>({
     id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}))};
    const file=name+'-'+width+'.png';await page.screenshot({path:path.join(out,file),fullPage:true});
    results.push({file,...result});
    fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({source:'saved checkpoint and synthetic offline plan',results},null,2),{mode:0o600});
   }finally{await context.close();}
  }
  console.log('Offline screenshots:',results.length,'desktop hero contrast:',results[0].heroContrast);
 }finally{await browser.close();await db.$disconnect();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
