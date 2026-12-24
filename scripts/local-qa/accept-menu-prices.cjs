// Read-only layout regression check for the isolated restaurant publication.
const assert=require('node:assert/strict'),{chromium}=require('@playwright/test');
const slug=process.argv[2];
if(slug!=='final-20261224-c-restaurant')throw Error('Documented isolated QA site required.');
(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
  for(const width of [320,390,768,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   try{
    await page.goto('http://127.0.0.1:4175/store/'+slug+'/menu');
    const prices=page.locator('.cyb-menu-category article > strong');await prices.first().waitFor();
    const lines=await prices.evaluateAll(nodes=>nodes.map(node=>{
     const range=document.createRange();range.selectNodeContents(node);
     return {lines:range.getClientRects().length,nowrap:getComputedStyle(node).whiteSpace==='nowrap'};
    }));
    assert(lines.length>0&&lines.every(p=>p.lines===1&&p.nowrap),'Menu prices wrap at '+width);
    console.log(width,lines.length,'prices on one line');
   }finally{await page.close();}
   await new Promise(resolve=>setTimeout(resolve,3000));
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
