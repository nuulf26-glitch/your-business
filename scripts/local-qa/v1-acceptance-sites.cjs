// Read-only, synthetic acceptance fixtures. No provider or production access.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {PrismaClient}=require('../../backend/node_modules/@prisma/client');
const {prepareVisualAssets}=require('../../backend/dist/visual-private-assets');
const {applyWebsiteVisualReview}=require('../../backend/dist/website-visual-review');
const {compareVisualCandidates}=require('../../backend/dist/visual-correction-pipeline');
const {scopeNamedCatalogSections,ensurePageFooters,repairCollectionHeroActions}=require('../../backend/dist/flexible-website-generator');
const root=path.resolve('.local-qa/live-provider/final-20261224-g');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
async function loadSites(){
 const url=new URL(process.env.DATABASE_URL||'postgresql://invalid');
 if(process.env.NODE_ENV!=='test'||url.hostname!=='127.0.0.1'||url.pathname!=='/cyb_live_qa')throw Error('Isolated QA required.');
 const db=new PrismaClient(),sites={};
 try{for(const industry of ['fashion','jewelry','restaurant','technology']){
  const state=read(path.join(root,industry,'state.json')),job=await db.websiteGenerationJob.findFirst({where:{requestId:state.requestId}}),
   business=await db.business.findUnique({where:{slug:state.slug}});
  if(!state.complete||job?.status!=='completed'||business?.settings?.syntheticQA!==true||job.ownerId!==business.ownerId)
   throw Error('Owned synthetic job required.');
  const products=(await db.product.findMany({where:{businessId:business.id}})).filter(p=>!['hidden','archived'].includes(p.data?.status))
   .map(p=>({...p.data,id:p.id,name:p.name}));
  const initial=job.checkpoints['candidate-v0'].model;
  const review=applyWebsiteVisualReview(initial,job.checkpoints['candidate-v0'].assessment.corrections,products.map(p=>p.id));
  const cp=job.checkpoints,historical=cp['candidate-v1']?.model&&cp.reassessed?
   compareVisualCandidates(initial,cp['candidate-v1'].model,cp['candidate-v0'].assessment,cp.reassessed):null;
  // Show the historically assessed winner. A new adapter proposal has no
  // comparable fresh assessment and must not silently replace that winner.
  const corrected=structuredClone(historical?.accepted?cp['candidate-v1'].model:initial);
  if(industry==='jewelry')scopeNamedCatalogSections(corrected,products.map(p=>({category:p.category,details:p.productDetails})));
  repairCollectionHeroActions(corrected);ensurePageFooters(corrected);
  const store=path.join(root,'media-store'),manifest=read(path.join(store,'manifest.json'));
  const prepare=model=>prepareVisualAssets({model,products,catalog:business.settings.businessCatalog||{}},async id=>{
   const asset=await db.mediaAsset.findFirst({where:{id,ownerId:business.ownerId,status:'READY'}});
   if(!asset||manifest[asset.objectKey]?.file!==id)throw Error('Owned fixture required.');
   const bytes=fs.readFileSync(path.join(store,id));
   if(crypto.createHash('sha256').update(bytes).digest('base64')!==asset.checksum)throw Error('Checksum mismatch.');
   return 'data:'+asset.contentType+';base64,'+bytes.toString('base64');
  });
  const integrity=compareVisualCandidates(initial,review.model,{findings:[],corrections:[]},{findings:[],corrections:[]});
  const candidate=cp['candidate-v1']?.model||initial;
  const recordedChanges=cp['candidate-v1']?.changes||[];
  const historicalChanges=initial.pages.filter(p=>recordedChanges.some(c=>c.pageId===p.id)||
    JSON.stringify(p)!==JSON.stringify(candidate.pages.find(q=>q.id===p.id)))
   .map(p=>({pageId:p.id,sectionId:'',action:'historical candidate'}));
  sites[industry]={state,before:await prepare(initial),reviewed:await prepare(review.model),candidate:await prepare(candidate),after:await prepare(corrected),
   reviewChanges:review.changes.map(({pageId,sectionId,action})=>({pageId,sectionId,action})),
   historicalChanges,historicalComparison:historical,reviewContentPreserved:integrity.contentPreserved};
 }}finally{await db.$disconnect();}
 return sites;
}
module.exports={loadSites};
