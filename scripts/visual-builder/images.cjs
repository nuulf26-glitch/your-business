const fs=require('node:fs/promises');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {reserve,recordImage}=require('./budget.cjs');
const IMAGE_MODEL='gpt-image-2.6-sunburst';
// One square, high-quality image per brief. Hold $5 per attempt against the
// shared cap. The provider's token estimate can vary, so reservations never
// get refunded, including after errors.
const IMAGE_RESERVE=5_000_000;
function imageMiddleware(root){
 return (req,res,next)=>{
  const match=/^\/api\/v1\/uploads\/media\/([a-f0-9-]{36})$/.exec((req.url||'').split('?')[0]);
  if(!match)return next();
  fs.readFile(path.join(root,match[1]+'.webp')).then(bytes=>{
   res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'no-store'});res.end(bytes);
  }).catch(()=>{res.writeHead(404);res.end();});
 };
}
async function generateHero({brief,artDirection='',ledger,root,apiKey,fetcher=fetch,stage='hero-image'}){
 const body={model:IMAGE_MODEL,n:1,size:'1024x1024',quality:'high',output_format:'webp',
  prompt:'Create a premium editorial hero photograph for this fictional website concept. '+
   'No text, logos, watermarks, claims, or identifiable real people. Art direct a relevant, '+
   'visually compelling composition suitable for a responsive crop. '+artDirection+' Brief: '+brief};
 if(ledger.prepare('SELECT id FROM reservations WHERE stage=?').get(stage))throw Error('Image attempt already reserved. Reconcile its checkpoint.');
 const id=reserve(ledger,IMAGE_MODEL,stage,IMAGE_RESERVE);
 let response,data;
 try{
  response=await fetcher('https://api.openai.com/v1/images/generations',{method:'POST',
   headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
   body:JSON.stringify(body),signal:AbortSignal.timeout(180000)});
  data=await response.json();
 }catch{recordImage(ledger,id,null,'network-failure');throw Error('Image request failed; reservation retained.');}
 recordImage(ledger,id,data.usage,response.ok?'completed':'provider-error');
 if(!response.ok||!Number.isSafeInteger(data.usage?.input_tokens)||!Number.isSafeInteger(data.usage?.output_tokens))
  throw Error('Image provider response or usage was invalid; reservation retained.');
 const encoded=data.data?.[0]?.b64_json;
 if(typeof encoded!=='string'||encoded.length>16_000_000)throw Error('Invalid image payload.');
 const bytes=Buffer.from(encoded,'base64');
 if(bytes.length<12||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')
  throw Error('Expected a WebP image.');
 const assetId=randomUUID();
 await fs.mkdir(root,{recursive:true});
 await fs.writeFile(path.join(root,assetId+'.webp'),bytes,{flag:'wx'});
 return {id:assetId,url:'/api/v1/uploads/media/'+assetId,alt:'AI-generated editorial concept image for the supplied brief'};
}
module.exports={IMAGE_MODEL,IMAGE_RESERVE,imageMiddleware,generateHero};
