import { BadRequestException, Body, Controller, ForbiddenException, Get, Post, Req, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { IsBoolean, IsIn, IsUUID } from 'class-validator';
import { Request } from 'express';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { DbService } from './database';
import { SessionGuard } from './session';
import { cancelRenewal } from './billing';
import { access } from './subscriptions';
import { platformQaScope, assertPlatformQaUser } from './staging-platform-billing-qa';

export const PLATFORM_PRICES = { MONTHLY: 2000, ONE_TIME: 24600 } as const;
type Plan = keyof typeof PLATFORM_PRICES;
const hash = (s:string) => createHash('sha256').update(s).digest('hex');

function config() {
  const key=process.env.CYB_PLATFORM_STRIPE_SECRET_KEY?.trim()||'';
  const mode=process.env.CYB_PLATFORM_BILLING_MODE;
  const secret=process.env.CYB_PLATFORM_STRIPE_WEBHOOK_SECRET?.trim()||'';
  let origin='';
  try { origin=new URL(process.env.PUBLIC_APP_URL||'').origin; } catch { /* invalid */ }
  const local=origin.startsWith('http://127.0.0.1:')||origin.startsWith('http://localhost:');
  if(process.env.CYB_PLATFORM_BILLING_ENABLED!=='true'||!['test','live'].includes(mode||'')||
    !key.startsWith('sk_'+mode+'_')||!secret||!origin||(!local&&!origin.startsWith('https://'))||
    (mode==='live'&&origin!=='https://getcyb.fit'))
    throw new ServiceUnavailableException('Platform billing is unavailable. No payment was started.');
  return {key,mode,secret,origin,qaEmail:platformQaScope(origin,mode)};
}
async function stripe(path:string, form?:URLSearchParams, idempotency?:string) {
  const {key}=config();
  let response:globalThis.Response;
  try {
    response=await fetch('https://api.stripe.com/v1'+path,{
      method:form?'POST':'GET',
      headers:{Authorization:'Bearer '+key,...(form?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(idempotency?{'Idempotency-Key':idempotency}:{})},
      ...(form?{body:form.toString()}:{}),signal:AbortSignal.timeout(20000)
    });
  } catch { throw new ServiceUnavailableException('Billing provider could not be reached. Please retry.'); }
  const data=await response.json().catch(()=>null) as any;
  if(!response.ok||!data) throw new ServiceUnavailableException('Billing provider could not complete the request.');
  return data;
}
export function verifyPlatformSignature(raw:Buffer, signature:string, secret:string, now=Date.now()) {
  const parts=signature.split(',').map(p=>p.trim().split('='));
  const ts=parts.filter(([k])=>k==='t').map(([,v])=>v);
  if(ts.length!==1||!/^\d+$/.test(ts[0])||Math.abs(now/1000-Number(ts[0]))>300) return false;
  const digest=createHmac('sha256',secret).update(ts[0]+'.').update(raw).digest();
  return parts.some(([k,v])=>k==='v1'&&/^[a-f0-9]{64}$/i.test(v||'')&&timingSafeEqual(digest,Buffer.from(v,'hex')));
}
class CheckoutInput {
  @IsIn(['MONTHLY','ONE_TIME']) plan!:Plan;
  @IsBoolean() consent!:boolean;
  @IsUUID('4') requestId!:string;
}
@Controller('platform-billing')
@UseGuards(SessionGuard)
export class PlatformBillingController {
  constructor(private db:DbService) {}
  @Get('status') async status(@Req() req:Request & {user:any}) {
    let enabled=false;
    try { config(); enabled=true; } catch { /* disabled until configured */ }
    const binding=await this.db.platformSubscriptionBinding.findUnique({where:{userId:req.user.id}});
    return {enabled,managed:!!binding?.subscriptionId};
  }
  @Post('checkout') async checkout(@Req() req:Request & {user:any}, @Body() input:CheckoutInput) {
    const cfg=config();
    assertPlatformQaUser(req.user.email,cfg.qaEmail);
    if(input.consent!==true)throw new BadRequestException('Explicit billing consent is required.');
    return this.db.$transaction(async tx=>{
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${req.user.id}), 718213)::text AS locked`;
    const current=await tx.subscription.findUnique({where:{userId:req.user.id}});
    if(input.plan==='MONTHLY'&&access(current).plan==='Free launch')
      throw new ForbiddenException('Your free launch access is active. Monthly checkout is available after it ends.');
    if(current?.status==='ACTIVE'&&current.billingType==='ONE_TIME')throw new ForbiddenException('Lifetime access is already active.');
    const pending=await tx.paymentReference.findFirst({where:{userId:req.user.id,provider:'stripe-platform',status:'PENDING'},orderBy:{createdAt:'desc'}});
    if(pending?.providerOrderId) {
      const prior=await stripe('/checkout/sessions/'+encodeURIComponent(pending.providerOrderId));
      if(prior.status==='open'&&prior.url) {
        if((pending.metadata as any)?.plan!==input.plan) throw new BadRequestException('An open checkout already exists. Finish it or wait for it to expire.');
        return {url:prior.url};
      }
      if(prior.status==='complete')throw new ServiceUnavailableException('Your payment is being confirmed. Please refresh shortly.');
      if(prior.status==='expired')await tx.paymentReference.update({where:{id:pending.id},data:{status:'EXPIRED'}});
      else throw new ServiceUnavailableException('The previous checkout is being reconciled.');
    }
    const binding=await tx.platformSubscriptionBinding.findUnique({where:{userId:req.user.id}});
    if(current?.status==='ACTIVE'&&current.billingType==='MONTHLY'&&current.currentPeriodEndsAt&&current.currentPeriodEndsAt>new Date())
      throw new ForbiddenException('Manage your current subscription before starting another checkout.');
    const form=new URLSearchParams({
      mode:input.plan==='MONTHLY'?'subscription':'payment',
      success_url:cfg.origin+'/platform-payment?checkout=returned',
      cancel_url:cfg.origin+'/platform-payment?checkout=cancelled',
      client_reference_id:req.user.id,
      'metadata[userId]':req.user.id,'metadata[plan]':input.plan,'metadata[intent]':'CYB_PLATFORM_V2',
      'line_items[0][price_data][currency]':'usd',
      'line_items[0][price_data][unit_amount]':String(PLATFORM_PRICES[input.plan]),
      'line_items[0][price_data][product_data][name]':input.plan==='MONTHLY'?'CYB Monthly':'CYB Lifetime',
      'line_items[0][quantity]':'1'
    });
    if(input.plan==='MONTHLY') {
      form.set('line_items[0][price_data][recurring][interval]','month');
      form.set('subscription_data[metadata][userId]',req.user.id);
      form.set('subscription_data[metadata][intent]','CYB_PLATFORM_V2');
    }
    if(binding) form.set('customer',binding.customerId);
    else if(req.user.email)form.set('customer_email',req.user.email);
    const session=await stripe('/checkout/sessions',form,'cyb-checkout-'+hash(req.user.id+':'+input.requestId+':'+input.plan));
    if(!session.id||!session.url)throw new ServiceUnavailableException('Checkout could not be created.');
    await tx.paymentReference.upsert({where:{providerOrderId:session.id},create:{
      provider:'stripe-platform',providerOrderId:session.id,status:'PENDING',amountCents:PLATFORM_PRICES[input.plan],
      currency:'USD',userId:req.user.id,metadata:{intent:'CYB_PLATFORM_V2',plan:input.plan,consent:true,termsVersion:'2026-10-31'}
    },update:{}});
    return {url:session.url};
    },{timeout:35000});
  }
  @Post('cancel') async cancel(@Req() req:Request & {user:any}) {
    const cfg=config();
    assertPlatformQaUser(req.user.email,cfg.qaEmail);
    const binding=await this.db.platformSubscriptionBinding.findUnique({where:{userId:req.user.id}});
    const sub=await this.db.subscription.findUnique({where:{userId:req.user.id}});
    if(!binding?.subscriptionId||sub?.billingType!=='MONTHLY'||sub.status!=='ACTIVE')
      throw new BadRequestException('No active monthly subscription was found.');
    await stripe('/subscriptions/'+encodeURIComponent(binding.subscriptionId),new URLSearchParams({cancel_at_period_end:'true'}),'cyb-cancel-'+hash(binding.subscriptionId));
    await cancelRenewal(this.db,req.user.id);
    return {cancelled:true};
  }
}

// The browser return never grants access. Stripe signs the original request bytes.
@Controller('platform-billing/webhook')
export class PlatformBillingWebhook {
  constructor(private db:DbService) {}
  @Post() async receive(@Req() req:Request) {
    const cfg=config(), signature=req.headers['stripe-signature'];
    if(!Buffer.isBuffer(req.body)||typeof signature!=='string'||!verifyPlatformSignature(req.body,signature,cfg.secret))
      throw new BadRequestException('Invalid billing signature.');
    let event:any;
    try { event=JSON.parse(req.body.toString('utf8')); } catch { throw new BadRequestException('Invalid billing event.'); }
    if(!event.id||event.livemode!==(cfg.mode==='live'))throw new BadRequestException('Invalid billing event mode.');
    if(await this.db.platformBillingEvent.findUnique({where:{id:event.id}}))return {received:true};
    if(event.type==='checkout.session.completed'||event.type==='checkout.session.async_payment_succeeded') {
      const id=event.data?.object?.id;
      if(typeof id!=='string'||!/^cs_[a-zA-Z0-9_]+$/.test(id))throw new BadRequestException('Invalid checkout.');
      const payment=await this.db.paymentReference.findUnique({where:{providerOrderId:id}});
      if(!payment||!payment.userId||payment.provider!=='stripe-platform')throw new ServiceUnavailableException('Checkout reference is not ready.');
      const userId=payment.userId;
      if(cfg.qaEmail){const user=await this.db.user.findUnique({where:{id:userId}});assertPlatformQaUser(user?.email,cfg.qaEmail);}
      const session=await stripe('/checkout/sessions/'+encodeURIComponent(id));
      const metadata=payment.metadata as any, plan=metadata?.plan as Plan;
      if(!['MONTHLY','ONE_TIME'].includes(plan)||session.id!==id||session.livemode!==(cfg.mode==='live')||
        session.payment_status!=='paid'||session.currency!=='usd'||session.amount_total!==PLATFORM_PRICES[plan]||
        session.client_reference_id!==userId||session.metadata?.userId!==userId||
        session.metadata?.intent!=='CYB_PLATFORM_V2'||session.metadata?.plan!==plan||
        session.mode!==(plan==='MONTHLY'?'subscription':'payment')||typeof session.customer!=='string')
        throw new BadRequestException('Checkout verification failed.');
      const subscription=plan==='MONTHLY'&&typeof session.subscription==='string'
        ?await stripe('/subscriptions/'+encodeURIComponent(session.subscription)):null;
      const end=subscription?.current_period_end||subscription?.items?.data?.[0]?.current_period_end;
      if(plan==='MONTHLY'&&(!subscription||subscription.status!=='active'||subscription.customer!==session.customer||subscription.metadata?.userId!==userId||subscription.metadata?.intent!=='CYB_PLATFORM_V2'||!Number.isFinite(end)))
        throw new ServiceUnavailableException('Subscription is not active yet.');
      await this.db.$transaction(async tx=>{
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}), 718213)::text AS locked`;
        if(await tx.platformBillingEvent.findUnique({where:{id:event.id}}))return;
        const existing=await tx.subscription.findUnique({where:{userId:userId}});
        await tx.platformSubscriptionBinding.upsert({where:{userId:userId},create:{
          userId:userId,customerId:session.customer,subscriptionId:subscription?.id||null
        },update:{customerId:session.customer,...(subscription?{subscriptionId:subscription.id}:{})}});
        await tx.paymentReference.update({where:{id:payment.id},data:{status:'COMPLETED',providerCaptureId:id,
          metadata:{...metadata,paymentIntentId:session.payment_intent||null}}});
        // Lifetime grants always take precedence over subsequent monthly events.
        if(existing?.billingType!=='ONE_TIME'||existing.status!=='ACTIVE')
          await tx.subscription.upsert({where:{userId:userId},create:{
            userId:userId,plan:'BASIC',status:'ACTIVE',billingType:plan,trialEndsAt:new Date(),
            currentPeriodEndsAt:end?new Date(end*1000):null,sourcePaymentId:payment.id
          },update:{status:'ACTIVE',billingType:plan,currentPeriodEndsAt:end?new Date(end*1000):null,
            cancelAtPeriodEnd:false,sourcePaymentId:payment.id}});
        await tx.platformBillingEvent.create({data:{id:event.id}});
      });
      return {received:true};
    }
    if(['customer.subscription.updated','customer.subscription.deleted'].includes(event.type)) {
      const id=event.data?.object?.id;
      if(typeof id!=='string'||!/^sub_[a-zA-Z0-9_]+$/.test(id))throw new BadRequestException('Invalid subscription.');
      const binding=await this.db.platformSubscriptionBinding.findUnique({where:{subscriptionId:id}});
      if(!binding)throw new ServiceUnavailableException('Subscription reference is not ready.');
      if(cfg.qaEmail){const user=await this.db.user.findUnique({where:{id:binding.userId}});assertPlatformQaUser(user?.email,cfg.qaEmail);}
      const sub=await stripe('/subscriptions/'+encodeURIComponent(id));
      if(sub.customer!==binding.customerId||sub.metadata?.userId!==binding.userId||sub.metadata?.intent!=='CYB_PLATFORM_V2')
        throw new BadRequestException('Subscription verification failed.');
      const end=sub.current_period_end||sub.items?.data?.[0]?.current_period_end;
      await this.db.$transaction(async tx=>{
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${binding.userId}), 718213)::text AS locked`;
        if(await tx.platformBillingEvent.findUnique({where:{id:event.id}}))return;
        await tx.subscription.updateMany({where:{userId:binding.userId,billingType:'MONTHLY'},data:{
          status:['active','trialing'].includes(sub.status)?'ACTIVE':'INACTIVE',
          cancelAtPeriodEnd:!!sub.cancel_at_period_end,currentPeriodEndsAt:Number.isFinite(end)?new Date(end*1000):null
        }});
        await tx.platformBillingEvent.create({data:{id:event.id}});
      });
    }
    return {received:true};
  }
}
