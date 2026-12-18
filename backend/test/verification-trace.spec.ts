import { Logger } from '@nestjs/common';
import { MailService } from '../src/mail';
import { traceVerification } from '../src/verification-trace';

describe('temporary verification tracing', () => {
  const original = process.env;
  beforeEach(() => {
    process.env = { ...original, RENDER_SERVICE_ID:'srv-dbf7a6u7bikc73cevhjg',
      RENDER_EXTERNAL_HOSTNAME:'getcyb-staging-api.onrender.com',
      PUBLIC_APP_URL:'https://getcyb-staging-web.onrender.com/' };
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-18T12:00:00Z'));
    jest.spyOn(Logger, 'log').mockImplementation(() => undefined);
  });
  afterEach(() => { process.env = original; jest.restoreAllMocks(); });

  it('rejects runtime data, non-staging identities and expired tracing', () => {
    traceVerification('unexpected input' as never);
    process.env.RENDER_SERVICE_ID = 'other';
    traceVerification('callback_received');
    process.env.RENDER_SERVICE_ID = 'srv-dbf7a6u7bikc73cevhjg';
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-20T00:00:00Z'));
    traceVerification('callback_received');
    expect(Logger.log).not.toHaveBeenCalled();
  });

  it('records only fixed events for correct and misrouted links', async () => {
    const mail = new MailService();
    const email = 'test@example.test';
    Object.assign(mail, { transporter: { sendMail: async () => ({ accepted: [email] }) } });
    for (const origin of [process.env.PUBLIC_APP_URL!, 'https://example.test', 'https://getcyb-staging-web.onrender.com/wrong']) {
      process.env.PUBLIC_APP_URL = origin;
      await mail.sendAccountLink(email, 'synthetic', 'verify');
    }
    const events = (Logger.log as jest.Mock).mock.calls;
    expect(events).toEqual(['link_generated','smtp_accepted','destination_mismatch','smtp_accepted',
      'destination_mismatch','smtp_accepted'].map(event => [event, 'StagingVerification']));
  });
});
