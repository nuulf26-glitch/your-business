// Local, disposable S3 protocol fixture. No cloud credentials or network providers.
import {createServer, IncomingMessage, ServerResponse} from 'node:http';
import {AddressInfo} from 'node:net';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {MediaStorage,assertOwnedMedia} from '../src/media-storage';
import {applyMerchantAssets,parseMerchantContent} from '../src/builder-strategy';

describe('isolated merchant image storage lifecycle',()=>{
 it('verifies four image roles, preserves immutable objects and rejects another owner',async()=>{
  const original={...process.env}, dir=mkdtempSync(join(tmpdir(),'cyb-media-qa-'));
  type Stored={bytes:Buffer;type:string;checksum:string;etag:string};
  const objects=new Map<string,Stored>(), assets=new Map<string,any>();
  const hash=(b:Buffer,encoding:'base64'|'hex')=>createHash('sha256').update(b).digest(encoding);
  const server=createServer(async(req:IncomingMessage,res:ServerResponse)=>{
   const key=decodeURIComponent(new URL(req.url||'/', 'http://localhost').pathname).replace(/^\/isolated-test\//,'');
   const source=req.headers['x-amz-copy-source'];
   if(req.method==='PUT' && source){
    const from=decodeURIComponent(String(source)).replace(/^\/?isolated-test\//,'');
    const item=objects.get(from);
    if(!item){res.writeHead(404).end();return;}
    objects.set(key,{...item});
    res.writeHead(200,{'content-type':'application/xml'}).end('<CopyObjectResult><ETag>'+item.etag+'</ETag><LastModified>2026-01-01T00:00:00.000Z</LastModified></CopyObjectResult>');return;
   }
   if(req.method==='PUT'){
    const chunks:Buffer[]=[];for await(const chunk of req)chunks.push(Buffer.from(chunk));
    const bytes=Buffer.concat(chunks),checksum=hash(bytes,'base64'),etag='"'+hash(bytes,'hex')+'"';
    if(req.headers['x-amz-checksum-sha256']!==checksum){res.writeHead(400).end();return;}
    objects.set(key,{bytes,type:String(req.headers['content-type']),checksum,etag});res.writeHead(200,{etag}).end();return;
   }
   if(req.method==='DELETE'){objects.delete(key);res.writeHead(204).end();return;}
   const item=objects.get(key);
   if(!item){res.writeHead(404).end();return;}
   const range=String(req.headers.range||'').match(/^bytes=(\d+)-(\d*)$/);
   const start=range?Number(range[1]):0,end=range&&range[2]?Math.min(Number(range[2]),item.bytes.length-1):item.bytes.length-1;
   const body=item.bytes.subarray(start,end+1);
   res.writeHead(range?206:200,{'content-type':item.type,'content-length':body.length,etag:item.etag,
    ...(req.method==='HEAD'?{'x-amz-checksum-sha256':item.checksum}:{}),'accept-ranges':'bytes',...(range?{'content-range':`bytes ${start}-${end}/${item.bytes.length}`}:{})});
   res.end(req.method==='HEAD'?undefined:body);
  });
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=(server.address() as AddressInfo).port;
  Object.assign(process.env,{S3_BUCKET:'isolated-test',S3_REGION:'us-east-1',S3_ENDPOINT:'http://127.0.0.1:'+port,
   S3_FORCE_PATH_STYLE:'true',S3_ACCESS_KEY_ID:'fixture-only',S3_SECRET_ACCESS_KEY:'fixture-only-secret'});
  const db:any={
   $transaction:async(fn:any)=>fn({$queryRaw:async()=>{},mediaAsset:{
    aggregate:async()=>({_sum:{size:0},_count:0}),create:async({data}:any)=>{assets.set(data.id,{...data,status:'PENDING'});return data;}
   }}),
   mediaAsset:{
    findFirst:async({where}:any)=>{const a=assets.get(where.id);return a&&(!where.ownerId||where.ownerId===a.ownerId)&&(!where.status||where.status===a.status)?a:null;},
    update:async({where,data}:any)=>Object.assign(assets.get(where.id),data),updateMany:async()=>{},
    count:async({where}:any)=>[...assets.values()].filter(a=>where.id.in.includes(a.id)&&a.ownerId===where.ownerId&&a.status===where.status).length
   }
  };
  try{
   const file=join(dir,'sample.png');
   execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=blue:s=128x96','-frames:v','1','-threads','1','-y',file]);
   const bytes=readFileSync(file),storage=new MediaStorage(db),roles=['logo','hero','portfolio','product'] as const;
   const uploaded=[];
   for(const role of roles){
    const result=await storage.uploadSmall('merchant-a','image/png',bytes);
    uploaded.push({id:result.id,role,alt:'Synthetic '+role});
    expect(assets.get(result.id).status).toBe('READY');
    expect(objects.has('incoming/'+result.id)).toBe(false);
    const url=await storage.publicUrl(result.id);
    expect(Buffer.from(await (await fetch(url)).arrayBuffer())).toEqual(bytes);
    await expect(storage.complete('merchant-b',result.id)).rejects.toThrow('Upload not found');
   }
   const checked=parseMerchantContent({facts:'Synthetic test details',assets:uploaded});
   await expect(assertOwnedMedia(db,'merchant-a',uploaded.map(a=>'/api/v1/uploads/media/'+a.id))).resolves.toBeUndefined();
   await expect(assertOwnedMedia(db,'merchant-b',uploaded.map(a=>'/api/v1/uploads/media/'+a.id))).rejects.toThrow('another account');
   const model:any={language:'en',pages:[{id:'home',sections:[{type:'hero'}]},{id:'about',sections:[{type:'about'}]}]};
   applyMerchantAssets(model,checked.assets);
   expect(model.logo).toContain(uploaded[0].id);
   expect(model.pages[0].sections[0].image).toContain(uploaded[1].id);
   expect(model.pages[1].sections[1].media).toHaveLength(2);
  } finally {
   process.env=original; await new Promise<void>(resolve=>server.close(()=>resolve()));rmSync(dir,{recursive:true,force:true});
  }
 },60000);
});
