import { MailService } from '../src/mail';

const keys=['SMTP_HOST','SMTP_PORT','SMTP_USER','SMTP_PASSWORD','MAIL_FROM'] as const;
function withEnv(values:Record<string,string|undefined>,run:()=>Promise<void>) {
  const previous=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
  for(const key of keys)if(values[key]===undefined)delete process.env[key];else process.env[key]=values[key];
  return run().finally(()=>{for(const key of keys)if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];});
}

describe('staging SMTP diagnostics',()=>{
  it('reports missing variable names only, without attempting a connection',async()=>withEnv({SMTP_HOST:'smtp.gmail.com',SMTP_PORT:'587',SMTP_USER:'sender@example.com',SMTP_PASSWORD:'',MAIL_FROM:undefined},async()=>{
    const service=new MailService();
    await expect(service.verifySmtp()).resolves.toEqual(expect.objectContaining({configured:false,missing:['SMTP_PASSWORD'],passwordConfigured:false,authenticated:false,failure:'missing_configuration'}));
  }));

  it('confirms authenticated SMTP using flags only and never returns credential values',async()=>withEnv({SMTP_HOST:'smtp.gmail.com',SMTP_PORT:'587',SMTP_USER:'sender@example.com',SMTP_PASSWORD:'test-secret',MAIL_FROM:'sender@example.com'},async()=>{
    const service:any=new MailService();service.transporter={verify:jest.fn().mockResolvedValue(true)};
    const result=await service.verifySmtp();
    expect(result).toEqual({configured:true,missing:[],gmailHost:true,supportedPort:true,smtpUserConfigured:true,passwordConfigured:true,mailFromConfigured:true,authenticated:true,failure:null});
    expect(JSON.stringify(result)).not.toContain('test-secret');
    expect(JSON.stringify(result)).not.toContain('sender@example.com');
  }));

  it('categorizes SMTP authentication failures without returning provider text',async()=>withEnv({SMTP_HOST:'smtp.gmail.com',SMTP_PORT:'587',SMTP_USER:'sender@example.com',SMTP_PASSWORD:'test-secret',MAIL_FROM:undefined},async()=>{
    const service:any=new MailService();service.transporter={verify:jest.fn().mockRejectedValue(Object.assign(new Error('credentials rejected: test-secret'),{code:'EAUTH',responseCode:535}))};
    const result=await service.verifySmtp();
    expect(result).toEqual(expect.objectContaining({authenticated:false,failure:'authentication_failed',errorCode:'EAUTH',responseCode:535}));
    expect(JSON.stringify(result)).not.toContain('test-secret');
    expect(JSON.stringify(result)).not.toContain('credentials rejected');
  }));
});

it('keeps staging verification secrets out of HTTP URLs and preserves the reset flow', async () => {
  const original = process.env;
  const mail = new MailService();
  const destinations: URL[] = [];
  Object.assign(mail, { transporter: { sendMail: async ({ text }: {text: string}) => {
    destinations.push(new URL(text.split('secure link: ')[1].split('\n')[0]));
  } } });
  try {
    process.env = { ...original, PUBLIC_APP_URL: 'https://getcyb-staging-web.onrender.com/',
      RENDER_SERVICE_ID: 'srv-dbf7a6u7bikc73cevhjg' };
    await mail.sendAccountLink('fixture@example.test', 'synthetic', 'verify');
    await mail.sendAccountLink('fixture@example.test', 'synthetic', 'reset');
    expect(destinations[0].pathname).toBe('/verify-email');
    expect(destinations[0].search === '').toBe(true);
    expect(new URLSearchParams(destinations[0].hash.slice(1)).has('token')).toBe(true);
    expect(destinations[1].pathname).toBe('/reset-password');
    expect(destinations[1].searchParams.has('token')).toBe(true);
  } finally {
    process.env = original;
  }
});

it('restricts the local inbox to the isolated test database and app',async()=>{
  const previous=process.env;
  try {
    process.env={...previous,NODE_ENV:'production',CYB_LOCAL_QA:'true',
      DATABASE_URL:'postgresql://qa@127.0.0.1:55440/cyb_e2e',
      PUBLIC_APP_URL:'http://127.0.0.1:4174',CYB_LOCAL_MAIL_INBOX:'/tmp/cyb-inbox-test-denied'};
    await expect(new MailService().sendAccountLink('fixture@example.test','synthetic','verify')).rejects.toThrow('Local inbox is unavailable');
    process.env={...process.env,NODE_ENV:'test',DATABASE_URL:'postgresql://qa@example.com:5432/cyb_e2e'};
    await expect(new MailService().sendAccountLink('fixture@example.test','synthetic','verify')).rejects.toThrow('Local inbox is unavailable');
  } finally {process.env=previous;}
});
