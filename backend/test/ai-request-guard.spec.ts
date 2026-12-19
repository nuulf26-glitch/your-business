import { HttpException } from '@nestjs/common';
import { guardedAiRequest } from '../src/ai-request-guard';

function database() {
  const claims = new Set<string>();
  return {
    $queryRaw: jest.fn(async (_sql: TemplateStringsArray, key: string) => {
      if (claims.has(key)) return [];
      claims.add(key); return [{ id: key }];
    }),
    apiThrottleBucket: { deleteMany: jest.fn(async ({ where }: any) => { claims.delete(where.id); }) }
  };
}
describe('AI request duplicate protection', () => {
  it('shares a result for concurrent retries and rejects changed payloads', async () => {
    const db = database(), work = jest.fn(async () => ({ model: 'draft' }));
    const id = 'concurrent-test';
    const first = guardedAiRequest(db as any, 'owner-a', id, { prompt: 'one' }, work);
    const second = guardedAiRequest(db as any, 'owner-a', id, { prompt: 'one' }, work);
    expect(await first).toEqual(await second);
    expect(work).toHaveBeenCalledTimes(1);
    await expect(guardedAiRequest(db as any, 'owner-a', id, { prompt: 'two' }, work)).rejects.toThrow('different edit');
    await guardedAiRequest(db as any, 'owner-b', id, { prompt: 'one' }, work);
    expect(work).toHaveBeenCalledTimes(2);
  });
  it('allows a deliberate retry after a provider rate limit', async () => {
    const db = database();
    const work = jest.fn().mockRejectedValueOnce(new HttpException('Busy', 429)).mockResolvedValueOnce('ok');
    await expect(guardedAiRequest(db as any, 'owner', 'rate-limit-test', {}, work)).rejects.toThrow('Busy');
    await expect(guardedAiRequest(db as any, 'owner', 'rate-limit-test', {}, work)).resolves.toBe('ok');
    expect(work).toHaveBeenCalledTimes(2);
  });
  it('keeps an ambiguous timeout claimed to avoid another provider call', async () => {
    const db = database(), work = jest.fn().mockRejectedValue(new Error('timeout'));
    await expect(guardedAiRequest(db as any, 'owner', 'timeout-test', {}, work)).rejects.toThrow('timeout');
    await expect(guardedAiRequest(db as any, 'owner', 'timeout-test', {}, work)).rejects.toThrow('timeout');
    expect(work).toHaveBeenCalledTimes(1);
  });
  it('does not call the provider if another replica owns the claim', async () => {
    const db = database();
    db.$queryRaw.mockResolvedValueOnce([]);
    const work = jest.fn();
    await expect(guardedAiRequest(db as any, 'owner', 'other-replica-test', {}, work)).rejects.toThrow('already submitted');
    expect(work).not.toHaveBeenCalled();
  });
});
