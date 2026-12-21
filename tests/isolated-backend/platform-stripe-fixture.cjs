// Local test-only Stripe protocol fixture. Never forwards provider requests.
const { randomUUID } = require('node:crypto');
const db = new URL(process.env.DATABASE_URL || 'postgresql://invalid');
if(process.env.NODE_ENV!=='test' || db.hostname!=='127.0.0.1' || db.pathname!=='/cyb_e2e' ||
   process.env.CYB_PLATFORM_BILLING_MODE!=='test' || process.env.CYB_PLATFORM_STRIPE_SECRET_KEY!=='sk_test_fixture')
  throw Error('Stripe fixture requires the disposable local test environment.');
const original=global.fetch;
const sessions=new Map(), subscriptions=new Map();
const json=body=>new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}});
global.fetch=async (url,options={})=>{
  const target=new URL(String(url));
  if(target.origin!=='https://api.stripe.com') return original(url,options);
  if(target.pathname==='/v1/checkout/sessions' && options.method==='POST') {
    const form=new URLSearchParams(options.body);
    const id='cs_test_'+randomUUID().replaceAll('-',''), customer='cus_'+randomUUID().replaceAll('-','');
    const userId=form.get('metadata[userId]'), plan=form.get('metadata[plan]');
    const subscription=plan==='MONTHLY'?'sub_'+randomUUID().replaceAll('-',''):null;
    const session={id,url:'https://checkout.stripe.com/c/pay/'+id,livemode:false,mode:form.get('mode'),
      payment_status:'paid',currency:'usd',amount_total:Number(form.get('line_items[0][price_data][unit_amount]')),
      client_reference_id:form.get('client_reference_id'),customer,subscription,
      metadata:{userId,plan,intent:form.get('metadata[intent]')}};
    sessions.set(id,session);
    if(subscription) subscriptions.set(subscription,{id:subscription,customer,status:'active',
      current_period_end:Math.floor(Date.now()/1000)+30*86400,metadata:{userId,intent:'CYB_PLATFORM_V2'}});
    return json(session);
  }
  const session=target.pathname.match(/^\/v1\/checkout\/sessions\/(cs_test_[a-zA-Z0-9_]+)$/);
  const sub=target.pathname.match(/^\/v1\/subscriptions\/(sub_[a-zA-Z0-9_]+)$/);
  if(session && sessions.has(session[1])) return json(sessions.get(session[1]));
  if(sub && subscriptions.has(sub[1])) return json(subscriptions.get(sub[1]));
  throw Error('Unexpected Stripe fixture request');
};
