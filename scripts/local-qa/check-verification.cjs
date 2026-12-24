// Exercise real local signup, private inbox delivery and confirmation.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const dir=path.resolve(__dirname,'../../.local-qa'),base='http://127.0.0.1:4174';
(async()=>{
 const email='verification-'+crypto.randomBytes(8).toString('hex')+'@example.test';
 const password=crypto.randomBytes(24).toString('base64url');
 async function post(endpoint,body){
  const response=await fetch(base+'/api/v1/auth/'+endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  if(!response.ok)throw Error('Local auth request failed: '+response.status);
  return response;
 }
 const signup=await (await post('signup',{email,password,fullName:'Local Verification',businessName:'Local Verification Store',acceptedTerms:true})).json();
 if(!signup.verificationSent)throw Error('Local delivery failed');
 const inbox=path.join(dir,'inbox');
 const messages=fs.readdirSync(inbox).map(file=>JSON.parse(fs.readFileSync(path.join(inbox,file),'utf8')));
 const message=messages.find(m=>m.to===email&&m.type==='verify');
 if(!message)throw Error('Local message missing');
 const token=new URL(message.url).searchParams.get('token');
 const verified=await (await post('verify-email',{token})).json();
 if(!verified.emailVerified)throw Error('Verification failed');
 const login=await post('login',{email,password});
 if(!login.headers.get('set-cookie'))throw Error('Session cookie missing');
 console.log('Local signup, private email delivery, verification and login passed.');
})().catch(()=>{console.error('Local verification check failed.');process.exitCode=1;});
