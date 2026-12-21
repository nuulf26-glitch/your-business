const ts = require('../../backend/node_modules/typescript');
const fs = require('node:fs');
const path = require('node:path');
const root=path.resolve(__dirname,'../..');
const modules=['copy-policy','ai-website-builder','ai-website','ai-builder-schema','ai-color','website-policy',
  'form-policy','builder-editorial','builder-composition','builder-strategy'];
let output="'use strict';\nconst factories={\n";
for(const name of modules) {
  const source=fs.readFileSync(path.join(root,'backend/src',name+'.ts'),'utf8');
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,removeComments:true}}).outputText;
  output+=JSON.stringify(name)+':function(module,exports,require){\n'+js+'\n},\n';
}
output+=`}; const cache={};
const {createRequire}=require('node:module');
const external=(name)=>{const resolved=require.resolve(name,{paths:[process.cwd(),process.cwd()+'/backend','/opt/render/project/src/backend','/opt/render/project/src']});return require(resolved);};
function load(name){if(cache[name])return cache[name].exports;const mod={exports:{}};cache[name]=mod;
  factories[name](mod,mod.exports,request=>{const key=request.split('/').pop();return request.startsWith('.')&&factories[key]?load(key):external(request);});return mod.exports;}
const {BUILDER_INSTRUCTIONS,buildAiWebsite}=load('ai-website-builder');
const {AI_BUILDER_SCHEMA}=load('ai-builder-schema');
const {applyAiWebsiteOperations}=load('ai-website');
`;
output+=fs.readFileSync(path.join(__dirname,'paid-pilot.cjs'),'utf8');
fs.writeFileSync(process.argv[2]||'/private/tmp/cyb-approved-pilot.cjs',output,{mode:0o600});
