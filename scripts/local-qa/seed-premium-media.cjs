// Seed fictional QA images as owned, checksum-verified assets in the isolated database.
// The local object server is read-only. This does not exercise a real S3 upload.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client'),db=new PrismaClient();
const run=process.argv[2]||'final-20261224-f';
if(!['final-20261224-f','final-20261224-g'].includes(run))throw Error('Invalid synthetic run.');
const root=path.resolve('.local-qa/live-provider',run),store=path.join(root,'media-store');
fs.mkdirSync(store,{recursive:true,mode:0o700});
const manifestFile=path.join(store,'manifest.json');
const manifest=fs.existsSync(manifestFile)?JSON.parse(fs.readFileSync(manifestFile)): {};
function save(){fs.writeFileSync(manifestFile+'.tmp',JSON.stringify(manifest),{mode:0o600});fs.renameSync(manifestFile+'.tmp',manifestFile);}
(async()=>{try{
 for(const industry of ['fashion','jewelry']){
  const business=await db.business.findUnique({where:{slug:run+'-'+industry},include:{products:true}});
  if(!business||business.settings?.syntheticQA!==true)throw Error('Synthetic business required.');
  const account=JSON.parse(fs.readFileSync(path.join(root,'accounts.json')))[industry];
  for(let index=0;index<business.products.length;index++){
   const product=business.products[index],data=structuredClone(product.data),media=[];
   const existing=String(data.imageUrl||'').match(/^\/api\/v1\/uploads\/media\/([a-f0-9-]{36})$/);
   if(existing){
    const owned=await db.mediaAsset.findFirst({where:{id:existing[1],ownerId:account.userId,status:'READY'}});
    if(!owned||!manifest[owned.objectKey])throw Error('Existing asset checkpoint does not match.');
    continue;
   }
   const study=String(data.imageUrl||'').match(new RegExp('^/images/qa-studio/'+industry+'-(\\d+)\\.jpg$'));
   if(!study)throw Error('Fictional study identity missing.');
   for(const [part,suffix] of [['front',''],['detail','-detail']]){
    const source=path.resolve('public/images/qa-studio',industry+'-'+study[1]+suffix+'.jpg');
    if(!fs.existsSync(source))throw Error('Missing fictional study.');
    const bytes=fs.readFileSync(source),checksum=crypto.createHash('sha256').update(bytes).digest('base64');
    let asset=await db.mediaAsset.findFirst({where:{ownerId:account.userId,checksum,status:'READY'}});
    if(!asset){
     const id=crypto.randomUUID(),key='media/'+account.userId+'/'+id;
     fs.writeFileSync(path.join(store,id),bytes,{mode:0o600,flag:'wx'});
     manifest[key]={file:id,type:'image/jpeg',checksum};save();
     asset=await db.mediaAsset.create({data:{id,ownerId:account.userId,contentType:'image/jpeg',size:bytes.length,
       checksum,objectKey:key,status:'READY',expiresAt:new Date(Date.now()+86400000)}});
    }
    if(!manifest[asset.objectKey])throw Error('Asset storage checkpoint missing.');
    media.push({id:part,type:'image',url:'/api/v1/uploads/media/'+asset.id,
      alt:(part==='detail'?'Detail study of ':'Fictional product study of ')+product.name});
   }
   data.imageUrl=media[0].url;data.media=media;
   await db.product.update({where:{id:product.id},data:{data}});
  }
  console.log(industry,'owned synthetic product images prepared');
 }
}finally{await db.$disconnect();}})().catch(e=>{console.error(e.message);process.exitCode=1;});
