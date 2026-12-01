import { randomBytes, createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const base=process.env.CYB_MEDIA_TEST_API_URL||'https://getcyb-staging-api.onrender.com';
if(new URL(base).origin!=='https://getcyb-staging-api.onrender.com')throw Error('Only the confirmed isolated staging API is allowed.');
const origin='https://getcyb-staging-web.onrender.com',evidence=[];
const sessionCookie=(process.env.CYB_MEDIA_TEST_SESSION_COOKIE||'').split(';',1)[0].trim();
if(!/^getcyb_session=[A-Za-z0-9_-]+$/.test(sessionCookie))throw Error('Set CYB_MEDIA_TEST_SESSION_COOKIE to an authenticated staging getcyb_session cookie.');
async function call(path,method='GET',body){
 const result=await fetch(`${base}/api/v1${path}`,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:sessionCookie},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
 const data=await result.json().catch(()=>({}));
 evidence.push({path,method,status:result.status});return {status:result.status,data};
}
const status=await call('/uploads/status');
if(!status.data.configured){
 const checksum=Buffer.alloc(32).toString('base64');
 const blocked=await call('/uploads/authorize','POST',{contentType:'image/png',size:100,checksum});
 if(blocked.status!==503)throw Error(`Expected actionable storage 503, got ${blocked.status}.`);
 const tooLarge=await call('/uploads/authorize','POST',{contentType:'video/mp4',size:250*1024*1024+1,checksum});
 if(tooLarge.status!==400)throw Error('Video size boundary was not enforced.');
 const unsupported=await call('/uploads/authorize','POST',{contentType:'video/quicktime',size:100,checksum});
 if(unsupported.status!==400)throw Error('Unsupported formats were accepted.');
 console.log(JSON.stringify({result:'BLOCKED',reason:'Dedicated S3 staging bucket/credentials are not configured.',evidence},null,2));process.exitCode=2;}
else{
 const dir=mkdtempSync(join(tmpdir(),'cyb-storage-'));
 try{
  const media=[];
  for(const [ext,type,codec] of [['jpg','image/jpeg','mjpeg'],['png','image/png','png'],['webp','image/webp','libwebp'],['mp4','video/mp4','libx264'],['webm','video/webm','libvpx-vp9']]){
   const file=join(dir,`fixture.${ext}`),video=type.startsWith('video/');
   execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=blue:s=128x96:d=1','-c:v',codec,...(video?['-pix_fmt','yuv420p']:['-frames:v','1']),'-threads','1','-y',file]);
   const bytes=readFileSync(file),checksum=createHash('sha256').update(bytes).digest('base64');
   const auth=await call('/uploads/authorize','POST',{contentType:type,size:bytes.length,checksum});
   if(auth.status!==201)throw Error(`Authorize failed (${type}, HTTP ${auth.status}).`);
   const put=await fetch(auth.data.uploadUrl,{method:'PUT',headers:auth.data.headers,body:bytes});evidence.push({operation:'direct S3 PUT',type,status:put.status});if(!put.ok)throw Error(`S3 PUT failed (HTTP ${put.status}).`);
   const complete=await call(`/uploads/complete/${auth.data.id}`,'POST',{});if(complete.status!==201)throw Error(`Verification failed (${type}, HTTP ${complete.status}).`);
   const read=await fetch(`${base}${complete.data.publicUrl}`);const saved=Buffer.from(await read.arrayBuffer());
   if(!read.ok||!saved.equals(bytes))throw Error('Stored bytes did not match the original.');
   evidence.push({operation:'real object read/integrity',type,status:read.status,bytes:bytes.length});
   if(video){const range=await fetch(`${base}${complete.data.publicUrl}`,{headers:{Range:'bytes=0-63'}});if(range.status!==206)throw Error('Video range playback is unavailable.');evidence.push({operation:'video byte range',type,status:range.status});}
   media.push({id:auth.data.id,type:video?'video':'image',url:`${base}${complete.data.publicUrl}`,width:70,height:240,fit:'contain'});
  }
  console.log(JSON.stringify({result:'MEDIA_UPLOADS_PASSED',evidence},null,2));
 }catch(error){console.log(JSON.stringify({result:'FAILED',message:error.message,evidence},null,2));process.exitCode=1;}finally{rmSync(dir,{recursive:true,force:true});}
}
