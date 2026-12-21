// Offline replay of saved pilot plans. No network or provider calls.
const fs=require('node:fs');
const {buildAiWebsite}=require('../../backend/dist/ai-website-builder');
for(let i=0;i<4;i++){
 const dir='artifacts/fresh-pilot';
 const site=JSON.parse(fs.readFileSync(dir+'/site-'+i+'.json','utf8'));
 const {model}=buildAiWebsite(site.plan,site.name,site.brief);
 fs.writeFileSync(dir+'/refined-'+i+'.json',JSON.stringify({name:site.name,model},null,2),{mode:0o600});
}
