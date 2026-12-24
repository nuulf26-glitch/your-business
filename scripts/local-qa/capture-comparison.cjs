// Non-billable paired screenshots from the durable pre- and post-correction model checkpoints.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {chromium}=require('@playwright/test');
const industries=new Set(['fashion','jewelry','restaurant']);
const root=path.resolve('.local-qa/live-provider'),db=new PrismaClient();
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  for(const industry of industries){
   const state=JSON.parse(fs.readFileSync(path.join(root,'evidence',industry,'state.json'),'utf8'));
   const rows=await db.$queryRaw`SELECT j.checkpoints,j.result,b.id AS "businessId" FROM "WebsiteGenerationJob" j JOIN "Business" b ON b."ownerId"=j."ownerId" WHERE b.name=${'QA '+industry} AND j.status='completed'`;
   if(rows.length!==1)throw Error('Completed correction checkpoint required.');
   const before=rows[0].checkpoints.generated,after=rows[0].result.model;
   assert(before?.pages?.length&&after?.pages?.length);
   const business=await db.business.findUnique({where:{id:rows[0].businessId},select:{settings:true}});
   const dbProducts=await db.product.findMany({where:{businessId:rows[0].businessId},select:{id:true,name:true,data:true}});
   const products=dbProducts.map(p=>({id:p.id,name:p.name,...p.data}));
   const out=path.join(root,'evidence',industry);
   for(const [phase,model] of [['before',before],['after',after]]){
    const page=await browser.newPage();
    for(const width of [1440,390]){
     await page.setViewportSize({width,height:900});
     for(const p of model.pages){
      await page.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data},{model,products,catalog:business.settings?.businessCatalog||{},slug:p.slug,device:width<500?'mobile':'desktop'});
      await page.goto('http://127.0.0.1:4782/visual-render.html',{waitUntil:'networkidle',timeout:30000});
      await page.locator('.cyb-site').waitFor({timeout:20000});
      await page.screenshot({path:path.join(out,phase+'-'+p.id+'-'+width+'.png'),fullPage:true,timeout:30000});
     }
     const product=products[0];
     if(product){await page.addInitScript(data=>{window.__CYB_VISUAL_INPUT__=data},
       {model,products,catalog:business.settings?.businessCatalog||{},productId:product.id,device:width<500?'mobile':'desktop'});
      await page.goto('http://127.0.0.1:4782/visual-render.html',{waitUntil:'networkidle',timeout:30000});
      await page.locator('.product-page').waitFor({timeout:20000});
      await page.screenshot({path:path.join(out,phase+'-product-'+width+'.png'),fullPage:true,timeout:30000});}
    }
    await page.close();
   }
   console.log(industry,'paired pre/post correction screenshots saved');
  }
 }finally{await browser.close();await db.$disconnect();}
})().catch(e=>{console.error('Comparison capture failed:',e.message);process.exitCode=1;});
