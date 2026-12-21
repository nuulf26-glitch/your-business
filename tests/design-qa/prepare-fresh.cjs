// Restore synthetic, saved pilot fixtures for offline review. No provider access.
const fs=require('node:fs');
const root='docs/qa/fresh-pilot-20261221/fixtures';
fs.mkdirSync('artifacts/fresh-pilot',{recursive:true});
for(let i=0;i<4;i++)fs.copyFileSync(root+'/site-'+i+'.json','artifacts/fresh-pilot/site-'+i+'.json');
