import { assertAiAccess, aiCapacityPolicy, withAiCapacity, RESERVATION_MICRO_USD } from '../src/ai-capacity';

describe('AI capacity and access', () => {
  it('keeps lifetime access independent of a period end', () => {
    expect(() => assertAiAccess({status:'ACTIVE',billingType:'ONE_TIME',currentPeriodEndsAt:null,cancelAtPeriodEnd:false})).not.toThrow();
    expect(() => assertAiAccess({status:'ACTIVE',billingType:'MONTHLY',currentPeriodEndsAt:new Date(0),cancelAtPeriodEnd:false})).toThrow();
    expect(() => assertAiAccess(null)).toThrow();
  });
  it('rejects invalid limits and permits an emergency disable', () => {
    expect(() => aiCapacityPolicy({CYB_AI_DAILY_MICRO_USD:'-1'})).toThrow();
    expect(aiCapacityPolicy({CYB_AI_DISABLED:'true'}).enabled).toBe(false);
  });
  it('does not call the provider for oversized or disabled requests', async () => {
    const work = jest.fn();
    await expect(withAiCapacity({} as any,'owner','x'.repeat(128001),work,{})).rejects.toThrow('too large');
    await expect(withAiCapacity({} as any,'owner','x',work,{CYB_AI_DISABLED:'true'})).rejects.toThrow('temporarily unavailable');
    expect(work).not.toHaveBeenCalled();
  });
  it('reserves all budgets before work and releases only its own lease on failure', async () => {
    const tx = {$queryRaw:jest.fn().mockResolvedValue([{id:'ok'}])};
    const db:any = {$transaction:jest.fn(async fn => fn(tx)),apiThrottleBucket:{deleteMany:jest.fn().mockResolvedValue({count:1})}};
    const work = jest.fn().mockRejectedValue(new Error('timeout'));
    await expect(withAiCapacity(db,'owner','input',work,{})).rejects.toThrow('timeout');
    expect(tx.$queryRaw).toHaveBeenCalledTimes(4);
    expect(db.apiThrottleBucket.deleteMany).toHaveBeenCalledWith({where:{id:expect.any(String),totalHits:expect.any(Number)}});
    expect(RESERVATION_MICRO_USD).toBeGreaterThan(0);
  });
  it('stops before provider calls when any shared budget is exhausted', async () => {
    const tx = {$queryRaw:jest.fn().mockResolvedValueOnce([{id:'lease'}]).mockResolvedValueOnce([])};
    const db:any = {$transaction:jest.fn(async fn => fn(tx))};
    const work = jest.fn();
    await expect(withAiCapacity(db,'owner','input',work,{})).rejects.toThrow();
    expect(work).not.toHaveBeenCalled();
  });
});
