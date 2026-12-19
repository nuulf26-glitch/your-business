// Run against a disposable, migrated loopback DB only. Supply the compiled release dist.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {randomUUID} = require('node:crypto');
const {PrismaClient} = require('@prisma/client');
const argon = require('argon2');
const base = 'https://getcyb.fit';
const url = new URL(process.env.DATABASE_URL);
assert.equal(url.hostname,'127.0.0.1');
assert.equal(url.pathname,'/cyb_rollback');
assert.equal(process.env.NODE_ENV,'production');
for (const key of ['SMTP_HOST','SMTP_USER','SMTP_PASSWORD','OPENAI_API_KEY','STRIPE_SECRET_KEY']) assert.ok(!process.env[key]);
const db = new PrismaClient();
const apps = [];
let reset;
async function server(dist) {
  const app = await require(resolve(dist,'main.js')).createApp();
  apps.push(app);
  app.get(require(resolve(dist,'mail.js')).MailService).sendAccountLink = async (_, token, kind) => {
    assert.equal(kind,'reset');
    reset = token;
  };
  await app.listen(0,'127.0.0.1');
  const endpoint = await app.getUrl();
  return async (path, body, cookie, status) => {
    const response = await fetch(endpoint+'/api/v1/'+path,{
      method:body?'POST':'GET',body:body && JSON.stringify(body),
      headers:{Origin:base,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})}
    });
    assert.equal(response.status,status ?? (body?201:200),path+' returned '+response.status);
    return {data:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]};
  };
}
async function run() {
  const verify = require('../dist/rollback-schema').verifyRollbackSchema;
  await verify(db);
  const release = await server(process.argv[2]);
  const rollback = await server(resolve(__dirname,'../dist'));
  const password=randomUUID(), email=randomUUID()+'@example.test', passwordHash=await argon.hash(password);
  const owner=await db.user.create({data:{email,passwordHash,emailVerifiedAt:new Date()}});
  const unverified=await db.user.create({data:{email:randomUUID()+'@example.test',passwordHash}});
  const shop=await db.business.create({data:{ownerId:owner.id,slug:randomUUID(),name:'Fixture',website:{create:{published:{brandName:'Fixture'}}}}});
  const product=await db.product.create({data:{businessId:shop.id,name:'Item',data:{sellingPrice:10,stock:4}}});
  const denied=await rollback('auth/login',{email:unverified.email,password});
  assert.equal(denied.cookie,undefined);
  assert.equal(denied.data.emailVerified,false);
  assert.equal(await db.session.count({where:{userId:unverified.id}}),0);
  const login=await release('auth/login',{email,password});
  assert.ok(login.cookie);
  assert.equal((await rollback('auth/me',null,login.cookie)).data.id,owner.id);
  const other=await rollback('auth/login',{email,password});
  assert.equal((await release('auth/me',null,other.cookie)).data.id,owner.id);
  console.log('PASS verified sessions in both directions and unverified login denial');
  await rollback('websites/publish',{model:{brandName:'Fixture',sections:[]}},login.cookie,403);
  await rollback('websites/ai/design',{},login.cookie,503);
  const order={idempotencyKey:randomUUID(),customerActionToken:randomUUID(),data:{
    storeUrl:shop.slug,customerName:'A Customer',email:'customer@example.test',items:[{productId:product.id,quantity:1}]}};
  const first=await release('public/orders',order);
  const second=await rollback('public/orders',order);
  assert.ok(first.data.id);
  assert.equal(first.data.id,second.data.id);
  assert.equal(await db.order.count({where:{businessId:shop.id}}),1);
  assert.equal((await db.product.findUnique({where:{id:product.id}})).data.stock,3);
  console.log('PASS publishing denial, AI unavailable, checkout replay and single inventory decrement');
  await rollback('auth/forgot-password',{email});
  assert.ok(reset);
  const change={token:reset,password:randomUUID()};
  await rollback('auth/reset-password',change);
  await rollback('auth/reset-password',change,undefined,400);
  await release('auth/me',null,login.cookie,401);
  await rollback('auth/me',null,other.cookie,401);
  await rollback('auth/login',{email,password},undefined,400);
  assert.ok((await rollback('auth/login',{email,password:change.password})).cookie);
  console.log('PASS reset, replay rejection, revocation, old password rejection and new login');
  await verify(db);
}
run().finally(async()=>{for(const app of apps)await app.close();await db.$disconnect()});
