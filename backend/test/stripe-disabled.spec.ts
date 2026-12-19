import { createHash } from 'node:crypto';
import { MerchantPaymentSettingsController, PublicMerchantPaymentController, StripeGatewayAdapter, StripeMerchantWebhookController } from '../src/merchant-payments';
import { PlatformRefundController } from '../src/platform-refund';
import { OrderController, StripeController, StripeWebhookController } from '../src/routes';

describe('Stripe launch hold', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;
  const token = 'customer-action-token-for-disabled-checks';
  const req:any = {user:{id:'owner'}, get:()=>'', query:{token}, params:{id:'order'}};
  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_live_fixture';
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_fixture';
    process.env.PUBLIC_APP_URL = 'https://getcyb.fit';
    global.fetch = jest.fn();
  });
  afterEach(() => {
    const requests = global.fetch;
    global.fetch = originalFetch;
    process.env = { ...originalEnv };
    expect(requests).not.toHaveBeenCalled();
  });

  it('shows COD and manual options without exposing Stripe even for a previously connected merchant', async () => {
    const business = {id:'shop'};
    const stripe = {status:'connected',data:{provider:'stripe',mode:'test',country:'AE',connectionVerifiedAt:'2026-01-01'}};
    const db:any = {
      business:{findFirst:async()=>business,findUnique:async()=>business},
      businessRecord:{findFirst:jest.fn(async({where}:any)=>where.legacyFirebasePath || where.data?.equals==='stripe'
        ? stripe : where.status==='active' ? {data:{bankTransfer:{enabled:true,bankName:'Bank'}}} : null),findMany:async()=>[]},
      order:{findUnique:async()=>({businessId:'shop',currency:'AED',data:{customerActionTokenHash:createHash('sha256').update(token).digest('hex')}})}
    };
    const settings=await new MerchantPaymentSettingsController(db).list(req);
    expect(settings.commissionPercent).toBe(0);
    expect(settings.providers.find(p=>p.id==='stripe')).toMatchObject({enabled:false,status:'disabled',liveEnabled:false,methods:[]});
    const { methods }=await new PublicMerchantPaymentController(db).methods(req,'order');
    expect(methods.map(method=>method.id)).toEqual(['cash_on_delivery','bank_transfer']);
  });

  it('refuses platform checkout, webhooks and merchant operations before any writes or network activity', async () => {
    const db:any = {};
    const platform = new StripeController(db);
    const merchant = new MerchantPaymentSettingsController(db);
    const customer = new PublicMerchantPaymentController(db);
    const dto:any = {};
    for (const call of [
      ()=>platform.stagingStatus(), ()=>platform.createCheckoutSession(req),
      ()=>platform.confirmCheckout(req,{sessionId:'cs_fixture'}),
      ()=>new StripeWebhookController(db).receive(req),
      ()=>merchant.connectStripe(req,dto), ()=>merchant.disconnectStripe(req),
      ()=>merchant.verifyStripeCredentials(req), ()=>merchant.refundStripe(req,'order',dto),
      ()=>customer.startStripe(req,'order',dto), ()=>customer.verifyStripe(req,'order',dto),
      ()=>new StripeMerchantWebhookController(db).webhook(req,'signature'),
      ()=>new StripeGatewayAdapter().request('/account','rk_test_fixture'),
    ]) await expect(call()).rejects.toMatchObject({status:503,message:'Stripe is disabled.'});
  });

  it('refuses Stripe refunds and cancellation of pending Stripe intents without changing order state', async () => {
    const db:any = {
      paymentReference:{findMany:async()=>[{provider:'stripe',status:'COMPLETED',metadata:{intent:'PLATFORM_ACCESS'}}]},
      business:{findFirst:async()=>({id:'shop'})},
      businessRecord:{findFirst:async()=>({status:'requires_action',data:{provider:'stripe',stripePaymentIntentId:'pi_fixture'}})}
    };
    await expect(new PlatformRefundController(db).refund(req)).rejects.toThrow('Stripe is disabled.');
    await expect(new OrderController(db).updateStatus(req,{status:'cancelled'} as any)).rejects.toThrow('Stripe is disabled.');
  });
});
