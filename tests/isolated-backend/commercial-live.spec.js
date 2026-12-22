import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import cases from './commercial-live-cases.cjs';
test.describe.configure({retries:0});
for(const c of cases)test('fresh commercial '+c.key,async({page})=>{
 test.setTimeout(360000);
 const root=path.resolve('artifacts/visual-builder/commercial-live',process.env.CYB_COMMERCIAL_LIVE_RUN,c.key);
 mkdirSync(root,{recursive:true});
 const evidence={site:c.key,checks:[],pages:[],errors:[]};
 const save=()=>writeFileSync(path.join(root,'evidence.json'),JSON.stringify(evidence,null,2));
 const check=(name,value)=>{evidence.checks.push({name,pass:!!value});save();};
 const api=async(p,method='GET',body)=>{
  const r=await page.evaluate(async({p,method,body})=>{
   const r=await fetch('/api/v1'+p,{method,credentials:'include',headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
   return {status:r.status,data:await r.json().catch(()=>null)};
  },{p,method,body});
  if(r.status>=400)throw Error(p+' returned '+r.status);
  return r.data;
 };
 try{
  await page.goto('/login');
  await page.locator('#loginEmail').fill('commercial-'+c.key+'@example.test');
  await page.locator('input[autocomplete="current-password"]').fill(process.env.E2E_TEST_PASSWORD);
  await page.getByRole('button',{name:'Log in'}).click();
  await expect(page).toHaveURL(/dashboard/);
  const products=[];
  for(const [i,name] of (c.products||[]).entries()){
   products.push(await api('/products','POST',{data:{name,category:'Collection '+(i+1),description:'Synthetic acceptance record for '+name+'.',
    sellingPrice:80+i*30,stock:5,status:'active',featured:i===0,imageUrl:'/images/editorial/'+c.images[i],
    variants:[{id:'standard',name:'Standard',price:80+i*30,stock:5}]}}));
  }
  if(c.key==='restaurant')await api('/businesses/mine/catalog','PUT',{data:{
   businessCategory:'restaurant',timeZone:'Asia/Dubai',currency:'USD',
   hours:Object.fromEntries(Array.from({length:7},(_,i)=>[i,{open:'09:00',close:'17:00'}])),
   menu:[{id:'mezze',name:'Garden mezze',description:'Synthetic menu entry for acceptance.',price:12,category:'Small plates',active:true},
    {id:'salad',name:'Market salad',description:'Synthetic menu entry for acceptance.',price:15,category:'Salads',active:true}],
   tables:[{id:'table-1',name:'Table 1',capacity:4,active:true}]
  }});
  if(c.key==='technology')await api('/businesses/mine/catalog','PUT',{data:{
   businessCategory:'general',timeZone:'UTC',currency:'USD',
   plans:[{id:'starter',name:'Starter',description:'Synthetic reporting plan.',price:25,period:'month',active:true}],
   integrations:[{id:'connector',name:'Workspace connector',description:'Synthetic connector record.',url:'https://example.test/docs',active:true}]
  }});
  const start=Date.now();
  const generated=await api('/websites/ai/design','POST',{mode:'builder',builderEngine:'flexible',businessName:c.name,
   prompt:c.brief,requestId:crypto.randomUUID()});
  evidence.generationMs=Date.now()-start;
  let model=generated.model;
  writeFileSync(path.join(root,'generated.json'),JSON.stringify(model,null,2));
  check('multi-page generation',model.pages?.length>=3);
  check('editable flexible layout',model.layoutSystem==='flex-grid-v1');
  const target=model.pages.find(p=>p.slug&&p.sections.some(s=>s.type==='text'))||model.pages[0];
  const section=target.sections.find(s=>s.type==='text')||target.sections.find(s=>s.type==='hero')||target.sections[0];
  const edit=await api('/websites/ai/design','POST',{mode:'modify',model,requestId:crypto.randomUUID(),
   prompt:'On the '+target.title+' page, change only the title of the "'+section.title+'" section to "Explore '+c.name+'". Preserve all other content.'});
  model=edit.model;
  check('targeted conversational edit',model?.pages?.find(p=>p.id===target.id)?.sections?.some(s=>s.id===section.id&&s.title==='Explore '+c.name));
  writeFileSync(path.join(root,'edited.json'),JSON.stringify(model,null,2));
  await api('/websites/draft','PUT',{model});
  await page.goto('/editor');
  const name=page.getByLabel('Business name',{exact:true});
  await expect(name).toHaveValue(c.name);
  await name.fill(c.name+' Studio');
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(name).toHaveValue(c.name);
  await page.getByRole('button',{name:'Redo',exact:true}).click();
  await expect(name).toHaveValue(c.name+' Studio');
  await page.getByRole('button',{name:'Save Draft'}).click();
  await expect(page.getByLabel('Draft save status')).toHaveText('Saved');
  await page.reload();
  await expect(name).toHaveValue(c.name+' Studio');
  check('manual edit, undo, redo, save and reopen',true);
  await page.getByRole('button',{name:'Preview Website'}).click();
  await expect(page.getByRole('button',{name:'Back to editor'})).toBeVisible();
  await page.getByRole('button',{name:'Back to editor'}).click();
  await page.getByRole('button',{name:'Publish',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Your website is live.'})).toBeVisible();
  await page.getByRole('button',{name:'Done',exact:true}).click();
  await name.fill(c.name);
  await page.getByRole('button',{name:'Publish',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Your website is live.'})).toBeVisible();
  const state=await api('/websites/draft');
  const published=state.published;
  writeFileSync(path.join(root,'published.json'),JSON.stringify(published,null,2));
  check('preview, publish and republish',published.brandName===c.name);
  const base='/store/qa-'+c.key;
  const routes=[...new Set((published.pages||[]).map(p=>base+(p.slug?'/'+p.slug:'')))];
  for(const [i,route] of routes.entries()){
   for(const [device,width,height] of [['desktop',1280,800],['mobile',390,844]]){
    await page.setViewportSize({width,height});await page.goto(route);
    await page.locator('body').waitFor();await page.waitForLoadState('networkidle');
    const info=await page.evaluate(()=>({title:document.title,description:document.querySelector('meta[name=description]')?.content||'',
     overflow:document.documentElement.scrollWidth>innerWidth,images:[...document.images].map(i=>({loaded:i.complete&&i.naturalWidth>0,alt:i.alt}))}));
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    const file='page-'+i+'-'+device+'.png';
    await page.screenshot({path:path.join(root,file),fullPage:true});
    evidence.pages.push({route,device,file,...info,accessibility:axe.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)}))});save();
   }
  }
  await page.setViewportSize({width:1280,height:800});
  if(products.length){
   await page.goto('/product/'+products[0].id);await expect(page.getByRole('heading',{name:c.products[0]})).toBeVisible();
   await page.screenshot({path:path.join(root,'product-desktop.png'),fullPage:true});
   await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(root,'product-mobile.png'),fullPage:true});
   await page.setViewportSize({width:1280,height:800});
   await page.locator('.product-variant-select select').selectOption('standard');
   await page.getByRole('button',{name:'Add to cart'}).click();
   check('product detail and add to cart',true);
  }
  if(c.key==='restaurant'){
   const date=new Date(Date.now()+14*86400000).toISOString().slice(0,10);
   const slots=await api('/public/bookings/options','POST',{data:{storeUrl:'qa-'+c.key,date,kind:'reservation',guests:2}});
   check('table availability',slots.length>0);
   if(slots.length){const booking=await api('/public/bookings','POST',{data:{storeUrl:'qa-'+c.key,name:'Synthetic guest',email:'guest@example.test',start:slots[0].start,kind:'reservation',guests:2}});
    check('table booking confirmed',booking.status==='confirmed');}
  }
 }catch(e){evidence.errors.push(String(e.message).slice(0,500));save();throw e;}
 save();
 expect(evidence.checks.filter(x=>!x.pass)).toEqual([]);
});
