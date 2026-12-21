const assert=require('node:assert/strict');
const {randomUUID,createHmac}=require('node:crypto');
// Runs only against the guarded, disposable QA server. All identities and payments are synthetic.
exports.run=async({access,fetch:request})=>{
  const base='http://127.0.0.1:'+String(process.env.PORT||3001);
  const basic='Basic '+Buffer.from('qa:'+access).toString('base64');
  const prefix='qa-'+randomUUID(),password=randomUUID()+randomUUID();
  const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
  const argon2=require('../../backend/node_modules/argon2');
  const db=new PrismaClient(), cookies={};
  const checks=[];
  async function api(path,method='GET',body,actor,extra={}) {
    const response=await request(base+'/api/v1'+path,{method,headers:{
      Authorization:basic,Origin:process.env.FRONTEND_ORIGIN,'Content-Type':'application/json',
      ...(actor&&cookies[actor]?{Cookie:cookies[actor]}:{}),...extra
    },...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})});
    const text=await response.text();
    if(!response.ok) throw Error(method+' '+path+' failed with '+response.status);
    if(actor&&response.headers.get('set-cookie'))cookies[actor]=response.headers.get('set-cookie').split(';')[0];
    return text?JSON.parse(text):null;
  }
  try{
    const hash=await argon2.hash(password);
    for(const role of ['monthly','lifetime']){
      await db.user.create({data:{email:prefix+'-'+role+'@example.test',fullName:'Synthetic '+role,
        passwordHash:hash,role:'OWNER',emailVerifiedAt:new Date(),
        businesses:{create:{name:'Synthetic QA '+role,slug:prefix+'-'+role,category:'jewelry',website:{create:{draft:{}}}}}}});
      await api('/auth/login','POST',{email:prefix+'-'+role+'@example.test',password},role);
      assert(cookies[role]);
      const plan=role==='monthly'?'MONTHLY':'ONE_TIME';
      const checkout=await api('/platform-billing/checkout','POST',{plan,consent:true,requestId:randomUUID()},role);
      const id=checkout.url.split('/').pop();
      const event=JSON.stringify({id:'evt_'+randomUUID(),livemode:false,type:'checkout.session.completed',data:{object:{id}}});
      const t=String(Math.floor(Date.now()/1000)),sig=createHmac('sha256','whsec_fixture').update(t+'.').update(event).digest('hex');
      await api('/platform-billing/webhook','POST',event,null,{'stripe-signature':'t='+t+',v1='+sig});
      await api('/platform-billing/webhook','POST',event,null,{'stripe-signature':'t='+t+',v1='+sig});
      const user=await db.user.findUnique({where:{email:prefix+'-'+role+'@example.test'},include:{subscriptions:true}});
      assert.equal(user.subscriptions[0].billingType,plan);
      assert.equal(user.subscriptions[0].status,'ACTIVE');
    }
    checks.push('mock billing monthly and lifetime, signed webhook replay');
    const slug=prefix+'-monthly';
    const generated=await api('/websites/ai/design','POST',{mode:'builder',businessName:'Synthetic QA jewelry',prompt:'Bespoke gold jewelry studio',requestId:randomUUID()},'monthly');
    assert(generated.model.pages.find(p=>p.id==='journey').sections.length>=2);
    assert.equal(generated.model.pages[0].sections.find(s=>s.type==='about').title,'Meet the studio');
    const edited=await api('/websites/ai/design','POST',{mode:'modify',prompt:'Change primary color to navy',model:generated.model,requestId:randomUUID()},'monthly');
    assert.equal(edited.model.primaryColor,'#243b53');
    await api('/websites/draft','PUT',{model:edited.model},'monthly');
    const reopened=await api('/websites/draft','GET',undefined,'monthly');
    assert.equal(reopened.draft.primaryColor,'#243b53');
    await api('/websites/publish','POST',{model:edited.model},'monthly');
    assert.equal((await api('/websites/public/'+slug)).published,true);
    await api('/websites/publish','POST',{model:generated.model},'monthly');
    assert.equal((await api('/websites/public/'+slug)).website.primaryColor,generated.model.primaryColor);
    checks.push('mock generation, conversational edit, save, reopen, publish and republish');
    // Exercise real session guards and database ownership on the isolated QA API.
    // Storage is deliberately disabled here. The READY row is synthetic.
    const owner=await db.user.findUnique({where:{email:prefix+'-monthly@example.test'}});
    const mediaId=randomUUID(), mediaUrl='/api/v1/uploads/media/'+mediaId;
    await db.mediaAsset.create({data:{id:mediaId,ownerId:owner.id,contentType:'image/png',size:1,
      checksum:Buffer.alloc(32).toString('base64'),objectKey:'media/'+owner.id+'/'+mediaId,
      status:'READY',expiresAt:new Date(Date.now()+60000)}});
    try {
      const headers=actor=>({Authorization:basic,Origin:process.env.FRONTEND_ORIGIN,'Content-Type':'application/json',
        ...(actor?{Cookie:cookies[actor]}:{})});
      const input=JSON.stringify({contentType:'image/png',size:1,checksum:Buffer.alloc(32).toString('base64')});
      const unauth=await request(base+'/api/v1/uploads/authorize',{method:'POST',headers:headers(),body:input});
      assert.equal(unauth.status,401);
      const disabled=await request(base+'/api/v1/uploads/authorize',{method:'POST',headers:headers('monthly'),body:input});
      assert.equal(disabled.status,503);
      const denied=await request(base+'/api/v1/uploads/complete/'+mediaId,{method:'POST',headers:headers('lifetime')});
      assert.equal(denied.status,404);
      const own=await api('/uploads/complete/'+mediaId,'POST',undefined,'monthly');
      assert.equal(own.publicUrl,mediaUrl);
      const attached=JSON.parse(JSON.stringify(generated.model));
      attached.pages[0].sections[0].image=mediaUrl;
      const foreign=await request(base+'/api/v1/websites/draft',{method:'PUT',headers:headers('lifetime'),
        body:JSON.stringify({model:attached})});
      assert.equal(foreign.status,400);
      await api('/websites/draft','PUT',{model:attached},'monthly');
      const foreignGeneration=await request(base+'/api/v1/websites/ai/design',{method:'POST',headers:headers('lifetime'),
        body:JSON.stringify({mode:'builder',builderEngine:'flexible',businessName:'Synthetic other',prompt:'Jewelry commission studio',
          merchantContent:{facts:'',assets:[{id:mediaId,role:'hero',alt:'Owned image'}]}})});
      assert.equal(foreignGeneration.status,400);
      const signatures=new Set();
      for(const brief of ['Sculptural jewelry commissions','Fashion evening clothing','Restaurant dining menu','Software technology workflow']){
        const result=await api('/websites/ai/design','POST',{mode:'builder',builderEngine:'flexible',
          businessName:'Synthetic QA '+brief,prompt:brief,requestId:randomUUID(),
          merchantContent:{facts:'',assets:[{id:mediaId,role:'hero',alt:'Synthetic owner image'}]}},'monthly');
        const model=result.model;
        assert.equal(model.layoutSystem,'flex-grid-v1');
        assert.equal(model.pages[0].sections[0].image,mediaUrl);
        signatures.add(JSON.stringify(model.pages[0].sections.map(s=>[s.type,s.children?.map(c=>c.type)])));
        if(brief.startsWith('Software')){
          const changed=await api('/websites/ai/design','POST',{mode:'modify',prompt:'Change the selected layout gap',model,requestId:randomUUID()},'monthly');
          const group=changed.model.pages[0].sections.find(s=>s.layoutSpec);
          assert.equal(group.layoutSpec.gap,'tight');
          await api('/websites/draft','PUT',{model:changed.model},'monthly');
          assert.deepEqual((await api('/websites/draft','GET',undefined,'monthly')).draft.pages,changed.model.pages);
          await api('/websites/publish','POST',{model:changed.model},'monthly');
          const published=(await api('/websites/public/'+slug)).website;
          assert.deepEqual(published.pages,changed.model.pages);
          assert.equal(published.layoutSystem,'flex-grid-v1');
          await api('/websites/publish','POST',{model},'monthly');
          assert.deepEqual((await api('/websites/public/'+slug)).website.pages,model.pages);
        }
      }
      assert(signatures.size>=3);
      await api('/websites/draft','PUT',{model:edited.model},'monthly');
      checks.push('flexible mock generation across four briefs, nested AI edit, save/reopen, publish/republish and foreign asset denial');
      checks.push('authenticated upload guard, database media ownership and cross-merchant attachment denial');
    } finally {await db.mediaAsset.deleteMany({where:{id:mediaId,ownerId:owner.id}});}

    const product=await api('/products','POST',{data:{name:'Synthetic ring',sellingPrice:18,status:'active',stock:4}},'monthly');
    const orderPayload={idempotencyKey:randomUUID().replaceAll('-',''),customerActionToken:randomUUID().replaceAll('-',''),
      data:{storeUrl:slug,customerName:'Synthetic visitor',email:'visitor@example.test',items:[{id:product.id,quantity:1}]}};
    const order=await api('/public/orders','POST',orderPayload);
    assert.equal((await api('/public/orders','POST',orderPayload)).id,order.id);
    await api('/public/orders/'+order.id+'/cash-on-delivery','POST',{token:order.cashOnDeliveryToken});
    await api('/orders/'+order.id+'/payment','PATCH',{data:{status:'paid'}},'monthly');
    const stored=await api('/orders/'+order.id,'GET',undefined,'monthly');
    assert.equal(stored.paymentStatus,'Paid');
    const other=await request(base+'/api/v1/orders/'+order.id,{headers:{Authorization:basic,Cookie:cookies.lifetime}});
    assert.equal(other.status,404);
    checks.push('server-priced checkout, idempotency, manual confirmation and merchant isolation');
    const hours=Object.fromEntries(Array.from({length:7},(_,i)=>[i,{open:'09:00',close:'17:00'}]));
    await api('/businesses/mine/catalog','PUT',{data:{businessCategory:'services',timeZone:'Asia/Dubai',hours,closures:[],
      services:[{id:'consult',name:'Synthetic consultation',duration:30,price:0,active:true}],
      staff:[{id:'staff',name:'Synthetic staff',active:true,serviceIds:['consult']}]}},'monthly');
    const date=new Date(Date.now()+14*864e5).toISOString().slice(0,10);
    const slots=await api('/public/bookings/options','POST',{data:{storeUrl:slug,date,serviceId:'consult',kind:'appointment'}});
    assert(slots.length);
    const booking=await api('/public/bookings','POST',{data:{storeUrl:slug,name:'Synthetic visitor',email:'booking@example.test',start:slots[0].start,serviceId:'consult',kind:'appointment'}});
    assert.equal(booking.status,'confirmed');
    await api('/businesses/mine/records/'+booking.id+'?type=bookings','PATCH',{status:'cancelled'},'monthly');
    checks.push('public availability, booking and cancellation');
    return {passed:true,checks};
  }finally{
    const users=await db.user.findMany({where:{email:{in:['monthly','lifetime'].map(role=>prefix+'-'+role+'@example.test')}},select:{id:true}});
    // Keep synthetic records for inspection in isolated staging.
    await db.$disconnect();
  }
};
