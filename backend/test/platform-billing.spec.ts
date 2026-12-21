import { createHmac } from 'node:crypto';
import { PlatformBillingController, PlatformBillingWebhook, PLATFORM_PRICES, verifyPlatformSignature } from '../src/platform-billing';

describe('platform billing', () => {
  const saved = {...process.env};
  const fetchOriginal = global.fetch;
  beforeEach(() => {
    Object.assign(process.env,{CYB_PLATFORM_BILLING_ENABLED:'true',CYB_PLATFORM_BILLING_MODE:'test',
      CYB_PLATFORM_STRIPE_SECRET_KEY:'sk_test_fixture',CYB_PLATFORM_STRIPE_WEBHOOK_SECRET:'whsec_fixture',
      PUBLIC_APP_URL:'http://127.0.0.1:4173'});
    global.fetch=jest.fn() as any;
  });
  afterEach(() => { process.env={...saved};global.fetch=fetchOriginal; });
  it('uses the approved fixed prices and rejects invalid webhook signatures', () => {
    expect(PLATFORM_PRICES).toEqual({MONTHLY:2000,ONE_TIME:24600});
    const raw=Buffer.from('{"id":"evt_test"}'), t=String(Math.floor(Date.now()/1000));
    const sig=createHmac('sha256','whsec_fixture').update(t+'.').update(raw).digest('hex');
    expect(verifyPlatformSignature(raw,'t='+t+',v1='+sig,'whsec_fixture')).toBe(true);
    expect(verifyPlatformSignature(Buffer.from('{}'),'t='+t+',v1='+sig,'whsec_fixture')).toBe(false);
    expect(verifyPlatformSignature(raw,'t='+t+',v1='+sig,'wrong')).toBe(false);
    expect(verifyPlatformSignature(raw,'t='+t+',v1='+sig,'whsec_fixture',Date.now()+301000)).toBe(false);
  });
  it('requires consent and never calls a provider when disabled', async () => {
    const controller=new PlatformBillingController({} as any);
    await expect(controller.checkout({user:{id:'a'}} as any,{plan:'MONTHLY',consent:false,requestId:'x'} as any)).rejects.toThrow('consent');
    process.env.CYB_PLATFORM_BILLING_ENABLED='false';
    await expect(controller.checkout({user:{id:'a'}} as any,{plan:'MONTHLY',consent:true,requestId:'x'} as any)).rejects.toThrow('unavailable');
    expect(global.fetch).not.toHaveBeenCalled();
  });
  it('keeps monthly checkout unavailable during the shared free launch window', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-21T12:00:00Z'));
    try {
      Object.assign(process.env,{CYB_ACCESS_MODE:'LAUNCH',CYB_LAUNCH_START:'2026-12-01T00:00:00+04:00',
        CYB_LAUNCH_END:'2027-01-01T00:00:00+04:00'});
      const tx={$queryRaw:jest.fn(),subscription:{findUnique:jest.fn().mockResolvedValue(null)}};
      const db={$transaction:jest.fn(async fn=>fn(tx))};
      await expect(new PlatformBillingController(db as any).checkout({user:{id:'owner'}} as any,
        {plan:'MONTHLY',consent:true,requestId:'test-id'} as any)).rejects.toThrow('free launch access');
      expect(global.fetch).not.toHaveBeenCalled();
    } finally { jest.useRealTimers(); }
  });
  it('creates a test checkout with server-owned price and an idempotency key', async () => {
    const tx={$queryRaw:jest.fn(),subscription:{findUnique:jest.fn().mockResolvedValue(null)},
      paymentReference:{findFirst:jest.fn().mockResolvedValue(null),upsert:jest.fn()},
      platformSubscriptionBinding:{findUnique:jest.fn().mockResolvedValue(null)}};
    const db={$transaction:jest.fn(async fn=>fn(tx))};
    (global.fetch as jest.Mock).mockResolvedValue({ok:true,json:async()=>({id:'cs_test_123',url:'https://checkout.stripe.com/test'})});
    const result=await new PlatformBillingController(db as any).checkout({user:{id:'owner',email:'owner@example.test'}} as any,
      {plan:'MONTHLY',consent:true,requestId:'test-id'} as any);
    expect(result.url).toContain('checkout.stripe.com');
    const call=(global.fetch as jest.Mock).mock.calls[0][1];
    expect(new URLSearchParams(call.body).get('line_items[0][price_data][unit_amount]')).toBe('2000');
    expect(new URLSearchParams(call.body).get('mode')).toBe('subscription');
    expect(call.headers['Idempotency-Key']).toMatch(/^cyb-checkout-/);
    expect(tx.paymentReference.upsert).toHaveBeenCalled();
  });
  it('rejects unsigned webhooks before accessing storage', async () => {
    await expect(new PlatformBillingWebhook({} as any).receive({body:Buffer.from('{}'),headers:{}} as any)).rejects.toThrow('signature');
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe('verified platform settlement',()=>{
  const saved={...process.env}, original=global.fetch;
  afterEach(()=>{process.env={...saved};global.fetch=original;});
  it('reconciles a signed checkout once and preserves an existing lifetime grant',async()=>{
    Object.assign(process.env,{CYB_PLATFORM_BILLING_ENABLED:'true',CYB_PLATFORM_BILLING_MODE:'test',
      CYB_PLATFORM_STRIPE_SECRET_KEY:'sk_test_fixture',CYB_PLATFORM_STRIPE_WEBHOOK_SECRET:'whsec_fixture',
      PUBLIC_APP_URL:'http://127.0.0.1:4173'});
    const events=new Set<string>();
    const tx:any={
      $queryRaw:jest.fn(),
      platformBillingEvent:{findUnique:jest.fn(async ({where})=>events.has(where.id)),
        create:jest.fn(async ({data})=>{events.add(data.id);})},
      subscription:{findUnique:jest.fn().mockResolvedValue({status:'ACTIVE',billingType:'ONE_TIME'}),upsert:jest.fn()},
      platformSubscriptionBinding:{upsert:jest.fn()},paymentReference:{update:jest.fn()}
    };
    const db:any={
      platformBillingEvent:tx.platformBillingEvent,
      paymentReference:{findUnique:jest.fn().mockResolvedValue({id:'pay',userId:'owner',provider:'stripe-platform',metadata:{plan:'MONTHLY'}})},
      $transaction:jest.fn(async fn=>fn(tx))
    };
    global.fetch=jest.fn()
      .mockResolvedValueOnce({ok:true,json:async()=>({id:'cs_test_1',livemode:false,payment_status:'paid',
        currency:'usd',amount_total:2000,client_reference_id:'owner',customer:'cus_1',subscription:'sub_1',
        mode:'subscription',metadata:{userId:'owner',plan:'MONTHLY',intent:'CYB_PLATFORM_V2'}})})
      .mockResolvedValueOnce({ok:true,json:async()=>({id:'sub_1',status:'active',customer:'cus_1',
        current_period_end:Math.floor(Date.now()/1000)+86400,metadata:{userId:'owner',intent:'CYB_PLATFORM_V2'}})}) as any;
    const body=Buffer.from(JSON.stringify({id:'evt_1',livemode:false,type:'checkout.session.completed',data:{object:{id:'cs_test_1'}}}));
    const timestamp=String(Math.floor(Date.now()/1000));
    const signature=createHmac('sha256','whsec_fixture').update(timestamp+'.').update(body).digest('hex');
    const req={body,headers:{'stripe-signature':'t='+timestamp+',v1='+signature}} as any;
    const webhook=new PlatformBillingWebhook(db);
    await expect(webhook.receive(req)).resolves.toEqual({received:true});
    await expect(webhook.receive(req)).resolves.toEqual({received:true});
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(tx.subscription.upsert).not.toHaveBeenCalled();
    expect(tx.platformBillingEvent.create).toHaveBeenCalledTimes(1);
  });
});
