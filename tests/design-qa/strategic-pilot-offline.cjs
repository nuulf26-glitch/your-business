// Exercise the exact staging runner without network or database access.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const path=require('node:path');
const localRequire=createRequire(path.resolve(__dirname,'strategic-pilot.cjs'));
const source=fs.readFileSync(path.join(__dirname,'strategic-pilot.cjs'),'utf8');
async function run({duplicate=false,limited=0}={}) {
  let total=0,requests=0,output='',started=false;
  class Client {
    async connect() {}
    async end() {}
    async query(sql,args) {
      if(sql.includes('current_database'))return {rows:[{name:'getcyb_staging_db'}]};
      if(sql.startsWith('INSERT')){if(duplicate)return {rowCount:0};started=true;return {rowCount:1};}
      if(sql.includes('+"totalHits"')||sql.includes('"totalHits"+$2')){
        const next=total+args[1];if(next>args[2])return {rowCount:0};
        total=next;return {rowCount:1};
      }
      if(sql.includes('"totalHits"-$2')){total-=args[1];return {rowCount:1};}
      throw Error('Unexpected query '+sql);
    }
  }
  const proc={argv:[],env:{RENDER_SERVICE_ID:'srv-dbf7a6u7bikc73cevhjg',
    PUBLIC_APP_URL:'https://getcyb-staging-web.onrender.com',OPENAI_API_KEY:'mock',
    DATABASE_URL:'postgresql://mock/getcyb_staging_db'},stdout:{write:s=>{output+=s;}}};
  const fakeFetch=async(url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert.ok(started);
    requests++;
    if(requests<=limited)return {ok:false,status:429};
    const b=JSON.parse(options.body);
    assert.ok(['gpt-5.4-mini-2026-03-17','gpt-6.2-sol'].includes(b.model));
    assert.equal(b.reasoning.effort,b.model==='gpt-6.2-sol'?'low':'none');
    let result;
    if(b.text.format.name==='cyb_layout'){
      result={pages:JSON.parse(b.input).inventory.map(p=>({pageId:p.pageId,
        blocks:[{layout:'stack',sectionIds:p.sections.map(s=>s.id)}]}))};
    } else if(b.text.format.name==='cyb_edit'){
      const input=JSON.parse(b.input),page=input.inventory.find(p=>p.id===(input.request.startsWith('Change')?'about':'contact'));
      const section=page.sections.find(s=>s.type==='heading'||s.type==='about'||s.type==='contact')||page.sections[0];
      result={operations:[{type:'update_section',pageId:page.id,sectionId:section.id,fields:{title:'Updated'}}]};
    } else {
      const arabic=JSON.stringify(b.input).includes('فناء');
      const website={industry:arabic?'restaurant':'jewelry',features:{commerce:false,booking:false,menu:arabic,portfolio:false},
        palette:{primaryColor:'#445566',backgroundColor:'#ffffff',textColor:'#222222',headingFont:'Georgia',bodyFont:'Arial'},
        design:{composition:'gallery'},pages:{home:{heading:'Silver studio',intro:'Design inquiries'},
        about:{heading:'Design',intro:'Discuss the process'},offering:{heading:'Commissions',intro:'Discuss ideas',highlights:[]},
        contact:{heading:'Contact',intro:'Ask a question'}}};
      result=b.text.format.name==='cyb_direction'?{website,understanding:{audience:'Visitors',goal:'Inquiry',suppliedFacts:[],missingFacts:[]},
        direction:{concept:'Study',typography:'Serif',composition:'Editorial',imagery:'Silver'}}:website;
    }
    return {ok:true,json:async()=>({model:b.model,status:'completed',output_text:JSON.stringify(result),
      usage:{input_tokens:1000,output_tokens:500}})};
  };
  await new Promise(resolve=>{
    const sandbox={require:n=>n==='pg'?{Client}:localRequire(n),process:proc,Buffer,URL,AbortSignal,
      fetch:fakeFetch,setTimeout:fn=>setTimeout(fn,0)};
    vm.runInNewContext(source,sandbox);
    const poll=()=>{if(proc.exitCode||output.includes('"event":"finished"'))resolve();else setTimeout(poll,10);};
    poll();
  });
  const events=output.trim().split('\n').map(s=>JSON.parse(s.slice('CYB_STRATEGIC_EVENT '.length)));
  return {events,requests,total,exitCode:proc.exitCode};
}
(async()=>{
  const ok=await run({limited:2});
  assert.equal(ok.events.at(-1).event,'finished',JSON.stringify(ok.events.at(-1)));
  assert.equal(ok.requests,22);
  assert.equal(ok.events.filter(e=>e.event==='complete').length,8);
  assert.deepEqual(ok.events.at(-1).counts,{generation:8,layout:4,edit:8});
  const duplicate=await run({duplicate:true});
  assert.equal(duplicate.requests,0);
  assert.equal(duplicate.events.at(-1).event,'stopped');
  const stopped=await run({limited:3});
  assert.equal(stopped.requests,3);
  assert.equal(stopped.events.at(-1).event,'stopped');
  console.log('Mock comparison passed with retry, duplicate run and failure checks.');
})().catch(e=>{console.error(e);process.exitCode=1;});
