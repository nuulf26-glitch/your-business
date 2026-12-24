import { ConflictException, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { DbService } from './database';

type Job = {status:string; fingerprint:string; result:unknown; input:unknown};
const fingerprint=(input:unknown)=>createHash('sha256').update(JSON.stringify(input)).digest('hex');

// A running job is never automatically redispatched. A process crash may have
// occurred after provider billing, so its outcome must be reconciled first.
export class WebsiteGenerationJobs {
  constructor(private db:DbService) {}
  async enqueue(owner:string,id:string,input:unknown) {
    const hash=fingerprint(input);
    await this.db.$executeRaw`INSERT INTO "WebsiteGenerationJob" ("ownerId","requestId","fingerprint","input")
      VALUES (${owner},${id},${hash},${JSON.stringify(input)}::jsonb) ON CONFLICT DO NOTHING`;
    const job=await this.read(owner,id);
    if(job.fingerprint!==hash)throw new ConflictException('Request ID already belongs to a different generation.');
    return job.status;
  }
  private async read(owner:string,id:string) {
    const rows=await this.db.$queryRaw<Job[]>`SELECT "status","fingerprint","result","input"
      FROM "WebsiteGenerationJob" WHERE "ownerId"=${owner} AND "requestId"=${id}`;
    if(!rows.length)throw new NotFoundException('Generation job not found.');
    return rows[0];
  }
  async status(owner:string,id:string) {
    const job=await this.read(owner,id);
    return {status:job.status,...(job.status==='completed'?{result:job.result}:{}),
      ...(job.status==='running'?{message:'Generation is in progress. If interrupted, contact support with the request ID.'}:{})};
  }
  async checkpoint(owner:string,id:string,stage:string,value:unknown) {
    await this.db.$executeRaw`UPDATE "WebsiteGenerationJob" SET
      "checkpoints"=coalesce("checkpoints",'{}'::jsonb) || ${JSON.stringify({[stage]:value})}::jsonb,
      "updatedAt"=now() WHERE "ownerId"=${owner} AND "requestId"=${id} AND "status"='running'`;
  }
  async run(owner:string,id:string,work:(input:any)=>Promise<unknown>) {
    const claim=await this.db.$queryRaw<{input:unknown}[]>`UPDATE "WebsiteGenerationJob"
      SET "status"='running',"updatedAt"=now() WHERE "ownerId"=${owner} AND "requestId"=${id}
      AND "status"='queued' RETURNING "input"`;
    if(!claim.length)return;
    try {
      const result=await work(claim[0].input);
      await this.db.$executeRaw`UPDATE "WebsiteGenerationJob" SET "status"='completed',
        "result"=${JSON.stringify(result)}::jsonb,"updatedAt"=now() WHERE "ownerId"=${owner} AND "requestId"=${id}`;
    } catch (error: any) {
      if(process.env.NODE_ENV==='test'&&process.env.CYB_LOCAL_LIVE_QA==='true'){
        const known=['AI capacity configuration needs attention. Please contact support.',
          'The flexible builder is unavailable in this environment.',
          'Local live AI validation is not authorized.',
          'A separately approved staging AI run is required.',
          'Staging AI quality testing is not authorized.'];
        console.warn('local-generation-failed',error?.constructor?.name||'Error',error?.getStatus?.()||0,
          known.includes(error?.message)?error.message:'');
      }
      // Provider failures can have uncertain billing. Preserve the claim.
      await this.db.$executeRaw`UPDATE "WebsiteGenerationJob" SET "status"='needs-review',"updatedAt"=now()
        WHERE "ownerId"=${owner} AND "requestId"=${id}`;
    }
  }
}
