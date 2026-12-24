// Submit only to the isolated loopback QA store. Never invokes AI or payment providers.
const {chromium}=require('@playwright/test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve('.local-qa/live-provider'),base='http://127.0.0.1:4175';
const run=process.argv[2]||'evidence';
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const results={};
 try{
  assert(run==='evidence'||/^final-[a-z0-9-]{8,60}$/.test(run));
  const checkpoint=path.join(root,run,'commerce-acceptance.json');
  if(fs.existsSync(checkpoint))throw Error('Existing submission evidence requires review before another attempt.');
  const save=()=>fs.writeFileSync(checkpoint,JSON.stringify(results,null,2),{mode:0o600});
  for(const industry of (process.argv.slice(3).length?process.argv.slice(3):['fashion','restaurant'])){
   assert(['fashion','jewelry','restaurant'].includes(industry));
   const state=JSON.parse(fs.readFileSync(path.join(root,run,industry,'state.json'),'utf8'));
   assert(run==='evidence'?/^live-qa-/.test(state.slug):state.complete&&state.slug===run+'-'+industry);
   results[industry+'State']='Submission started; verify before retrying.';save();
   const context=await browser.newContext(),page=await context.newPage();
   try{
    const store=base+'/store/'+state.slug;
    await page.goto(store);
    if(industry==='fashion'||industry==='jewelry'){
     const product=page.locator('.cyb-site a[href^="/product/"]').first();
     await product.waitFor();await product.click();
     const variant=page.locator('.product-variant-select select').first();
     if(await variant.count())await variant.selectOption({index:1});
     await page.getByRole('button',{name:'Add to cart'}).click();
     await page.getByRole('button',{name:'Cart',exact:true}).click();
     await page.getByRole('button',{name:'Continue to checkout'}).click();
     for(const [key,value] of Object.entries({fullName:'Synthetic QA Customer',email:'qa-order@example.test',phone:'+971500000000',address:'Synthetic Address',city:'Al Ain'}))
       await page.locator('input[name="'+key+'"]').fill(value);
     await page.locator('form button[type="submit"]').click();
     await page.getByRole('button',{name:'Confirm cash on delivery'}).click();
     await page.waitForURL(/\/order-success(?:$|\?)/);
     results[industry+'Shopping']='Published product, variant, cart and cash on delivery order confirmed';
    }else{
     const draft=JSON.parse(fs.readFileSync(path.join(root,run,industry,'generation.json'),'utf8')).model;
     const booking=draft.pages.find(p=>p.sections.some(s=>s.type==='booking'));assert(booking);
     await page.goto(store+(booking.slug?'/'+booking.slug:''));
     const form=page.locator('form.cyb-form').filter({has:page.locator('input[type=date]')});
     await form.locator('input[type=date]').fill(new Date(Date.now()+14*86400000).toISOString().slice(0,10));
     const time=form.locator('select');await time.locator('option').nth(1).waitFor({state:'attached',timeout:20000});
     await time.selectOption({index:1});await form.locator('[name=name]').fill('Synthetic QA Guest');
     await form.locator('[name=email]').fill('qa-booking@example.test');
     await form.getByRole('button',{name:'Confirm booking'}).click();
     await page.getByText('Your table is confirmed.').waitFor();
     results.booking='Published reservation form confirmed';
    }
   }catch(e){results[industry+'Error']=String(e.message).slice(0,300);}
   finally{await context.close();save();}
  }
 }finally{await browser.close();}
 fs.writeFileSync(path.join(root,run,'commerce-acceptance.json'),JSON.stringify(results,null,2),{mode:0o600});
 console.log(results);if(Object.keys(results).some(k=>k.endsWith('Error')))process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1;});
