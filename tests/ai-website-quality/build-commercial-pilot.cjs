// Rebuild the reviewed staging-shell artifact using the backend TypeScript compiler.
const ts = require('../../backend/node_modules/typescript');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const modules = {
  'ai-website-builder':'backend/src/ai-website-builder.ts',
  'ai-website':'backend/src/ai-website.ts',
  'ai-builder-schema':'backend/src/ai-builder-schema.ts',
  'ai-color':'backend/src/ai-color.ts',
  'website-policy':'backend/src/website-policy.ts',
  'form-policy':'backend/src/form-policy.ts',
  'pilot':'tests/ai-website-quality/commercial-pilot.ts'
};
let output = "'use strict';\nconst factories = {\n";
for (const [name, file] of Object.entries(modules)) {
  const source = fs.readFileSync(path.join(root,file),'utf8');
  const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,removeComments:true}}).outputText;
  output += JSON.stringify(name) + ': function(module,exports,require){\n' + js + '\n},\n';
}
output += `};\nconst cache = {};\nfunction load(name) {
  if (cache[name]) return cache[name].exports;
  const mod = {exports:{}}; cache[name] = mod;
  factories[name](mod,mod.exports,request => {
    if (request.startsWith('.')) {
      const key = request.split('/').pop();
      if (factories[key]) return load(key);
    }
    return require(request);
  });
  return mod.exports;
}\nload('pilot');\n`;
fs.writeFileSync(path.join(__dirname,'pilot/commercial-pilot.cjs'),output);
