import { OriginGuard, SessionGuard, tokenHash } from '../src/session';
import { AuthController, BusinessController, HealthController, OrderController, WebsiteController } from '../src/routes';
import { MailService } from '../src/mail';
import { publicWebsite, validateWebsite } from '../src/website-policy';
import * as argon2 from 'argon2';

describe('opaque session token storage', () => {
  it('stores a deterministic digest instead of the bearer token', () => {
    const token = 'sample-random-session-token';
    const digest = tokenHash(token);
    expect(digest).toMatch(/^[a-f0-9]{64}$/);
    expect(digest).not.toBe(token);
    expect(tokenHash(token)).toBe(digest);
  });

  it('produces different digests for different tokens', () => {
    expect(tokenHash('token-a')).not.toBe(tokenHash('token-b'));
  });

  it('rejects browser writes from an untrusted origin', () => {
    const previous=process.env.FRONTEND_ORIGIN;process.env.FRONTEND_ORIGIN='https://getcyb.fit';
    const context:any={switchToHttp:()=>({getRequest:()=>({method:'POST',headers:{origin:'https://attacker.example'}})})};
    expect(()=>new OriginGuard().canActivate(context)).toThrow('Request origin is not allowed');
    if(previous===undefined)delete process.env.FRONTEND_ORIGIN;else process.env.FRONTEND_ORIGIN=previous;
  });

  it('rejects an existing session when the account email is unverified', async () => {
    const session={expiresAt:new Date(Date.now()+60_000),user:{id:'u-1',emailVerifiedAt:null}};
    const db:any={session:{findUnique:jest.fn().mockResolvedValue(session)}};
    const req:any={cookies:{getcyb_session:'session-token'}};
    const context:any={switchToHttp:()=>({getRequest:()=>req})};
    const previous=process.env.NODE_ENV;process.env.NODE_ENV='production';
    await expect(new SessionGuard(db).canActivate(context)).rejects.toThrow('Email confirmation required');
    if(previous===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=previous;
    expect(req.user).toBeUndefined();
  });
});

describe('backend critical operations', () => {
  it('requires explicit terms acceptance before creating an account', async () => {
    const db:any={user:{findUnique:jest.fn().mockResolvedValue(null),create:jest.fn()}};
    await expect(new AuthController(db,{} as any).signup({cookies:{}} as any,{email:'owner@example.com',password:'a-secure-password',acceptedTerms:false} as any,{cookie:jest.fn()} as any)).rejects.toThrow('Accept the Terms');
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it('does not report a subscription trial as account activation', async () => {
    const trialEndsAt=new Date(Date.now()+24*60*60_000);
    const db:any={subscription:{findUnique:jest.fn().mockResolvedValue({status:'TRIALING',trialEndsAt})}};
    const result=await new AuthController(db,{} as any).me({user:{id:'owner-1',email:'owner@example.com',emailVerifiedAt:new Date(),role:'OWNER'}} as any);
    expect(db.subscription.findUnique).toHaveBeenCalledWith({where:{userId:'owner-1'}});
    expect(result).toEqual(expect.objectContaining({paid:false,trialActive:false,trialEndsAt:null}));
  });

  it('loads business records only for the signed-in owner and requested type', async () => {
    const createdAt=new Date('2026-10-26T00:00:00Z');
    const db:any={business:{findFirst:jest.fn().mockResolvedValue({id:'owned-business'})},businessRecord:{findMany:jest.fn().mockResolvedValue([{id:'booking-1',type:'bookings',status:'confirmed',read:false,data:{name:'Customer'},createdAt}])}};
    const result=await new BusinessController(db).records({user:{id:'owner-1'},query:{type:'bookings'}} as any);
    expect(db.businessRecord.findMany).toHaveBeenCalledWith({where:{businessId:'owned-business',type:'bookings'},orderBy:{createdAt:'desc'},take:300});
    expect(result).toEqual([{name:'Customer',id:'booking-1',type:'bookings',status:'confirmed',read:false,createdAt:createdAt.toISOString()}]);
  });

  it('reports readiness only after the database answers', async () => {
    const health = new HealthController({ $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]) } as any);
    await expect(health.readiness()).resolves.toEqual({ status: 'ok', database: 'ok' });
  });

  it('does not expose database errors in readiness failures', async () => {
    const health = new HealthController({ $queryRaw: jest.fn().mockRejectedValue(new Error('secret connection string')) } as any);
    await expect(health.readiness()).rejects.toThrow('Service Unavailable');
  });

  it('creates an unactivated lifetime account without a trial', async () => {
    const user={id:'u-1',email:'owner@example.com',emailVerifiedAt:null};
    const tx:any={user:{create:jest.fn().mockResolvedValue(user)},termsConsent:{create:jest.fn().mockResolvedValue({})},subscription:{create:jest.fn().mockResolvedValue({})},business:{create:jest.fn().mockResolvedValue({})}};
    const db:any={user:{findUnique:jest.fn().mockResolvedValue(null)},$transaction:jest.fn(async callback=>callback(tx)),verificationToken:{deleteMany:jest.fn().mockResolvedValue({}),create:jest.fn().mockResolvedValue({})},session:{create:jest.fn().mockResolvedValue({})}};
    const mail:any={sendAccountLink:jest.fn().mockResolvedValue(undefined)};
    const res:any={cookie:jest.fn(),clearCookie:jest.fn()};
    const previous=process.env.NODE_ENV;process.env.NODE_ENV='test';
    const result=await new AuthController(db,mail).signup({cookies:{}} as any,{email:' OWNER@example.com ',password:'a-secure-password',acceptedTerms:true} as any,res);
    if(previous===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=previous;
    expect(tx.user.create).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({email:'owner@example.com'})}));
    expect(tx.business.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        businessRecords: { create: { id: 'setup-eligible:u-1', type: 'setup-guide', data: { status: 'eligible' } } },
      }),
    });
    expect(tx.subscription.create).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({userId:'u-1',status:'INACTIVE',billingType:'ONE_TIME',trialEndsAt:expect.any(Date)})}));
    expect(tx.termsConsent.create).toHaveBeenCalledWith(expect.objectContaining({data:{userId:'u-1',termsVersion:'2026-10-31',privacyVersion:'2026-10-31'}}));
    expect(mail.sendAccountLink).toHaveBeenCalledWith(user.email,expect.any(String),'verify');
    const token = mail.sendAccountLink.mock.calls[0][1];
    expect(db.verificationToken.create.mock.calls[0][0].data.tokenHash).toBe(tokenHash(token));
    expect(JSON.stringify(result)).not.toContain(token);
    expect(tx.user.create.mock.calls[0][0].data.emailVerifiedAt).toBeNull();
    expect(result).toMatchObject({emailVerified:false,verificationSent:true});
    expect(db.session.create).not.toHaveBeenCalled();
    expect(res.cookie).not.toHaveBeenCalled();
    expect(result).not.toHaveProperty('trialEndsAt');
  });

  it('withholds a session when the password is correct but email is unverified', async () => {
    const user={id:'u-1',email:'owner@example.com',emailVerifiedAt:null,passwordHash:await argon2.hash('a-secure-password')};
    const db:any={user:{findUnique:jest.fn().mockResolvedValue(user)},session:{create:jest.fn().mockResolvedValue({})}};
    const res:any={cookie:jest.fn()};
    const previousNodeEnv=process.env.NODE_ENV, previousSameSite=process.env.COOKIE_SAME_SITE;
    process.env.NODE_ENV='production';
    delete process.env.COOKIE_SAME_SITE;
    let result:any;
    try {
      result=await new AuthController(db,{} as any).login({email:'owner@example.com',password:'a-secure-password'} as any,res);
    } finally {
      if(previousNodeEnv===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=previousNodeEnv;
      if(previousSameSite===undefined)delete process.env.COOKIE_SAME_SITE;else process.env.COOKIE_SAME_SITE=previousSameSite;
    }
    expect(result.emailVerified).toBe(false);
    expect(result).not.toHaveProperty('accessToken');
    expect(db.session.create).not.toHaveBeenCalled();
    expect(res.cookie).not.toHaveBeenCalled();
  });

  it('issues a first-party Lax cookie when configured for the same-origin API proxy', async () => {
    const user={id:'u-1',email:'owner@example.com',emailVerifiedAt:new Date(),passwordHash:await argon2.hash('a-secure-password')};
    const db:any={user:{findUnique:jest.fn().mockResolvedValue(user)},session:{create:jest.fn().mockResolvedValue({})}};
    const res:any={cookie:jest.fn()};
    const previousNodeEnv=process.env.NODE_ENV, previousSameSite=process.env.COOKIE_SAME_SITE;
    process.env.NODE_ENV='production';process.env.COOKIE_SAME_SITE='lax';
    try {
      await new AuthController(db,{} as any).login({email:'owner@example.com',password:'a-secure-password'} as any,res);
      expect(res.cookie.mock.calls[0][2]).toEqual(expect.objectContaining({httpOnly:true,secure:true,sameSite:'lax'}));
      expect(res.cookie.mock.calls[0][2]).not.toHaveProperty('domain');
    } finally {
      if(previousNodeEnv===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=previousNodeEnv;
      if(previousSameSite===undefined)delete process.env.COOKIE_SAME_SITE;else process.env.COOKIE_SAME_SITE=previousSameSite;
    }
  });

  it('preserves a first-party session through /auth/me and clears it on logout', async () => {
    const user={id:'u-1',email:'owner@example.com',emailVerifiedAt:new Date(),role:'OWNER',passwordHash:await argon2.hash('a-secure-password')};
    let stored:any=null;
    const db:any={
      user:{findUnique:jest.fn().mockResolvedValue(user)},
      session:{
        create:jest.fn(async({data}:any)=>{stored={...data,user,expiresAt:new Date(Date.now()+60_000)};return stored;}),
        findUnique:jest.fn(async({where}:any)=>stored?.tokenHash===where.tokenHash?stored:null),
        deleteMany:jest.fn(async()=>{stored=null;return {count:1};}),
      },
      subscription:{findUnique:jest.fn().mockResolvedValue(null)},
    };
    const res:any={cookie:jest.fn(),clearCookie:jest.fn()};
    const previousNodeEnv=process.env.NODE_ENV, previousSameSite=process.env.COOKIE_SAME_SITE;
    process.env.NODE_ENV='production';process.env.COOKIE_SAME_SITE='lax';
    try {
      const controller=new AuthController(db,{} as any);
      await controller.login({email:'owner@example.com',password:'a-secure-password'} as any,res);
      const token=res.cookie.mock.calls[0][1];
      const req:any={cookies:{getcyb_session:token}};
      const context:any={switchToHttp:()=>({getRequest:()=>req})};
      await expect(new SessionGuard(db).canActivate(context)).resolves.toBe(true);
      await expect(controller.me(req)).resolves.toEqual(expect.objectContaining({email:'owner@example.com'}));
      await expect(controller.logout(req,res)).resolves.toEqual({ok:true});
      expect(db.session.deleteMany).toHaveBeenCalledTimes(1);
      expect(res.clearCookie).toHaveBeenCalledWith('getcyb_session',expect.objectContaining({httpOnly:true,secure:true,sameSite:'lax'}));
    } finally {
      if(previousNodeEnv===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=previousNodeEnv;
      if(previousSameSite===undefined)delete process.env.COOKIE_SAME_SITE;else process.env.COOKIE_SAME_SITE=previousSameSite;
    }
  });

  it('keeps login validation compatible with older passwords under 12 characters', async () => {
    const user={id:'u-1',email:'owner@example.com',emailVerifiedAt:new Date(),passwordHash:await argon2.hash('short-pass')};
    const db:any={user:{findUnique:jest.fn().mockResolvedValue(user)},session:{create:jest.fn().mockResolvedValue({})}};
    const result=await new AuthController(db,{} as any).login({email:'owner@example.com',password:'short-pass'} as any,{cookie:jest.fn()} as any);
    expect(result.email).toBe('owner@example.com');
  });

  it('returns the same password-reset response for an unknown email', async () => {
    const db:any={user:{findUnique:jest.fn().mockResolvedValue(null)}};
    const result=await new AuthController(db,{} as any).forgotPassword({email:'unknown@example.com'} as any);
    expect(result).toEqual({ok:true,message:'If the account exists, a password reset link will be sent.'});
  });

  it('logs a staging-only unknown-account outcome without logging the email', async () => {
    const previous=process.env.PUBLIC_APP_URL;process.env.PUBLIC_APP_URL='https://getcyb-staging-web.onrender.com';
    const controller:any=new AuthController({user:{findUnique:jest.fn().mockResolvedValue(null)}} as any,{} as any);
    const log=jest.spyOn(controller.logger,'log').mockImplementation(()=>undefined);
    const result=await controller.forgotPassword({email:'createyourbusiness6@gmail.com'} as any);
    if(previous===undefined)delete process.env.PUBLIC_APP_URL;else process.env.PUBLIC_APP_URL=previous;
    expect(result.ok).toBe(true);
    expect(log.mock.calls.map(call=>String(call[0])).join('\n')).toContain('password_reset_account_not_found');
    expect(log.mock.calls.map(call=>String(call[0])).join('\n')).not.toContain('createyourbusiness6@gmail.com');
  });

  it('requires an authenticated staging session for mail diagnostics and hides values', async () => {
    const previous=process.env.PUBLIC_APP_URL;process.env.PUBLIC_APP_URL='https://getcyb-staging-web.onrender.com';
    const result={configured:true,missing:[],gmailHost:true,supportedPort:true,smtpUserConfigured:true,passwordConfigured:true,mailFromConfigured:true,authenticated:true,failure:null};
    const mail:any={verifySmtp:jest.fn().mockResolvedValue(result)};
    const controller:any=new AuthController({} as any,mail);
    await expect(controller.stagingMailDiagnostic()).resolves.toEqual(result);
    expect(mail.verifySmtp).toHaveBeenCalledTimes(1);
    process.env.PUBLIC_APP_URL='https://getcyb.fit';
    await expect(controller.stagingMailDiagnostic()).rejects.toThrow('Not Found');
    if(previous===undefined)delete process.env.PUBLIC_APP_URL;else process.env.PUBLIC_APP_URL=previous;
  });

  it('logs successful reset submission without logging the recipient or reset token', async () => {
    const email='createyourbusiness6@gmail.com';
    const db:any={user:{findUnique:jest.fn().mockResolvedValue({id:'u-1',email})},passwordResetToken:{deleteMany:jest.fn().mockResolvedValue({count:0}),create:jest.fn().mockResolvedValue({})}};
    const mail:any={sendAccountLink:jest.fn().mockResolvedValue(undefined)};
    const controller:any=new AuthController(db,mail);
    const log=jest.spyOn(controller.logger,'log').mockImplementation(()=>undefined);
    const result=await controller.forgotPassword({email} as any);
    expect(result).toEqual({ok:true,message:'If the account exists, a password reset link will be sent.'});
    expect(mail.sendAccountLink).toHaveBeenCalledWith(email,expect.any(String),'reset');
    const logged=log.mock.calls.map(call=>String(call[0])).join('\n');
    expect(logged).toContain('password_reset_email_submitted');
    expect(logged).not.toContain(email);
    expect(logged).not.toContain(mail.sendAccountLink.mock.calls[0][1]);
  });

  it('preserves prior reset links and deletes only the undelivered token when SMTP fails', async () => {
    const email='owner@example.com';
    const db:any={
      user:{findUnique:jest.fn().mockResolvedValue({id:'u-1',email})},
      passwordResetToken:{create:jest.fn().mockResolvedValue({}),deleteMany:jest.fn().mockResolvedValue({count:1})},
    };
    const mail:any={sendAccountLink:jest.fn().mockRejectedValue(Object.assign(new Error('SMTP unavailable'),{code:'EAUTH'}))};
    const controller:any=new AuthController(db,mail);
    const log=jest.spyOn(controller.logger,'error').mockImplementation(()=>undefined);

    await expect(controller.forgotPassword({email} as any)).resolves.toEqual({ok:true,message:'If the account exists, a password reset link will be sent.'});

    const undeliveredHash=db.passwordResetToken.create.mock.calls[0][0].data.tokenHash;
    expect(db.passwordResetToken.deleteMany).toHaveBeenCalledTimes(1);
    expect(db.passwordResetToken.deleteMany).toHaveBeenCalledWith({where:{tokenHash:undeliveredHash}});
    expect(db.passwordResetToken.deleteMany.mock.calls[0][0].where).not.toHaveProperty('userId');
    expect(mail.sendAccountLink).toHaveBeenCalledWith(email,expect.any(String),'reset');
    expect(log.mock.calls.map(call=>String(call[0])).join('\n')).not.toContain(email);
    expect(log.mock.calls.map(call=>String(call[0])).join('\\n')).not.toContain(mail.sendAccountLink.mock.calls[0][1]);
  });

  it('does not consume an expired password-reset token', async () => {
    const db:any={passwordResetToken:{findUnique:jest.fn().mockResolvedValue({userId:'u-1',expiresAt:new Date(Date.now()-1000)})},$transaction:jest.fn()};
    await expect(new AuthController(db,{} as any).resetPassword({token:'c'.repeat(43),password:'a-new-secure-password'} as any)).rejects.toThrow('invalid or expired');
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('reports Google sign-in as unconfigured instead of bypassing provider checks', async () => {
    const previous=process.env.GOOGLE_CLIENT_ID;delete process.env.GOOGLE_CLIENT_ID;
    await expect(new AuthController({} as any,{} as any).googleSignIn({idToken:'a'.repeat(30),acceptedTerms:true} as any,{cookie:jest.fn()} as any)).rejects.toThrow('Google sign-in is not configured');
    if(previous!==undefined)process.env.GOOGLE_CLIENT_ID=previous;
  });

  it('updates the password and invalidates every session when a reset token is consumed', async () => {
    const token='a'.repeat(43), record={userId:'u-1',expiresAt:new Date(Date.now()+60_000)};
    const tx:any={passwordResetToken:{deleteMany:jest.fn().mockResolvedValue({count:1})},user:{update:jest.fn().mockResolvedValue({})},session:{deleteMany:jest.fn().mockResolvedValue({count:2})}};
    const db:any={passwordResetToken:{findUnique:jest.fn().mockResolvedValue(record)},$transaction:jest.fn(callback=>callback(tx))};
    await expect(new AuthController(db,{} as any).resetPassword({token,password:'a-new-secure-password'} as any)).resolves.toEqual({reset:true});
    expect(tx.passwordResetToken.deleteMany).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({tokenHash:tokenHash(token),expiresAt:expect.any(Object)})}));
    expect(tx.session.deleteMany).toHaveBeenCalledWith({where:{userId:'u-1'}});
  });

  it('rejects a reset token after another request has already consumed it', async () => {
    const token='b'.repeat(43), record={userId:'u-1',expiresAt:new Date(Date.now()+60_000)};
    const tx:any={passwordResetToken:{deleteMany:jest.fn().mockResolvedValue({count:0})},user:{update:jest.fn()},session:{deleteMany:jest.fn()}};
    const db:any={passwordResetToken:{findUnique:jest.fn().mockResolvedValue(record)},$transaction:jest.fn(callback=>callback(tx))};
    await expect(new AuthController(db,{} as any).resetPassword({token,password:'a-new-secure-password'} as any)).rejects.toThrow('invalid or expired');
    expect(tx.user.update).not.toHaveBeenCalled();
  });

  it('rejects bearer tokens so sessions are only accepted from HttpOnly cookies', async () => {
    const db:any={session:{findUnique:jest.fn()}};
    const req:any={headers:{authorization:'Bearer test-token'}};
    const context:any={switchToHttp:()=>({getRequest:()=>req})};
    await expect(new SessionGuard(db).canActivate(context)).rejects.toThrow('Sign in required');
    expect(db.session.findUnique).not.toHaveBeenCalled();
  });

  it('rotates an existing browser bearer session into an HttpOnly cookie session', async () => {
    const old={id:'session-1',userId:'u-1',expiresAt:new Date(Date.now()+60_000),user:{id:'u-1',email:'owner@example.com',emailVerifiedAt:new Date(),role:'OWNER'}};
    const tx:any={session:{findUnique:jest.fn().mockResolvedValue(old),deleteMany:jest.fn().mockResolvedValue({count:1}),create:jest.fn().mockResolvedValue({})}};
    const db:any={$transaction:jest.fn(callback=>callback(tx))},res:any={cookie:jest.fn()},previous=process.env.NODE_ENV;process.env.NODE_ENV='production';
    const result=await new AuthController(db,{} as any).migrateLegacySession({sessionToken:'legacy-session-token-value-1234567890'} as any,res);
    if(previous===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=previous;
    expect(result).toEqual({id:'u-1',email:'owner@example.com',emailVerified:true,role:'OWNER'});
    expect(tx.session.deleteMany).toHaveBeenCalledWith({where:{id:'session-1',expiresAt:expect.objectContaining({gt:expect.any(Date)})}});
    expect(tx.session.create.mock.calls[0][0].data.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(res.cookie).toHaveBeenCalledWith('getcyb_session',expect.any(String),expect.objectContaining({httpOnly:true,secure:true}));
  });

  it('rejects expired session cookies', async () => {
    const db:any={session:{findUnique:jest.fn().mockResolvedValue({expiresAt:new Date(Date.now()-1000),user:{id:'u-1'}})}};
    const req:any={cookies:{getcyb_session:'expired-token'}};
    const context:any={switchToHttp:()=>({getRequest:()=>req})};
    await expect(new SessionGuard(db).canActivate(context)).rejects.toThrow('Session expired');
  });

  it('scopes order updates to the signed-in owner business', async () => {
    const tx:any={order:{findFirst:jest.fn().mockResolvedValue(null),updateMany:jest.fn(),findUnique:jest.fn()}};
    const db:any={
      business:{findFirst:jest.fn().mockResolvedValue({id:'business-owned'})},
      $transaction:jest.fn(async(callback:any)=>callback(tx)),
    };
    await expect(new OrderController(db).updateStatus({user:{id:'owner-1'},params:{id:'another-business-order'}} as any,{status:'delivered'} as any)).rejects.toThrow('Order not found');
    expect(db.business.findFirst).toHaveBeenCalledWith({where:{ownerId:'owner-1'}});
    expect(db.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.order.findFirst).toHaveBeenCalledWith({where:{id:'another-business-order',businessId:'business-owned'}});
    expect(tx.order.updateMany).not.toHaveBeenCalled();
    expect(tx.order.findUnique).not.toHaveBeenCalled();
  });

  it('rejects unsafe published links and strips private root fields', () => {
    const model={brandName:'GETCYB Store',privateOwnerEmail:'owner@example.com',pages:[{id:'home',slug:'',sections:[{id:'cta',type:'button',href:'javascript:alert(1)'}]}]};
    expect(()=>validateWebsite(model,true)).toThrow('safe link');
    const safe={...model,pages:[{id:'home',slug:'',sections:[{id:'cta',type:'button',href:'https://example.com'}]}]};
    expect(publicWebsite(validateWebsite(safe,true))).not.toHaveProperty('privateOwnerEmail');
  });

  it('accepts nested containers, responsive columns, video, and CTA sections', () => {
    const model={brandName:'GETCYB Store',pages:[{id:'home',slug:'',title:'Home',sections:[
      {id:'columns',type:'columns',columnCount:2,children:[{id:'cta',type:'cta',title:'Start',href:'https://example.com'},{id:'video',type:'video',media:[]}]},
      {id:'container',type:'container',children:[{id:'text',type:'text',body:'Hello'}]},
    ]}]};
    expect(validateWebsite(model,true).pages[0].sections).toHaveLength(2);
    expect(()=>validateWebsite({...model,pages:[{...model.pages[0],sections:[{id:'bad',type:'columns',children:[{id:'bad-child',type:'unknown'}]}]}]},true)).toThrow('Invalid or duplicate section');
  });

  it('validates navigation targets and publishes custom labels and external links',()=>{
    const model={brandName:'GETCYB Store',pages:[{id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero'}]},{id:'about',slug:'about',title:'About',sections:[{id:'about',type:'text'}]}],navigation:[{id:'nav-home',type:'page',pageId:'home',label:'Welcome'},{id:'nav-about',type:'page',pageId:'about',label:'Our story'},{id:'nav-social',type:'external',label:'Instagram',href:'https://instagram.com/cyb'}]};
    const published=publicWebsite(validateWebsite(model,true)) as any;expect(published.navigation[1].label).toBe('Our story');expect(published.navigation[2].href).toBe('https://instagram.com/cyb');
    expect(()=>validateWebsite({...model,navigation:[...model.navigation,{id:'bad',type:'page',pageId:'deleted'}]},true)).toThrow('no longer exists');
    expect(()=>validateWebsite({...model,navigation:[{id:'bad',type:'external',label:'Bad',href:'javascript:alert(1)'}]},true)).toThrow('HTTP or HTTPS');
  });

  it('rejects a stale draft revision before writing', async () => {
    const db:any={business:{findFirst:jest.fn().mockResolvedValue({id:'owned-business'})},website:{findUnique:jest.fn().mockResolvedValue({revision:5}),updateMany:jest.fn()}};
    const controller=new WebsiteController(db);
    await expect(controller.saveDraft({user:{id:'owner'}} as any,{model:{brandName:'Draft',sections:[]},expectedRevision:4} as any)).rejects.toThrow('changed in another session');
    expect(db.website.updateMany).not.toHaveBeenCalled();
  });

  it('uses a revision compare-and-swap for draft writes', async () => {
    const db:any={business:{findFirst:jest.fn().mockResolvedValue({id:'owned-business'})},website:{findUnique:jest.fn().mockResolvedValueOnce({revision:5}).mockResolvedValueOnce({revision:6}),updateMany:jest.fn().mockResolvedValue({count:1})}};
    const controller=new WebsiteController(db);
    await controller.saveDraft({user:{id:'owner'}} as any,{model:{brandName:'Draft',sections:[]},expectedRevision:5} as any);
    expect(db.website.updateMany).toHaveBeenCalledWith({where:{businessId:'owned-business',revision:5},data:{draft:{brandName:'Draft',sections:[]},revision:{increment:1}}});
  });
});


describe('multi-store ownership and selection', () => {
  it('scopes the selected store lookup to the authenticated owner', async () => {
    const db:any={business:{findFirst:jest.fn().mockResolvedValue(null)}};
    const req:any={user:{id:'owner-1'},get:jest.fn().mockReturnValue('foreign-store')};
    await expect(new BusinessController(db).mine(req)).resolves.toBeNull();
    expect(db.business.findFirst).toHaveBeenCalledWith({where:{ownerId:'owner-1',id:'foreign-store'},include:{website:true}});
  });

  it('lists only stores owned by the authenticated merchant', async () => {
    const row={id:'store-1',name:'My store',slug:'my-store',category:'general',createdAt:new Date(),website:{published:{}}};
    const db:any={business:{findMany:jest.fn().mockResolvedValue([row])}};
    const result=await new BusinessController(db).stores({user:{id:'owner-1'}} as any);
    expect(db.business.findMany).toHaveBeenCalledWith({where:{ownerId:'owner-1'},include:{website:true},orderBy:{createdAt:'asc'}});
    expect(result).toEqual([{id:'store-1',name:'My store',slug:'my-store',category:'general',createdAt:row.createdAt,published:true}]);
  });

  it('creates another store under the signed-in owner with an isolated website', async () => {
    const created={id:'store-2',ownerId:'owner-1',name:'Second Store',slug:'second-store',category:'general'};
    const db:any={business:{count:jest.fn().mockResolvedValue(1),findUnique:jest.fn().mockResolvedValue(null),create:jest.fn().mockResolvedValue(created)}};
    await expect(new BusinessController(db).createStore({user:{id:'owner-1'}} as any,{name:'Second Store',slug:'second-store',category:'general',settings:{themeColor:'#112233'}} as any)).resolves.toEqual(created);
    expect(db.business.create).toHaveBeenCalledWith({data:expect.objectContaining({ownerId:'owner-1',name:'Second Store',slug:'second-store',settings:expect.objectContaining({storeName:'Second Store',storeUrl:'second-store',themeColor:'#112233'}),website:{create:{}}})});
  });
});

describe('Email ownership', () => {
  it('cannot upgrade an unverified legacy session', async () => {
    const old={expiresAt:new Date(Date.now()+60_000),user:{emailVerifiedAt:null}};
    const tx:any={session:{findUnique:jest.fn().mockResolvedValue(old),create:jest.fn()}};
    const db:any={$transaction:jest.fn(callback=>callback(tx))};
    await expect(new AuthController(db,{} as any).migrateLegacySession({sessionToken:'legacy-session-token-value-1234567890'}, {cookie:jest.fn()} as any)).rejects.toThrow('Session expired');
    expect(tx.session.create).not.toHaveBeenCalled();
  });

  it('consumes the token once, revokes older sessions and rejects replay', async () => {
    const token='a'.repeat(43), record={userId:'owner',user:{email:'owner@example.test'},tokenHash:tokenHash(token),expiresAt:new Date(Date.now()+60_000)};
    const tx:any={user:{updateMany:jest.fn().mockResolvedValueOnce({count:1}).mockResolvedValue({count:0})},
      session:{deleteMany:jest.fn()},verificationToken:{deleteMany:jest.fn().mockResolvedValue({count:1})}};
    const db:any={user:{findUnique:jest.fn().mockResolvedValue({id:'owner',emailVerifiedAt:new Date()})},verificationToken:{findUnique:jest.fn().mockResolvedValue(record)},$transaction:jest.fn(callback=>callback(tx))};
    const controller=new AuthController(db,{} as any);
    await expect(controller.verifyEmail({token})).resolves.toEqual({verified:true,emailVerified:true});
    expect(tx.user.updateMany).toHaveBeenCalledWith({where:{id:'owner',email:'owner@example.test',emailVerifiedAt:null},data:{emailVerifiedAt:expect.any(Date)}});
    expect(tx.session.deleteMany).toHaveBeenCalledWith({where:{userId:'owner'}});
    await expect(controller.verifyEmail({token})).rejects.toThrow('invalid or expired');
  });

  it.each([
    { id: 'owner', emailVerifiedAt: null },
    { id: 'other', emailVerifiedAt: new Date() },
  ])('refuses success when the login lookup cannot prove the verified owner', async account => {
    const token = 'v'.repeat(43);
    const record = { userId: 'owner', user: { email: 'a+test@example.test' },
      tokenHash: tokenHash(token), expiresAt: new Date(Date.now()+60000) };
    const tx = { user: { updateMany: async () => ({count: 1}) },
      verificationToken: { deleteMany: async () => ({count: 1}) }, session: { deleteMany: jest.fn() } };
    const db: any = { verificationToken: { findUnique: async () => record },
      $transaction: (callback: any) => callback(tx), user: { findUnique: async () => account } };
    await expect(new AuthController(db, {} as any).verifyEmail({ token })).rejects.toThrow('Unable to confirm');
  });

  it('rejects expired links before changing account state', async () => {
    const db:any={verificationToken:{findUnique:jest.fn().mockResolvedValue({expiresAt:new Date(0)})},$transaction:jest.fn()};
    await expect(new AuthController(db,{} as any).verifyEmail({token:'b'.repeat(43)})).rejects.toThrow('invalid or expired');
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it('keeps earlier usable links and a neutral response when resend fails', async () => {
    const user={email:'owner@example.com',id:'u',emailVerifiedAt:null};
    const db:any={user:{findUnique:jest.fn().mockResolvedValue(user)},verificationToken:{create:jest.fn(),deleteMany:jest.fn()}};
    const mail:any={sendAccountLink:jest.fn().mockRejectedValue(new Error('SMTP unavailable'))};
    const controller=new AuthController(db,mail);
    await expect(controller.resendVerification({email:user.email})).resolves.toEqual({ok:true});
    expect(db.verificationToken.deleteMany).toHaveBeenNthCalledWith(1,{where:{userId:user.id,expiresAt:{lte:expect.any(Date)}}});
    expect(db.verificationToken.deleteMany).toHaveBeenNthCalledWith(2,{where:{tokenHash:tokenHash(mail.sendAccountLink.mock.calls[0][1])}});
    db.user.findUnique.mockResolvedValue(null);
    await expect(controller.resendVerification({email:user.email})).resolves.toEqual({ok:true});
    expect(mail.sendAccountLink).toHaveBeenCalledTimes(1);
  });
});
