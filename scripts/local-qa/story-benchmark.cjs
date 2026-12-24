// Non-billable compiler and browser evidence. All briefs and records are synthetic.
// No provider client or database connection is used.
const fs=require('node:fs'),path=require('node:path');
const {compileFlexibleDraft,completeCommerceJourneys,completeIndustryJourneys}=require('../../backend/dist/flexible-website-generator');
const {applyFolioComposition}=require('../../backend/dist/folio-composition');
const fixtures=require('../../tests/fixtures/rich-merchant-catalogs.cjs');
const {chromium}=require('@playwright/test');
const {AxeBuilder}=require('@axe-core/playwright');
const cases={
 fashion:{brief:'An editorial womenswear storefront for a contemporary tailoring label. Show collections and let visitors shop.',
  profile:'editorial',layout:'sequence',mobile:'wide',catalog:'selection-mosaic',
  images:['fashion-dress.jpg','fashion-evening.jpg','modest-fashion.jpg','evening-green.jpg']},
 jewelry:{brief:'A small jewelry studio selling sculptural pieces. Present material studies and a commission inquiry.',
  profile:'objects',layout:'diptych',mobile:'inset',catalog:'catalog-index',
  images:['filigree-ring.jpg','ring-detail.jpg','rings.jpg','gold-chain.jpg']},
 restaurant:{brief:'A seasonal restaurant with a menu, kitchen story and table reservations.',
  profile:'scene',layout:'plate',mobile:'wide',catalog:'catalog-grid',
  images:['food-table.jpg','food-plating.jpg','mezze.jpg','bakery-counter.jpg']},
 technology:{brief:'A reporting software workspace with use cases, integrations and pricing plans.',
  profile:'interface',layout:'margin',mobile:'inset',catalog:'catalog-grid',
  images:['analytics-screen.jpg','tech-architecture.jpg','tech-glass.jpg','tech-purple.jpg']}
};
const out=path.resolve('.local-qa/story-comparison-v5');fs.mkdirSync(out,{recursive:true,mode:0o700});
const manifestFile=path.join(out,'manifest.json');
const manifest=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile)):{source:'Synthetic mock compiler outputs, no live AI',entries:[]};
const save=()=>{fs.writeFileSync(manifestFile+'.tmp',JSON.stringify(manifest,null,2),{mode:0o600});fs.renameSync(manifestFile+'.tmp',manifestFile);};
const section=(type,title,extra={})=>({type,title,body:'',eyebrow:'',assetId:'',assetIds:[],caption:'',targetPageSlug:'',buttonText:'',heroLayout:'masthead',storyLayout:'auto',storyMobile:'inset',catalogPresentation:'auto',...extra});
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
 for(const [industry,c] of Object.entries(cases)){
  const rawFixture=fixtures[industry],fixture=Array.isArray(rawFixture)?{products:rawFixture,currency:'USD'}:rawFixture,assets=c.images.map((name,i)=>({id:'asset-'+i,url:'/images/editorial/'+name,alt:industry+' reference image '+(i+1)}));
  const merchant={name:'Sample '+industry,brief:c.brief,industry,language:'en',assets,catalogContext:fixture,
    capabilities:{commerce:!!fixture.products,menu:!!fixture.menu,booking:industry==='restaurant',plans:!!fixture.plans,integrations:!!fixture.integrations,useCases:!!fixture.useCases}};
  const category=industry==='restaurant'?'menu':industry==='technology'?'plans':'collection';
  const raw={artDirection:{audience:'Sample customers',positioning:'Synthetic brand study',motif:'Editorial study',profile:c.profile,imageTreatment:industry==='technology'?'interface':'detail',rhythm:'sequence'},
   palette:{primaryColor:'#35413f',backgroundColor:'#f5f0e7',textColor:'#252523',headingFont:'Georgia',bodyFont:'Arial'},
   pages:[
    {title:'Home',slug:'',description:'Introduction',sections:[
     section('hero','Sample '+industry,{assetId:'asset-0',targetPageSlug:'collection',buttonText:'Explore'}),
     section('gallery','Studio study',{assetIds:['asset-1','asset-2','asset-3'],storyLayout:c.layout,storyMobile:c.mobile}),
     section(category,'Explore the collection',{catalogPresentation:c.catalog}),section('footer','Sample '+industry)]},
    {title:'Collection',slug:'collection',description:'Browse the collection',sections:[
     section(category,'Collection',{catalogPresentation:c.catalog}),
     section('about','Material and setting',{assetId:'asset-2',storyLayout:'margin',storyMobile:c.mobile}),section('footer','Sample '+industry)]},
    {title:'Contact',slug:'contact',description:'Contact the business',sections:[
     section('hero','Contact',{assetId:'asset-2'}),section('contact','Send an inquiry'),section('footer','Sample '+industry)]}
   ]};
  let after=compileFlexibleDraft(raw,merchant);
  completeCommerceJourneys(after,merchant);completeIndustryJourneys(after,merchant);
  after=applyFolioComposition(after);
  const before=structuredClone(after);
  const strip=ss=>ss.forEach(s=>{delete s.storySpec;if(s.type==='collection')delete s.folioLayout;if(s.children)strip(s.children);});
  before.pages.forEach(p=>strip(p.sections));before.sections=before.pages[0].sections;applyFolioComposition(before);
  const products=fixture.products||[];
  const targets=[...after.pages.map(p=>({key:p.id,slug:p.slug,title:p.title})),...(products.length?[{key:'product',productId:products[0].id,title:products[0].name}]:[])];
  for(const phase of ['before','after'])for(const target of targets)for(const width of [1440,390]){
   const key=[industry,phase,target.key,width].join('-');
   if(manifest.entries.some(e=>e.key===key))continue;
   const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
   try{
    await ctx.route('**/*',r=>new URL(r.request().url()).origin==='http://127.0.0.1:4787'?r.continue():r.abort());
    await ctx.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data;},
     {model:phase==='before'?before:after,products,catalog:fixture,slug:target.slug,productId:target.productId,device:width<500?'mobile':'desktop'});
    const page=await ctx.newPage();
    await page.goto('http://127.0.0.1:4787/visual-render.html',{waitUntil:'networkidle',timeout:30000});
    await page.locator('.cyb-site, .product-page').first().waitFor();
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode().catch(()=>{});}));});
    const checks=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+2,
      broken:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length,
      stories:document.querySelectorAll('.cyb-story-composition').length,
      catalog:document.querySelector('[data-folio-catalog]')?.getAttribute('data-folio-catalog')||null}));
    let carouselChecked=false;
    const next=page.getByRole('button',{name:/^Next image of /}).first();
    if(phase==='after'&&await next.count()){
      const visual=next.locator('..').locator('..').locator('img').first();
      const initial=await visual.getAttribute('src');
      await next.focus();await next.press('Enter');
      if(await visual.getAttribute('src')===initial)throw Error('Product image did not change');
      await next.press('Enter');await next.blur();carouselChecked=true;
    }
    const violations=phase==='after'?(await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations.map(v=>v.id):undefined;
    await page.screenshot({path:path.join(out,key+'.png'),fullPage:true,timeout:30000});
    manifest.entries.push({key,industry,phase,page:target.key,title:target.title,width,...checks,carouselChecked,violations});save();
   }finally{await ctx.close();}
  }
  console.log(industry,'complete');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message.slice(0,220));process.exitCode=1;});
