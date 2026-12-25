const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');

test('the durable local pause prevents a new provider dispatch and reservation',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cyb-pause-test-'));
  try{
    fs.mkdirSync(path.join(dir,'.local-qa'));
    fs.writeFileSync(path.join(dir,'.local-qa','paid-generation-paused'),'paused');
    const provider=path.resolve(__dirname,'../../scripts/local-qa/live-provider.cjs');
    const script=`
      global.fetch=async()=>{throw Error('External fetch must not run')};
      require(${JSON.stringify(provider)});
      fetch('https://api.openai.com/v1/responses',{method:'POST',body:JSON.stringify({
        model:'gpt-5.4-mini-2026-03-17',max_output_tokens:100,input:'Test'
      })}).then(()=>process.exit(2)).catch(error=>{
        const {DatabaseSync}=require('node:sqlite');
        const db=new DatabaseSync('artifacts/visual-builder/budget.sqlite',{readOnly:true});
        const n=db.prepare('SELECT count(*) n FROM reservations').get().n;db.close();
        global.__CYB_CLOSE_LOCAL_PROVIDER__();
        process.exit(error.beforeDispatch===true&&n===0?0:3);
      });`;
    const child=spawnSync(process.execPath,['-e',script],{cwd:dir,encoding:'utf8',timeout:10000,
      env:{PATH:process.env.PATH,NODE_ENV:'test',CYB_LOCAL_LIVE_QA:'true',
        DATABASE_URL:'postgresql://qa@127.0.0.1:55440/cyb_live_qa',
        OPENAI_API_KEY:'staging-bridge-only',CYB_LOCAL_QA_UNMIRRORED_HOLDS_MICROS:'128464'}});
    assert.equal(child.status,0,child.stderr);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
