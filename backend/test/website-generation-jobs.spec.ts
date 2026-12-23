import { ConflictException, NotFoundException } from '@nestjs/common';
import { WebsiteGenerationJobs } from '../src/website-generation-jobs';

describe('durable generation jobs',()=>{
  it('rejects reuse of an ID with a different input',async()=>{
    const db={$executeRaw:jest.fn(),$queryRaw:jest.fn().mockResolvedValue([{fingerprint:'different',status:'queued'}])};
    await expect(new WebsiteGenerationJobs(db as any).enqueue('owner','id',{prompt:'hello'})).rejects.toBeInstanceOf(ConflictException);
  });
  it('does not dispatch an already claimed job',async()=>{
    const db={$queryRaw:jest.fn().mockResolvedValue([])};
    const work=jest.fn();
    await new WebsiteGenerationJobs(db as any).run('owner','id',work);
    expect(work).not.toHaveBeenCalled();
  });
  it('records an uncertain failure without retrying',async()=>{
    const db={$queryRaw:jest.fn().mockResolvedValue([{input:{prompt:'hello'}}]),$executeRaw:jest.fn()};
    const work=jest.fn().mockRejectedValue(Error('connection lost'));
    await new WebsiteGenerationJobs(db as any).run('owner','id',work);
    expect(work).toHaveBeenCalledTimes(1);
    expect(db.$executeRaw).toHaveBeenCalledTimes(1);
  });
  it('does not disclose another owner job',async()=>{
    const db={$queryRaw:jest.fn().mockResolvedValue([])};
    await expect(new WebsiteGenerationJobs(db as any).status('other','id')).rejects.toBeInstanceOf(NotFoundException);
  });
});
