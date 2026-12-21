// Run via stdin on the existing, explicitly identified AI staging service only.
// Uses an in-memory ownership database and deletes only objects created by this run.
const {randomUUID}=require('node:crypto');
const env=process.env;
const database=new URL(env.DATABASE_URL||'postgresql://invalid');
if(env.RENDER_SERVICE_ID!=='srv-dbf7a6u7bikc73cevhjg' ||
 env.PUBLIC_APP_URL?.replace(/\/$/,'')!=='https://getcyb-staging-web.onrender.com' ||
 !/staging|qa|test/i.test(database.pathname) || !/staging|qa|test/i.test(env.S3_BUCKET||'') ||
 /prod|production/i.test(env.S3_BUCKET||'') || !['S3_REGION','S3_ACCESS_KEY_ID','S3_SECRET_ACCESS_KEY'].every(k=>env[k]))
 throw Error('Isolated staging configuration required.');
const path=require('node:path'),fs=require('node:fs');
const base=['/app',process.cwd(),path.join(process.cwd(),'backend')].find(p=>fs.existsSync(path.join(p,'dist/media-storage.js')));
if(!base)throw Error('Staging application build unavailable.');
const {MediaStorage,assertOwnedMedia}=require(path.join(base,'dist/media-storage.js'));
const appRequire=require('node:module').createRequire(path.join(base,'package.json'));
const {S3Client,DeleteObjectCommand}=appRequire('@aws-sdk/client-s3');
const assets=new Map(), ids=[];
const db={
 $transaction:async fn=>fn({$queryRaw:async()=>{},mediaAsset:{
  aggregate:async()=>({_sum:{size:0},_count:0}),
  create:async({data})=>{const asset={...data,status:'PENDING'};assets.set(data.id,asset);ids.push(data.id);return asset;}
 }}),
 mediaAsset:{
  findFirst:async({where})=>{const a=assets.get(where.id);return a&&(!where.ownerId||where.ownerId===a.ownerId)&&(!where.status||where.status===a.status)?a:null;},
  update:async({where,data})=>Object.assign(assets.get(where.id),data),
  updateMany:async()=>{},
  count:async({where})=>[...assets.values()].filter(a=>where.id.in.includes(a.id)&&a.ownerId===where.ownerId&&a.status===where.status).length
 }
};
const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l2QAAAAASUVORK5CYII=','base64');
const owner='qa-'+randomUUID(),other='qa-'+randomUUID();
const client=new S3Client({region:env.S3_REGION,endpoint:env.S3_ENDPOINT||undefined,forcePathStyle:env.S3_FORCE_PATH_STYLE==='true',
 credentials:{accessKeyId:env.S3_ACCESS_KEY_ID,secretAccessKey:env.S3_SECRET_ACCESS_KEY}});
(async()=>{
 const results={};let failed=false;
 try{
  const storage=new MediaStorage(db);
  const uploaded=await storage.uploadSmall(owner,'image/png',bytes);results.upload=true;
  const url=await storage.publicUrl(uploaded.id);
  const response=await fetch(url,{signal:AbortSignal.timeout(20000)});
  results.readIntegrity=response.ok&&Buffer.from(await response.arrayBuffer()).equals(bytes);
  try{await storage.complete(other,uploaded.id);results.crossOwnerCompletionDenied=false;}catch(e){results.crossOwnerCompletionDenied=e.getStatus?.()===404;}
  try{await assertOwnedMedia(db,other,uploaded.publicUrl);results.crossOwnerAttachmentDenied=false;}catch(e){results.crossOwnerAttachmentDenied=e.getStatus?.()===400;}
  await assertOwnedMedia(db,owner,uploaded.publicUrl);results.ownerAttachment=true;
  failed=Object.values(results).some(v=>v!==true);
 }catch{results.error='Application upload or verification failed';failed=true;}
 finally{
  let cleaned=true;
  for(const id of ids){const asset=assets.get(id);for(const key of ['incoming/'+id,asset.objectKey]){
   if(key!=='incoming/'+id&&!key.startsWith('media/'+owner+'/')){cleaned=false;continue;}
   try{await client.send(new DeleteObjectCommand({Bucket:env.S3_BUCKET,Key:key}));}catch{cleaned=false;}
  }}
  results.cleanup=cleaned;console.log('CYB_HOSTED_MEDIA_RESULT '+JSON.stringify(results));
  if(failed||!cleaned)process.exitCode=1;
 }
})().catch(()=>{console.log('CYB_HOSTED_MEDIA_RESULT {"error":"Unexpected failure"}');process.exitCode=1;});
