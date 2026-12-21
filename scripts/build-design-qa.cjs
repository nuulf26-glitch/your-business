// Only the isolated commercial QA build includes the public synthetic preview.
const {spawnSync} = require('node:child_process');
const fs = require('node:fs');
if (process.env.CYB_COMMERCIAL_QA !== 'true' && process.env.CYB_BUILD_DESIGN_QA !== 'true') process.exit(0);
require('../tests/design-qa/generate.cjs');
require('../tests/design-qa/synthetic-build.cjs');
const result = spawnSync(process.execPath,['node_modules/vite/bin/vite.js','build','--config','vite.design-qa.config.js'],{stdio:'inherit'});
if(result.status !== 0) process.exit(result.status || 1);
fs.cpSync('public/images/editorial','dist/qa-design/images/editorial',{recursive:true,filter:source=>!source.endsWith('.json')});
