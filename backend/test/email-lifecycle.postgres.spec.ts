import { createHash, randomUUID } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { ValidationPipe } from '@nestjs/common';
import cookieParser = require('cookie-parser');
import { AuthController } from '../src/routes';
import { DbService } from '../src/database';
import { MailService } from '../src/mail';
import { SessionGuard } from '../src/session';

// Both GitHub workflows use disposable loopback databases. Never run against a remote URL.
const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
const isolated = process.env.CYB_TEST_THROTTLE_DB === '1' && url &&
  ['localhost', '127.0.0.1'].includes(url.hostname) &&
  (url.pathname === '/cyb_e2e' || (process.env.GITHUB_ACTIONS === 'true' && url.pathname === '/getcyb'));

(isolated ? describe : describe.skip)('Email confirmation on isolated PostgreSQL', () => {
  it('persists one alias, rejects replay and authenticates only the confirmed owner', async () => {
    const db = new DbService();
    const reader = new DbService();
    const links = new Map<string, string>();
    const prefix = randomUUID();
    const emails = ['a', 'h'].map(alias => prefix + '+' + alias + '@example.test');
    const password = randomUUID();
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [SessionGuard, { provide: DbService, useValue: db },
        { provide: MailService, useValue: {
          sendAccountLink: async (email: string, token: string) => { links.set(email, token); }
        } }],
    }).compile();
    const app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    try {
      await app.listen(0, '127.0.0.1');
      const base = await app.getUrl() + '/auth/';
      const post = (path: string, body: object) => fetch(base + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
      const login = (email: string) => post('login', { email, password });
      for (const email of emails) {
        const signup = await post('signup', { email, password, acceptedTerms: true });
        expect(signup.status).toBe(201);
        expect(signup.headers.get('set-cookie')?.includes('getcyb_session')).toBeFalsy();
        expect(await signup.json()).toMatchObject({ emailVerified: false, verificationSent: true });
        expect((await login(email)).headers.has('set-cookie')).toBe(false);
      }
      const [a, h] = emails;
      const token = links.get(a);
      const original = process.env;
      try {
        process.env = { ...original, PUBLIC_APP_URL: 'https://getcyb-staging-web.onrender.com',
          RENDER_SERVICE_ID: 'other' };
        const target = (value: string) => post('verification-target', {
          digest: createHash('sha256').update(value).digest('hex')
        });
        expect((await target(token!)).status).toBe(404);
        process.env.RENDER_SERVICE_ID = 'srv-dbf7a6u7bikc73cevhjg';
        const { binding } = await (await target(token!)).json();
        const other = await (await target(links.get(h)!)).json();
        expect(typeof binding).toBe('string');
        expect((await post('verify-email', { token, binding: other.binding })).status).toBe(409);
        expect((await reader.user.findUniqueOrThrow({ where: { email: a } })).emailVerifiedAt).toBeNull();
        const confirm = await post('verify-email', { token, binding });
        const saved = await confirm.json();
        expect(saved.binding === binding && saved.verified && saved.emailVerified).toBe(true);
        expect((await target(token!)).status).toBe(400);
      } finally {
        process.env = original;
      }
      const owner = await reader.user.findUniqueOrThrow({ where: { email: a } });
      expect(owner.emailVerifiedAt).toBeInstanceOf(Date);
      expect((await reader.user.findUniqueOrThrow({ where: { email: h } })).emailVerifiedAt).toBeNull();
      expect((await post('verify-email', { token })).status).toBe(400);
      expect((await login(h)).headers.has('set-cookie')).toBe(false);
      const response = await login(a.toUpperCase());
      expect(await response.json()).toMatchObject({ id: owner.id, emailVerified: true });
      const cookie = response.headers.get('set-cookie') || '';
      expect(cookie.includes('HttpOnly')).toBe(true);
      const me = await fetch(base + 'me', { headers: { Cookie: cookie.split(';')[0] } });
      expect(await me.json()).toMatchObject({ id: owner.id, email: a, emailVerified: true });
    } finally {
      await reader.user.deleteMany({ where: { email: { in: emails } } });
      await reader.$disconnect();
      await app.close();
    }
  }, 30000);
});
