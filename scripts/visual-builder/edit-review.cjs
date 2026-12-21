const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('@playwright/test');
const root=path.resolve('artifacts/visual-builder');
const read=async name=>JSON.parse(await fs.readFile(path.join(root,name+'.json'),'utf8'));
async function main(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const results=[];
 try{
  for(const id of ['jewelry','fashion','restaurant','technology']){
   const site='live-'+id,version=['jewelry','technology'].includes(id)?'repair-edit':'edited';
   const before=await read(site+'-after'),after=await read(site+'-'+version);
   const old=before.pages[0].sections[0].body,body=after.pages[0].sections[0].body;
   if(!body||old===body)throw Error(site+' edit did not change the target');
   const expected=structuredClone(before.pages);
   expected[0].sections[0].body=body;
   if(JSON.stringify(expected)!==JSON.stringify(after.pages))throw Error(site+' changed other page content');
   const devices=[];
   for(const [device,width,height] of [['desktop',1440,900],['mobile',390,844]]){
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    try{
     const url=new URL('http://127.0.0.1:4192/scripts/visual-builder/preview.html');
     url.search=new URLSearchParams({site,version}).toString();
     await page.goto(url.href,{waitUntil:'networkidle'});
     await page.locator('.cyb-hero').waitFor();
     if(!(await page.locator('.cyb-hero').innerText()).includes(body))throw Error(site+' edited content not rendered');
     await page.locator('.cyb-site img').evaluateAll(xs=>Promise.all(xs.map(x=>{x.loading='eager';return x.decode();})));
     await page.screenshot({path:path.join(root,site+'-verified-edit-'+device+'.png'),fullPage:true});
     devices.push(device);
    }finally{await page.close();}
   }
   results.push({site,target:'home hero body',otherPageContentUnchanged:true,rendered:devices});
  }
 }finally{await browser.close();await fs.writeFile(path.join(root,'edit-browser-review.json'),JSON.stringify(results,null,2));}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
