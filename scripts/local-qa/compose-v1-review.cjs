// Create local contact sheets showing top, middle and bottom of every capture.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('@playwright/test');
const root=path.resolve('.local-qa/v1-acceptance-viewer/screenshots'),entries=JSON.parse(fs.readFileSync(path.join(root,'manifest.json')));
(async()=>{const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{const page=await browser.newPage();await page.setContent('<canvas></canvas>');
  for(const industry of ['fashion','jewelry','restaurant','technology'])for(const device of ['desktop','mobile']){
   const rows=entries.filter(e=>e.industry===industry&&e.device===device),width=device==='desktop'?320:195,height=device==='desktop'?200:422;
   for(let start=0;start<rows.length;start+=6){const batch=rows.slice(start,start+6),size={width,height};
    await page.evaluate(({n,size})=>{const c=document.querySelector('canvas');c.width=(size.width+8)*3+8;c.height=(size.height+32)*n+8;},{n:batch.length,size});
    for(const [row,e] of batch.entries()){
     const data=fs.readFileSync(path.join(root,industry,e.file)).toString('base64');
     await page.evaluate(async({data,e,row,size})=>{const im=new Image();im.src='data:image/png;base64,'+data;await im.decode();
      const c=document.querySelector('canvas'),ctx=c.getContext('2d');ctx.fillStyle='#f1f1ed';if(row===0)ctx.fillRect(0,0,c.width,c.height);
      const vh=e.device==='desktop'?900:844,scale=size.width/im.width,top=[0,Math.max(0,(im.height-vh)/2),Math.max(0,im.height-vh)];
      const y=8+row*(size.height+32);ctx.fillStyle='#182330';ctx.font='14px system-ui';ctx.fillText(e.pageId+' · '+e.title,8,y+15);
      top.forEach((sy,i)=>{const x=8+i*(size.width+8);ctx.drawImage(im,0,sy,im.width,Math.min(vh,im.height),x,y+22,size.width,Math.min(size.height,vh*scale));});
     },{data,e,row,size});
    }
    const png=await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/png').split(',')[1]);
    fs.writeFileSync(path.join(root,`${industry}-${device}-${start/6}.png`),Buffer.from(png,'base64'),{mode:0o600});
   }
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
