// Exercise the exact runner with a fully mocked provider. No network is available.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const os=require('node:os'), path=require('node:path'), {createRequire}=require('node:module');
const source=fs.readFileSync(process.argv[2]||'/private/tmp/cyb-approved-pilot.cjs','utf8');
const localRequire=createRequire(path.resolve('backend/package.json'));
function run(rateLimits) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cyb-pilot-test-'));
  let output='', requests=0;
  const processStub={env:{RENDER_SERVICE_ID:'srv-dbf7a6u7bikc73cevhjg',
    PUBLIC_APP_URL:'https://getcyb-staging-web.onrender.com',OPENAI_API_KEY:'mock-only'},
    stdout:{write:s=>{output+=s;}},cwd:()=>process.cwd()};
  const fetch=async (url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert.equal(options.headers.Authorization,'Bearer mock-only');
    requests++;
    if(requests<=rateLimits) return {ok:false,status:429};
    const body=JSON.parse(options.body);
    const edit=body.input.startsWith('Existing editable website JSON:');
    let result={industry:'jewelry',features:{},pages:{home:{heading:'Pearl restoration',intro:'Discuss strand assessment.'},
      about:{heading:'Our approach',intro:'Discuss the strand.'},offering:{heading:'Restoration',intro:'Ask about restringing.',highlights:[]},
      contact:{heading:'Contact',intro:'Send an inquiry.'}}};
    if(edit) {
      const model=JSON.parse(body.input.split('\n')[1]);
      result={operations:[{type:'update_section',pageId:'home',sectionId:model.pages[0].sections[0].id,
        fields:{title:'Discuss pearl restoration'}}]};
    }
    return {ok:true,json:async()=>({model:'gpt-5.4-mini-2026-03-17',status:'completed',
      output_text:JSON.stringify(result),usage:{input_tokens:2000,output_tokens:700}})};
  };
  const script=source.replace('/tmp/cyb-pr124-gpt54mini-20261220-v1.lock',dir+'/lock');
  return new Promise((resolve,reject)=>{
    processStub.stdout.write=s=>{output+=s;};
    const sandbox={require:localRequire,process:processStub,Buffer,AbortSignal,fetch,
      setTimeout:fn=>setTimeout(fn,0)};
    try { vm.runInNewContext(script,sandbox); } catch(error) {reject(error);return;}
    const poll=()=>{
      if(processStub.exitCode===1||output.includes('"event":"finished"')) {
        const events=output.trim().split('\n').map(line=>JSON.parse(line.slice('CYB_PILOT_EVENT '.length)));
        fs.rmSync(dir,{recursive:true,force:true});resolve({events,requests,exitCode:processStub.exitCode});
      } else setTimeout(poll,10);
    };
    poll();
  });
}
(async()=>{
  const success=await run(2), end=success.events.at(-1);
  assert.equal(success.requests,22);assert.equal(end.event,'finished');
  assert.equal(end.generations,10);assert.equal(end.edits,10);assert.equal(end.retries,2);
  assert.equal(end.reservedMicroUsd,1210000);
  const stopped=await run(3);
  assert.equal(stopped.requests,3);assert.equal(stopped.events.at(-1).event,'stopped');
  console.log('Mock pilot passed: 10 generations, 10 edits, 2 retries, capped at $1.21.');
})().catch(error=>{console.error(error);process.exitCode=1;});
