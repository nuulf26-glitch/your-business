import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const dir='docs/qa/flexible-design-20261222/pilot';
const cards=[['Mini / current','0-home-desktop.jpg'],['Mini / reconstructed layout','7-home-desktop.jpg'],
 ['Sol / current','3-home-desktop.jpg'],['Sol / composition','1-home-desktop.jpg']];
// Historical strategic-pilot numbering is mapped below for the jewelry brief.
cards[2][1]='2-home-desktop.jpg';
const content=await Promise.all(cards.map(async([label,file])=>{
 const image=(await fs.readFile(dir+'/'+file)).toString('base64');
 return '<section><h2>'+label+'</h2><div><img src="data:image/jpeg;base64,'+image+'"></div></section>';
}));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
try{const page=await browser.newPage({viewport:{width:1600,height:1200}});await page.setContent('<html><style>body{margin:0;background:#eee;font:18px Arial}main{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:12px}section{background:white;overflow:hidden}h2{font-size:20px;padding:12px;margin:0}section div{height:620px;overflow:hidden}img{display:block;width:100%}</style><main>'+content.join('')+'</main></html>');
 await page.screenshot({path:dir+'/jewelry-side-by-side.jpg',type:'jpeg',quality:90,fullPage:true});
}finally{await browser.close();}
