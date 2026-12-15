import { qaUsage, reserveQaCall } from '../src/ai-qa-budget';

describe('staging AI quality budget', () => {
  const env = () => ({ CYB_AI_QA_ENVIRONMENT: 'staging', RENDER_SERVICE_ID: 'staging',
    CYB_AI_QA_STAGING_SERVICE_ID: 'staging', CYB_AI_QA_RUN_ID: 'run-1',
    CYB_AI_QA_EMAIL: 'synthetic@example.test', CYB_AI_QA_MAX_MICRO_USD: '1000000',
    CYB_AI_QA_EXPIRES_AT: new Date(Date.now() + 3600000).toISOString() });
  const db = () => ({ $queryRaw: jest.fn().mockResolvedValue([{ totalHits: 10000 }]) });
  it('does nothing for ordinary merchant requests', async () => {
    const store = db();
    expect(await reserveQaCall(store as any, undefined, '', '', '', env())).toBe(false);
    expect(store.$queryRaw).not.toHaveBeenCalled();
  });
  it('rejects wrong environment, identity, model and oversized inputs before reserving', async () => {
    const store = db();
    for (const [run, email, model, input, config] of [
      ['run-1', 'wrong@example.test', 'gpt-4o-mini', '', env()],
      ['run-1', 'synthetic@example.test', 'other', '', env()],
      ['run-1', 'synthetic@example.test', 'gpt-4o-mini', 'x'.repeat(32001), env()],
      ['run-1', 'synthetic@example.test', 'gpt-4o-mini', '', { ...env(), RENDER_SERVICE_ID: 'production' }],
      ['run-1', 'synthetic@example.test', 'gpt-4o-mini', '', { ...env(), CYB_AI_QA_EXPIRES_AT: 'invalid' }]
    ] as const) await expect(reserveQaCall(store as any, run, email, model, input, config)).rejects.toThrow();
    expect(store.$queryRaw).not.toHaveBeenCalled();
  });
  it('reserves before calling the provider and rejects an exhausted budget', async () => {
    const store = db();
    expect(await reserveQaCall(store as any, 'run-1', 'synthetic@example.test', 'gpt-4o-mini', '', env())).toBe(true);
    store.$queryRaw.mockResolvedValue([]);
    await expect(reserveQaCall(store as any, 'run-1', 'synthetic@example.test', 'gpt-4o-mini', '', env())).rejects.toThrow('budget');
  });
  it('reports measured tokens and estimated cost', () => {
    expect(qaUsage({ input_tokens: 1000, output_tokens: 1000 }, 120)).toEqual({
      model: 'gpt-4o-mini', inputTokens: 1000, outputTokens: 1000, elapsedMs: 120, estimatedUsd: 0.00075
    });
  });
});
