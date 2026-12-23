import { ServiceUnavailableException } from '@nestjs/common';
import type { DbService } from './database';

// The baseline must include prior authorized spending and unresolved holds.
// Missing configuration fails closed. No uncertain reservation is refunded.
export class WebsiteJobSpend {
 constructor(private db:DbService,private env:NodeJS.ProcessEnv=process.env){}
 async reserve(owner:string,job:string,stage:string,amount:number) {
  const baseline=Number(this.env.CYB_VISUAL_PRIOR_EXPOSURE_MICROS);
  const cap=Number(this.env.CYB_VISUAL_BUDGET_MICROS);
  const ownerCap=Number(this.env.CYB_VISUAL_OWNER_BUDGET_MICROS);
  if(!this.env.CYB_VISUAL_PRIOR_EXPOSURE_MICROS||!Number.isSafeInteger(baseline)||baseline<0||
   !Number.isSafeInteger(cap)||cap>27_000_000||cap<=baseline||!Number.isSafeInteger(ownerCap)||ownerCap<amount||
   !Number.isSafeInteger(amount)||amount<=0)throw new ServiceUnavailableException('Visual spending controls are not configured.');
  await this.db.$transaction(async tx=>{
   await tx.$queryRaw`SELECT pg_advisory_xact_lock(72188431)::text`;
   const [totals]=await tx.$queryRaw<{total:bigint;owner:bigint}[]>`SELECT
     coalesce(sum(coalesce("settledMicros","reservedMicros")),0)::bigint AS total,
     coalesce(sum(coalesce("settledMicros","reservedMicros")) FILTER (WHERE "ownerId"=${owner}),0)::bigint AS owner
     FROM "WebsiteJobSpend"`;
   if(Number(totals.total)+baseline+amount>cap||Number(totals.owner)+amount>ownerCap)
     throw new ServiceUnavailableException('Visual generation spending limit reached. Your draft is preserved.');
   const inserted=await tx.$executeRaw`INSERT INTO "WebsiteJobSpend" ("ownerId","requestId","stage","reservedMicros")
     VALUES (${owner},${job},${stage},${amount}) ON CONFLICT DO NOTHING`;
   if(!inserted)throw new ServiceUnavailableException('This stage was already reserved. Support review is required.');
  });
 }
 async settle(owner:string,job:string,stage:string,micros:number) {
  if(!Number.isSafeInteger(micros)||micros<0)throw Error('Invalid usage');
  const n=await this.db.$executeRaw`UPDATE "WebsiteJobSpend" SET "settledMicros"=${micros}
   WHERE "ownerId"=${owner} AND "requestId"=${job} AND "stage"=${stage}
   AND "settledMicros" IS NULL AND "reservedMicros">=${micros}`;
  if(n!==1)throw Error('Usage exceeds reservation or was already settled');
 }
}
