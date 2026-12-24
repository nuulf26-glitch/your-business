import { qaUsage, reserveQaCall, qaModelName, launchAiModel, CYB_AI_MODEL, CYB_QA_DESIGN_MODEL, QA_STRONG_RESERVATION_MICRO_USD, QA_MAX_MICRO_USD } from '../src/ai-qa-budget';

describe('launch model migration', () => {
  it.each([undefined, '', 'gpt-4o-mini', 'gpt-4o-mini-2024-07-18', 'gpt-5.4-mini', CYB_AI_MODEL])('pins the supported model for %s', model => {
    expect(launchAiModel({ OPENAI_MODEL: model })).toBe(CYB_AI_MODEL);
    expect(qaModelName(undefined, { OPENAI_MODEL: model })).toBe(CYB_AI_MODEL);
  });
  it('rejects unknown configuration without choosing another provider model', () => {
    expect(() => launchAiModel({ OPENAI_MODEL: 'unknown-model' })).toThrow('configuration needs attention');
  });
  it('requires the exact snapshot for an explicit QA run', () => {
    expect(() => qaModelName('run-1', {})).toThrow('not authorized');
    expect(() => qaModelName('run-1', { CYB_AI_QA_MODEL: 'gpt-4o-mini' })).toThrow('not authorized');
    expect(qaModelName('run-1', { CYB_AI_QA_MODEL: CYB_AI_MODEL })).toBe(CYB_AI_MODEL);
  });
});

describe('staging AI quality budget', () => {
  it('allows the pinned design model only for the scoped isolated composition run',async()=>{
    const local={NODE_ENV:'test',CYB_LOCAL_LIVE_QA:'true',OPENAI_API_KEY:'staging-bridge-only',
      DATABASE_URL:'postgresql://qa@127.0.0.1:55440/cyb_live_qa',CYB_AI_QA_MODEL:CYB_AI_MODEL,
      CYB_LOCAL_QA_DESIGN_MODEL:CYB_QA_DESIGN_MODEL};
    expect(qaModelName('final-20261224-f',local,true)).toBe(CYB_QA_DESIGN_MODEL);
    expect(qaModelName('final-20261224-g',local,true)).toBe(CYB_QA_DESIGN_MODEL);
    expect(await reserveQaCall({} as any,'final-20261224-g','final-20261224-g-fashion@example.test',
      CYB_QA_DESIGN_MODEL,'{}',local,'draft')).toBe(true);
    await expect(reserveQaCall({} as any,'final-20261224-g','customer@example.test',
      CYB_QA_DESIGN_MODEL,'{}',local,'draft')).rejects.toThrow();
    expect(qaModelName('final-20261224-f',local,false)).toBe(CYB_AI_MODEL);
    expect(await reserveQaCall({} as any,'final-20261224-f','final-20261224-f-fashion@example.test',
      CYB_QA_DESIGN_MODEL,'{}',local,'draft')).toBe(true);
    await expect(reserveQaCall({} as any,'final-20261224-f','other@example.test',
      CYB_QA_DESIGN_MODEL,'{}',local,'draft')).rejects.toThrow();
    await expect(reserveQaCall({} as any,'final-20261224-f','final-20261224-f-fashion@example.test',
      CYB_QA_DESIGN_MODEL,'{}',local,'edit')).rejects.toThrow();
  });
  it('accepts only the named synthetic owners for the isolated live bridge',async()=>{
    const local={NODE_ENV:'test',CYB_LOCAL_LIVE_QA:'true',OPENAI_API_KEY:'staging-bridge-only',
      DATABASE_URL:'postgresql://qa@127.0.0.1:55440/cyb_live_qa',CYB_AI_QA_MODEL:CYB_AI_MODEL};
    expect(await reserveQaCall({} as any,'final-20261224-b','final-20261224-b-fashion@example.test',CYB_AI_MODEL,'{}',local,'draft')).toBe(true);
    for(const [run,email,config] of [
      ['other','final-20261224-b-fashion@example.test',local],
      ['final-20261224-b','customer@example.test',local],
      ['final-20261224-b','final-20261224-b-fashion@example.test',{...local,NODE_ENV:'production'}],
      ['final-20261224-b','final-20261224-b-fashion@example.test',{...local,RENDER_SERVICE_ID:'production'}]
    ] as const) await expect(reserveQaCall({} as any,run,email,CYB_AI_MODEL,'{}',config,'draft')).rejects.toThrow();
  });
  const env = () => ({ CYB_AI_QA_ENVIRONMENT: 'staging', RENDER_SERVICE_ID: 'staging',
    CYB_AI_QA_STAGING_SERVICE_ID: 'staging', CYB_AI_QA_RUN_ID: 'run-1',
    CYB_AI_QA_MODEL: CYB_AI_MODEL, CYB_AI_QA_EMAIL: 'synthetic@example.test',
    CYB_AI_QA_MAX_MICRO_USD: String(QA_MAX_MICRO_USD),
    CYB_AI_QA_EXPIRES_AT: new Date(Date.now() + 3600000).toISOString() });
  const db = () => ({ $queryRaw: jest.fn().mockResolvedValue([{ totalHits: QA_STRONG_RESERVATION_MICRO_USD }]) });
  it('does nothing for ordinary merchant requests', async () => {
    const store = db();
    expect(await reserveQaCall(store as any, undefined, '', '', '', env())).toBe(false);
    expect(store.$queryRaw).not.toHaveBeenCalled();
  });
  it('rejects wrong environment, identity, model, budget and oversized inputs before reserving', async () => {
    const store = db();
    for (const [run, email, model, input, config] of [
      ['run-1', 'wrong@example.test', CYB_AI_MODEL, '', env()],
      ['run-1', 'synthetic@example.test', 'gpt-4o-mini', '', env()],
      ['run-1', 'synthetic@example.test', CYB_AI_MODEL, 'x'.repeat(32001), env()],
      ['run-1', 'synthetic@example.test', CYB_AI_MODEL, '', { ...env(), RENDER_SERVICE_ID: 'production' }],
      ['run-1', 'synthetic@example.test', CYB_AI_MODEL, '', { ...env(), CYB_AI_QA_EXPIRES_AT: 'invalid' }],
      ['run-1', 'synthetic@example.test', CYB_AI_MODEL, '', { ...env(), CYB_AI_QA_MODEL: undefined }],
      ['run-1', 'synthetic@example.test', CYB_AI_MODEL, '', { ...env(), CYB_AI_QA_MAX_MICRO_USD: '0' }],
      ['run-1', 'synthetic@example.test', CYB_AI_MODEL, '', { ...env(), CYB_AI_QA_MAX_MICRO_USD: '3300001' }]
    ] as const) await expect(reserveQaCall(store as any, run, email, model, input, config)).rejects.toThrow();
    expect(store.$queryRaw).not.toHaveBeenCalled();
  });
  it('reserves for 26 generations, 26 edits and eight retries and stops at the atomic cap', async () => {
    let reserved = 0;
    const store = { $queryRaw: jest.fn(async (_sql: TemplateStringsArray, ...values: any[]) => {
      expect(values).toContain(QA_STRONG_RESERVATION_MICRO_USD);
      expect(values).toContain(QA_MAX_MICRO_USD);
      if (reserved + QA_STRONG_RESERVATION_MICRO_USD > QA_MAX_MICRO_USD) return [];
      reserved += QA_STRONG_RESERVATION_MICRO_USD;
      return [{ totalHits: reserved }];
    }) };
    for (let i=0;i<60;i++) expect(await reserveQaCall(store as any, 'run-1', 'synthetic@example.test', CYB_AI_MODEL, '{}', env())).toBe(true);
    expect(reserved).toBe(3_300_000);
    await expect(reserveQaCall(store as any, 'run-1', 'synthetic@example.test', CYB_AI_MODEL, '{}', env())).rejects.toThrow('budget');
  });
  it('reports measured tokens and estimated cost only for the supported model', () => {
    expect(qaUsage({ input_tokens: 1000, output_tokens: 1000 }, 120)).toEqual({
      model: CYB_AI_MODEL, inputTokens: 1000, outputTokens: 1000, elapsedMs: 120, estimatedUsd: .00525
    });
    expect(() => qaUsage({}, 0, 'gpt-4o-mini')).toThrow('Unknown QA model price');
  });
});
