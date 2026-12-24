// Open the newest local verification link without printing its token.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const email=process.argv[2]?.trim().toLowerCase();
if(!email){console.error('Usage: node scripts/local-qa/open-inbox.cjs <local-email>');process.exit(1);}
const inbox=path.resolve(__dirname,'../../.local-qa/inbox');
const messages=fs.readdirSync(inbox).filter(name=>name.endsWith('.json')).sort().reverse()
 .map(name=>JSON.parse(fs.readFileSync(path.join(inbox,name),'utf8')))
 .filter(message=>message.to.toLowerCase()===email);
if(!messages.length){console.error('No local message found.');process.exit(1);}
const url=new URL(messages[0].url);
if(url.origin!=='http://127.0.0.1:4174'||!['/verify-email','/reset-password'].includes(url.pathname)){
 console.error('Unexpected local link.');process.exit(1);
}
execFileSync('/usr/bin/open',[url.href],{stdio:'ignore'});
console.log('Opened the local account link.');
