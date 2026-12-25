import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import standardCases from './rich-cases.cjs';
import premiumCases from './premium-cases.cjs';
const cases=process.env.CYB_RICH_PREMIUM==='true'?premiumCases:standardCases;
import fixtures from '../fixtures/rich-merchant-catalogs.cjs';
test.describe.configure({retries:0});
for(const c of cases)test('rich commercial '+c.key,async({page})=>{
 test.setTimeout(360000);
 const mode=process.env.CYB_RICH_MODE;
 const root=path.resolve('artifacts/visual-builder/rich-live',mode==='replay'?process.env.CYB_RICH_RUN+'/replay':mode==='live'?process.env.CYB_RICH_RUN:'mock',c.key);
 mkdirSync(root,{recursive:true});
 const evidence={site:c.key,mode,synthetic:true,checks:[],pages:[]};
 const save=()=>writeFileSync(path.join(root,'evidence.json'),JSON.stringify(evidence,null,2));
 const check=(name,pass)=>{evidence.checks.push({name,pass:!!pass});save();expect(pass,name).toBeTruthy();};
 const api=async(p,method='GET',body)=>{
  const r=await page.evaluate(async({p,method,body})=>{
   const r=await fetch('/api/v1'+p,{method,credentials:'include',headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
   return {status:r.status,data:await r.json().catch(()=>null)};
  },{p,method,body});
  if(r.status>=400)throw Error(p+' returned '+r.status);
  return r.data;
 };
 await page.goto('/login');
 await page.locator('#loginEmail').fill('commercial-'+c.key+'@example.test');
 await page.locator('input[autocomplete="current-password"]').fill(process.env.E2E_TEST_PASSWORD);
 await page.getByRole('button',{name:'Log in'}).click();await expect(page).toHaveURL(/dashboard/);
 const products=[];
 for(const row of (Array.isArray(fixtures[c.key])?fixtures[c.key]:[])){
  const data={...row};delete data.id;
  products.push(await api('/products','POST',{data}));
 }
 if(!products.length)await api('/businesses/mine/catalog','PUT',{data:fixtures[c.key]});
 if(mode==='replay'){
  const readiness=await api('/businesses/mine/design-readiness','POST',{data:{brief:c.brief}});
  check('complete synthetic catalog has no missing onboarding fields',readiness.questions.length===0);
 }
 const file=path.join(root,'generated.json');
 let model;
 if(existsSync(file))model=JSON.parse(readFileSync(file,'utf8'));
 else {
  const start=Date.now();
  const result=await api('/websites/ai/design','POST',{mode:'builder',builderEngine:'flexible',businessName:c.name,prompt:c.brief,requestId:crypto.randomUUID()});
  model=result.model;evidence.generationMs=Date.now()-start;
  writeFileSync(file,JSON.stringify(model,null,2));save();
 }
 check('editable multi-page document',model.pages.length>=3&&model.layoutSystem==='flex-grid-v1');
 await api('/websites/draft','PUT',{model});
 await api('/websites/publish','POST',{model});
 const state=await api('/websites/draft');
 check('saved and published',state.published.brandName===c.name);
 const base='/store/qa-'+c.key;
 const routes=[...new Set(state.published.pages.map(p=>base+(p.slug?'/'+p.slug:'')))];
 if(products.length){
  await page.goto(base);
  await page.locator('.cyb-site').waitFor();
  await page.goto('/product/'+products[0].id);
  await expect(page.getByText('Size and fit',{exact:true}).or(page.getByText('Material',{exact:true})).first()).toBeVisible();
  check('product specifications rendered',true);
  if(mode==='replay'){
   await page.getByRole('button',{name:'View image 2'}).click();
   await expect(page.getByRole('button',{name:'View image 2'})).toHaveAttribute('aria-pressed','true');
   await page.getByRole('button',{name:'View image 1'}).click();
   check('product gallery selection',true);
  }
  if(mode==='replay')for(const [label,product] of [['first',products[0]],['last',products.at(-1)]]){
   for(const [device,width,height] of [['desktop',1280,800],['tablet',820,1180],['mobile',390,844]]){
    if(existsSync(path.join(root,'product-'+label+'-'+device+'.png')))continue;
    await page.setViewportSize({width,height});await page.goto('/product/'+product.id);
    await page.getByRole('heading',{name:product.name}).waitFor();
    await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(async i=>{i.loading='eager';try{await i.decode();}catch{/* Image readiness is checked by the following assertions. */}})));
    await page.screenshot({path:path.join(root,'product-'+label+'-'+device+'.png'),fullPage:true});
   }
  }
 }
 if(c.key==='restaurant'){
  await page.goto(base);
  const menuPage=state.published.pages.find(p=>JSON.stringify(p.sections).includes('"type":"menu"'));
  check('native menu page',!!menuPage);
  await page.goto(base+(menuPage.slug?'/'+menuPage.slug:''));
  await expect(page.getByText('Garden mezze',{exact:true}).first()).toBeVisible();
  await expect(page.getByText('Vegetarian',{exact:true}).first()).toBeVisible();
  check('menu dietary information',true);
 }
 if(c.key==='jewelry'&&mode==='replay'){
  const catalogPage=state.published.pages.find(p=>p.slug==='catalog')||state.published.pages.find(p=>p.sections.some(s=>s.type==='collection'&&!s.preview&&s.browse!==false));
  await page.goto(base+(catalogPage?.slug?'/'+catalogPage.slug:''));
  const add=page.getByRole('button',{name:'Add to comparison'});
  await expect(add.first()).toBeVisible();await add.first().click();await add.first().click();
  const comparison=page.getByRole('region',{name:'Compare products'});
  await expect(comparison.getByRole('rowheader',{name:'Material'})).toBeVisible();
  await expect(comparison.getByRole('rowheader',{name:'Dimensions'})).toBeVisible();
  await comparison.getByRole('button',{name:'Clear comparison'}).click();
  await expect(comparison).toHaveCount(0);check('material and dimension comparison',true);
 }
 if(c.key==='fashion'&&mode==='replay'){
  const shop=state.published.pages.find(p=>p.slug==='shop');
  if(!shop)throw Error('Fashion shop page missing');
  await page.goto(base+'/'+shop.slug);
  const pages=page.getByRole('navigation',{name:'Product pages'}).first();
  await expect(pages).toBeVisible();await pages.getByRole('button',{name:'Next'}).click();
  await expect(pages.getByRole('status')).toHaveText('Page 2 of 2');
  await pages.getByRole('button',{name:'Previous'}).click();
  await expect(pages.getByRole('status')).toHaveText('Page 1 of 2');check('catalog pagination',true);
 }
 if(c.key==='technology'){
  const planPage=state.published.pages.find(p=>JSON.stringify(p.sections).includes('"type":"plans"'));
  check('native plans page',!!planPage);
  await page.goto(base+(planPage.slug?'/'+planPage.slug:''));
  await expect(page.getByRole('table',{name:'Compare plan features'})).toBeVisible();
  check('plan comparison',true);
  if(mode==='replay'){
   const useCases=state.published.pages.find(p=>JSON.stringify(p.sections).includes('"dataSource":"useCases"'));
   check('merchant use-case page',!!useCases);
   await page.goto(base+(useCases.slug?'/'+useCases.slug:''));
   await expect(page.getByText('Finance review',{exact:true}).first()).toBeVisible();
  }
 }
 for(const [i,route] of routes.entries()){
  for(const [device,width,height] of [['desktop',1280,800],['tablet',820,1180],['mobile',390,844]]){
   await page.setViewportSize({width,height});await page.goto(route,{waitUntil:'domcontentloaded',timeout:30000});await page.locator('.cyb-site').waitFor();
   await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(async i=>{i.loading='eager';try{await i.decode();}catch{/* Image readiness is checked by the following assertions. */}})));
   const info=await page.evaluate(()=>({title:document.title,description:document.querySelector('meta[name=description]')?.content||'',
    overflow:document.documentElement.scrollWidth>innerWidth,headings:[...document.querySelectorAll('main h1')].map(x=>x.textContent),
    images:[...document.images].map(i=>({loaded:i.complete&&i.naturalWidth>0,alt:i.alt}))}));
   const axe=device==='tablet'?[]:(await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target),summary:v.nodes.map(n=>n.failureSummary)}));
   const file='page-'+i+'-'+device+'.png';
   await page.screenshot({path:path.join(root,file),fullPage:true});
   evidence.pages.push({route,device,file,...info,accessibility:axe});save();
  }
 }
 check('responsive layout',evidence.pages.every(p=>!p.overflow));
 check('images loaded',evidence.pages.every(p=>p.images.every(i=>i.loaded)));
 check('automated accessibility',evidence.pages.every(p=>!p.accessibility.some(v=>['serious','critical'].includes(v.impact))));
});
