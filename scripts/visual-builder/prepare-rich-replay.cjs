// Reapply general deterministic rendering repairs to the saved live outputs.
// This does not contact a provider or alter the original generated documents.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve('artifacts/visual-builder/rich-live'),run=fs.readFileSync(path.join(root,'current-run'),'utf8').trim();
if(!/^[a-f0-9]{32}$/.test(run))throw Error('Invalid run.');
const cases=require('../../tests/isolated-backend/rich-cases.cjs'),fixtures=require('../../tests/fixtures/rich-merchant-catalogs.cjs');
const {merchantDesignContext}=require('../../backend/dist/merchant-design-context');
const {completeCommerceJourneys,completeIndustryJourneys}=require('../../backend/dist/flexible-website-generator');
const {validateWebsite}=require('../../backend/dist/website-policy');
for(const c of cases){
 const source=path.join(root,run,c.key,'generated.json');
 const model=JSON.parse(fs.readFileSync(source,'utf8')),fixture=fixtures[c.key],products=Array.isArray(fixture)?fixture:[];
 const catalog=Array.isArray(fixture)?{currency:'USD'}:fixture;
 const merchant={name:c.name,brief:c.brief,language:'en',industry:c.category,assets:[],catalogContext:merchantDesignContext(products,catalog),
  capabilities:{commerce:!!products.length,productCount:products.length,featured:!!products.length,menu:!!catalog.menu?.length,
   booking:!!catalog.tables?.length,hours:!!catalog.hours,plans:!!catalog.plans?.length,integrations:!!catalog.integrations?.length,
   projects:!!catalog.projects?.length,useCases:!!catalog.useCases?.length,services:!!catalog.services?.length}};
 const fixed=validateWebsite(completeIndustryJourneys(completeCommerceJourneys(model,merchant),merchant),true);
 const dir=path.join(root,run,'replay',c.key);fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'generated.json'),JSON.stringify(fixed,null,2));
 console.log(c.key,fixed.pages.length);
}
