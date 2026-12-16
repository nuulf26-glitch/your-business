import { qaUsage, reserveQaCall, qaModelName, QA_STRONG_RESERVATION_MICRO_USD } from '../src/ai-qa-budget';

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

describe('explicit staging-only model comparison', () => {
  const candidate = 'gpt-5.4-mini-2026-03-17';
  const config = () => ({ OPENAI_MODEL: 'gpt-4o-mini', CYB_AI_QA_MODEL: candidate,
    CYB_AI_QA_ENVIRONMENT: 'staging', RENDER_SERVICE_ID: 'staging', CYB_AI_QA_STAGING_SERVICE_ID: 'staging',
    CYB_AI_QA_RUN_ID: 'comparison-b', CYB_AI_QA_EMAIL: 'synthetic@example.test',
    CYB_AI_QA_MAX_MICRO_USD: '3300000', CYB_AI_QA_EXPIRES_AT: new Date(Date.now() + 3600000).toISOString() });
  it('does not change the merchant model even when a QA candidate is configured', () => {
    expect(qaModelName(undefined, config())).toBe('gpt-4o-mini');
    expect(qaModelName('comparison-b', config())).toBe(candidate);
  });
  it('requires explicit model, staging match, identity and cap before candidate use', async () => {
    const db = { $queryRaw: jest.fn().mockResolvedValue([{ totalHits: QA_STRONG_RESERVATION_MICRO_USD }]) };
    await expect(reserveQaCall(db as any, 'comparison-b', 'synthetic@example.test', candidate, '{}', { ...config(), CYB_AI_QA_MODEL: undefined })).rejects.toThrow();
    await expect(reserveQaCall(db as any, 'comparison-b', 'synthetic@example.test', candidate, '{}', { ...config(), CYB_AI_QA_MAX_MICRO_USD: '3300001' })).rejects.toThrow();
    await expect(reserveQaCall(db as any, 'comparison-b', 'other@example.test', candidate, '{}', config())).rejects.toThrow();
    expect(db.$queryRaw).not.toHaveBeenCalled();
    await expect(reserveQaCall(db as any, 'comparison-b', 'synthetic@example.test', candidate, '{}', config())).resolves.toBe(true);
    expect(db.$queryRaw.mock.calls[0]).toContain(QA_STRONG_RESERVATION_MICRO_USD);
  });
  it('estimates usage with candidate rates', () => {
    expect(qaUsage({ input_tokens: 1000, output_tokens: 1000 }, 120, candidate)).toMatchObject({ model: candidate, estimatedUsd: .00525 });
  });
});
