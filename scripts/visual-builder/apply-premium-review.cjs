// Apply bounded visual suggestions to a copy of the generated document.
// This tool cannot change text, links, merchant records, or asset ownership.
const fs=require('node:fs'),path=require('node:path');
const {applyWebsiteVisualReview}=require('../../backend/dist/website-visual-review');
const {bindMerchantProductPages}=require('../../backend/dist/flexible-website-generator');
const fixtures=require('../../tests/fixtures/rich-merchant-catalogs.cjs');
const root=path.resolve('artifacts/visual-builder/rich-live');
const run=fs.readFileSync('artifacts/visual-builder/premium-live/current-run','utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
for(const site of ['fashion','jewelry','restaurant','technology']){
 const dir=path.join(root,run,site),model=JSON.parse(fs.readFileSync(path.join(dir,'generated.json')));
 const file=path.join(dir,'visual-review.json');
 const review=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
 const {model:corrected,changes}=applyWebsiteVisualReview(model,review?.corrections);
 const before=JSON.stringify(corrected);
 bindMerchantProductPages(corrected,Array.isArray(fixtures[site])?fixtures[site]:[]);
 if(JSON.stringify(corrected)!==before)changes.push({action:'bind-native-product-pages',reason:'Use the matching merchant product record and its own gallery.'});
 const target=path.join(root,run,'replay',site);fs.mkdirSync(target,{recursive:true});
 fs.writeFileSync(path.join(target,'generated.json'),JSON.stringify(corrected,null,2));
 fs.writeFileSync(path.join(target,'applied-corrections.json'),JSON.stringify(changes,null,2));
 console.log(site,changes.length,'visual changes');
}
