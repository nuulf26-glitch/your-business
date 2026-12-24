// Open a verified local account in a dedicated browser profile.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('@playwright/test');
const dir=path.resolve(__dirname,'../../.local-qa');
const credentials=JSON.parse(fs.readFileSync(path.join(dir,'credentials.json'),'utf8'));
const base='http://127.0.0.1:4174';
(async()=>{
 const context=await chromium.launchPersistentContext(path.join(dir,'browser-profile'),{
  executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:false,
  viewport:{width:1440,height:900}
 });
 const page=context.pages()[0]||await context.newPage();
 await page.goto(base+'/login');
 if(!page.url().includes('/dashboard')){
  await page.locator('#loginEmail').fill(credentials.email);
  await page.locator('#loginPassword').fill(credentials.password);
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await page.waitForURL('**/dashboard',{timeout:30000});
 }
 await page.getByText('Website status',{exact:true}).waitFor({timeout:30000});
 console.log('Authenticated local dashboard opened.');
 // Keep the dedicated browser open until the user closes it.
 await new Promise(resolve=>context.on('close',resolve));
})().catch(()=>{console.error('Could not open the authenticated local dashboard.');process.exitCode=1;});
