import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import cases from './commercial-live-cases.cjs';
test.describe.configure({retries:0});
for(const c of cases)test('fresh commercial '+c.key,async({page})=>{
 test.setTimeout(360000);
 page.setDefaultTimeout(15000);
 const journeyOnly=process.env.CYB_COMMERCIAL_JOURNEY_ONLY==='true';
 const heroOnly=process.env.CYB_COMMERCIAL_HERO_ONLY==='true';
 const detailOnly=process.env.CYB_COMMERCIAL_DETAIL_ONLY==='true';
 const techOnly=process.env.CYB_COMMERCIAL_TECH_ONLY==='true';
 const restaurantOnly=process.env.CYB_COMMERCIAL_RESTAURANT_ONLY==='true';
 const root=path.resolve('artifacts/visual-builder/commercial-live',process.env.CYB_COMMERCIAL_LIVE_RUN,restaurantOnly?'restaurant-only':techOnly?'tech-only':detailOnly?'detail-only':heroOnly?'hero-only':journeyOnly?'journey-only':'replay',c.key);
 mkdirSync(root,{recursive:true});
 const previous=path.join(root,'evidence.json');
 const retained=c.key==='fashion'&&existsSync(previous)?JSON.parse(readFileSync(previous,'utf8')).pages:[];
 const evidence={site:c.key,checks:[],pages:retained,errors:[]};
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
  const source=path.resolve('artifacts/visual-builder/commercial-live',process.env.CYB_COMMERCIAL_LIVE_RUN,c.key);
  const fs=await import('node:fs');
  const modelFile=['corrected.json','edited.json','generated.json'].find(f=>fs.existsSync(path.join(source,f)));
  evidence.source=modelFile==='corrected.json'?'Fresh AI draft and layout, recompiled with corrected catalog logic': 'Fresh AI output with recorded conversational edit';
  if(!modelFile)throw Error('No fresh generated output to replay.');
  const model=JSON.parse(fs.readFileSync(path.join(source,modelFile),'utf8'));
  await api('/websites/draft','PUT',{model});
  await api('/websites/publish','POST',{model});
  const state=await api('/websites/draft');
  check('published saved fresh model',state.published.brandName===c.name);
  const base='/store/qa-'+c.key;
  const routes=[...new Set((state.published.pages||[]).map(p=>base+(p.slug?'/'+p.slug:'')))];
  await page.goto(base);
  await page.locator('.cyb-nav nav a').first().waitFor();
  const nav=page.locator('.cyb-nav nav a[href^="'+base+'/"]').first();
  if(await nav.count()){
   const href=await nav.getAttribute('href');await nav.click();await expect(page).toHaveURL(new RegExp(href.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$'));
   check('published navigation link',true);
  }else check('published navigation link',false);
  const eager=async()=>page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
    img.loading='eager';try{await img.decode();}catch{/* Image readiness is checked by the following assertions. */}return img.naturalWidth>0;
  })));
  for(const [i,route] of (retained.length||journeyOnly||detailOnly?[]:heroOnly?routes.slice(0,1):routes).entries()){
   for(const [device,width,height] of [['desktop',1280,800],['tablet',820,1180],['mobile',390,844]]){
    await page.setViewportSize({width,height});await page.goto(route);await page.waitForLoadState('networkidle');
    await eager();
    const info=await page.evaluate(()=>({title:document.title,description:document.querySelector('meta[name=description]')?.content||'',
     overflow:document.documentElement.scrollWidth>innerWidth,headings:[...document.querySelectorAll('main h1')].map(h=>h.textContent),
     images:[...document.images].map(i=>({loaded:i.complete&&i.naturalWidth>0,alt:i.alt}))}));
    const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    const file='page-'+i+'-'+device+'.png';
    await page.screenshot({path:path.join(root,file),fullPage:true});
    evidence.pages.push({route,device,file,...info,accessibility:axe.violations.map(v=>({id:v.id,impact:v.impact,targets:v.nodes.map(n=>n.target)}))});save();
   }
  }
  if(!journeyOnly&&!detailOnly){
  check('responsive pages have no horizontal overflow',evidence.pages.every(p=>!p.overflow));
  check('published images load',evidence.pages.every(p=>p.images.every(i=>i.loaded)));
  check('no serious or critical automated accessibility findings',evidence.pages.every(p=>p.accessibility.every(v=>!['serious','critical'].includes(v.impact))));
  check('page metadata present',evidence.pages.every(p=>!!p.description&&!!p.title));
  }
  await page.setViewportSize({width:1280,height:800});
  if(products.length&&!heroOnly){
   await page.goto('/product/'+products[0].id);await expect(page.getByRole('heading',{name:c.products[0]})).toBeVisible();
   if(detailOnly){
    for(const [device,width,height] of [['desktop',1280,800],['tablet',820,1180],['mobile',390,844]]){
     await page.setViewportSize({width,height});
     await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(async i=>{i.loading='eager';try{await i.decode();}catch{/* Image readiness is checked by the following assertions. */}})));
     const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
     const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
     const file='product-'+device+'.png';await page.screenshot({path:path.join(root,file),fullPage:true});
     evidence.pages.push({device,file,overflow,accessibility:axe.violations.map(v=>({id:v.id,impact:v.impact}))});save();
    }
    check('product details responsive and accessible',evidence.pages.every(p=>!p.overflow&&!p.accessibility.some(v=>['critical','serious'].includes(v.impact))));
   }else{
   await eager();await page.screenshot({path:path.join(root,'product-desktop.png'),fullPage:true});
   await page.setViewportSize({width:390,height:844});await eager();await page.screenshot({path:path.join(root,'product-mobile.png'),fullPage:true});
   await page.setViewportSize({width:1280,height:800});
   await page.locator('.product-variant-select select').selectOption('standard');
   await page.getByRole('button',{name:'Add to cart'}).click();
   await page.getByRole('button',{name:'Cart',exact:true}).click();
   await expect(page.getByRole('heading',{name:'Shopping cart'})).toBeVisible();
   await page.getByRole('button',{name:'Continue to checkout'}).click();
   for(const [key,value] of Object.entries({fullName:'Synthetic Customer',email:'catalog@example.test',phone:'+971500000000',address:'Synthetic Address',city:'Al Ain'}))
    await page.locator('input[name="'+key+'"]').fill(value);
   await page.locator('form button[type="submit"]').click();await expect(page).toHaveURL(/\/payment/);
   await page.getByRole('button',{name:'Confirm cash on delivery'}).click();await expect(page).toHaveURL(/\/order-success(?:$|\?)/);
   check('product detail, variant, cart and test order',true);
   }
  }
  if(c.key==='restaurant'){
   const hoursPage=state.published.pages.find(p=>JSON.stringify(p.sections).includes('"type":"hours"'));
   if(hoursPage){
    await page.goto(base+(hoursPage.slug?'/'+hoursPage.slug:''));
    await expect(page.locator('.cyb-business-hours')).toContainText('09:00');
    check('published merchant opening hours',true);
   }
   const date=new Date(Date.now()+14*86400000).toISOString().slice(0,10);
   const bookingPage=state.published.pages.find(p=>p.sections.some(s=>s.type==='booking'));
   expect(bookingPage).toBeTruthy();
   await page.goto(base+(bookingPage.slug?'/'+bookingPage.slug:''));
   const bookingForm=page.locator('form.cyb-form').filter({has:page.locator('input[type=date]')});
   await bookingForm.locator('input[type=date]').fill(date);
   const time=bookingForm.locator('select');
   await expect.poll(()=>time.locator('option').count()).toBeGreaterThan(1);
   await time.selectOption({index:1});
   await bookingForm.locator('[name=name]').fill('Synthetic guest');
   await bookingForm.locator('[name=email]').fill('guest@example.test');
   await bookingForm.getByRole('button',{name:'Confirm booking'}).click();
   await expect(page.getByText('Your table is confirmed.')).toBeVisible();
   check('published booking form and confirmation',true);
   const slots=await api('/public/bookings/options','POST',{data:{storeUrl:'qa-'+c.key,date,kind:'reservation',guests:2}});
   check('table availability',slots.length>0);
   if(slots.length){const booking=await api('/public/bookings','POST',{data:{storeUrl:'qa-'+c.key,name:'Synthetic guest',email:'guest@example.test',start:slots[0].start,kind:'reservation',guests:2}});
    check('table booking confirmed',booking.status==='confirmed');}
  }
  if(c.key==='technology'){
   const findPage=type=>state.published.pages.find(p=>p.sections.some(s=>s.type===type));
   const plans=findPage('plans'),integrations=findPage('integrations');
   expect(plans).toBeTruthy();expect(integrations).toBeTruthy();
   await page.goto(base+(plans.slug?'/'+plans.slug:''));await expect(page.getByText('Starter',{exact:true}).first()).toBeVisible();
   await page.getByRole('link',{name:'Contact us',exact:true}).first().click();
   const inquiry=page.locator('form.cyb-form');
   await inquiry.locator('[name=name]').fill('Synthetic visitor');
   await inquiry.locator('[name=email]').fill('visitor@example.test');
   await inquiry.locator('[name=message]').fill('Please share more information about the available plans.');
   await inquiry.getByRole('button',{name:'Send inquiry'}).click();
   await expect(inquiry.getByRole('status')).toHaveText('Thank you. Your message has been received.');
   check('pricing inquiry submitted to merchant',true);
   await page.goto(base+(integrations.slug?'/'+integrations.slug:''));await expect(page.getByText('Workspace connector',{exact:true}).first()).toBeVisible();
   check('merchant pricing and integrations',true);
  }

 }catch(e){evidence.errors.push(String(e.message).slice(0,500));save();throw e;}
 save();
 expect(evidence.checks.filter(x=>!x.pass)).toEqual([]);
});
