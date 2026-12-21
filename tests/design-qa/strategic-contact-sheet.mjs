import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const root='artifacts/strategic-pilot';
const sites=JSON.parse(await fs.readFile(root+'/sites.json','utf8'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try {
 const page=await browser.newPage({viewport:{width:1600,height:1500},deviceScaleFactor:1});
 for(const brief of [0,1]){
  let cards='';
  for(const model of ['gpt-5.4-mini-2026-03-17','gpt-6.2-sol'])for(const architecture of ['current','composition']){
   const index=sites.findIndex(s=>s.briefIndex===brief&&s.model===model&&s.architecture===architecture);
   let image='';
   if(index>=0){
    const bytes=await fs.readFile(root+'/screenshots/'+index+'-home-desktop.jpg');
    image='<img src="data:image/jpeg;base64,'+bytes.toString('base64')+'">';
   }
   cards+='<section><h2>'+model+' / '+architecture+'</h2><div>'+ (image||'<p>Output unavailable after layout rejection</p>')+'</div></section>';
  }
  await page.setContent('<html><style>body{margin:0;background:#e9e9e9;font:18px Arial}main{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px}section{background:white;overflow:hidden}h2{font-size:19px;margin:0;padding:12px}section div{height:690px;overflow:hidden}img{width:100%;display:block}p{padding:20px}</style><main>'+cards+'</main></html>');
  await page.screenshot({path:root+'/screenshots/brief-'+brief+'-comparison.jpg',type:'jpeg',quality:90,fullPage:true});
 }
} finally {await browser.close();}
