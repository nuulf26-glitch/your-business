// Apply only to newly compiled sites. Treatments describe presentation, never
// introduce copy, links, media, inventory or business records.
export const FOLIO_LAYOUTS: Record<string, readonly string[]> = {
  collection: ['catalog-folio', 'selection-folio', 'catalog-grid', 'catalog-index', 'selection-mosaic', 'standard'],
  menu: ['menu-register', 'menu-columns', 'standard'],
  plans: ['plan-ledger', 'standard'],
  services: ['service-index', 'service-grid', 'standard'],
  integrations: ['service-index', 'service-grid', 'standard'],
  gallery: ['image-sequence', 'standard'],
  about: ['story-spread', 'standard'],
  text: ['text-chapter', 'standard'],
};

export const FOLIO_PROFILES = ['objects','process','scene','interface','editorial'] as const;
export const FOLIO_IMAGE_TREATMENTS = ['detail','environment','sequence','interface'] as const;
export const FOLIO_RHYTHMS = ['gallery','alternating','compact','sequence'] as const;
export function isFolioArtDirection(value:any):boolean {
  return !!value && typeof value==='object' && !Array.isArray(value) &&
    Object.keys(value).every(k=>['audience','positioning','motif','profile','imageTreatment','rhythm'].includes(k)) &&
    FOLIO_PROFILES.includes(value.profile) && FOLIO_IMAGE_TREATMENTS.includes(value.imageTreatment) &&
    FOLIO_RHYTHMS.includes(value.rhythm) && ['audience','positioning','motif'].every(k=>
      typeof value[k]==='string' && value[k].trim().length>0 && value[k].length<=300);
}

/** Connected catalogs already render every record. Remove only exact,
 * unlinked duplicates of those supplied records from the generated narrative. */
export function normalizeCatalogNarrative(model:Record<string,any>,catalog:Record<string,any>={}) {
  const normalize=(v:unknown)=>String(v||'').trim().toLocaleLowerCase().replace(/\s+/g,' ');
  const labels:Record<string,string>=model.language==='ar'
    ?{plans:'مقارنة الخطط',menu:'القائمة',services:'الخدمات',integrations:'التكاملات'}
    :{plans:'Plan comparison',menu:'Menu',services:'Services',integrations:'Integrations'};
  for(const page of model.pages||[]){
    const flatten=(sections:any[]):any[]=>sections.flatMap(s=>[s,...(Array.isArray(s.children)?flatten(s.children):[])]);
    const connected=flatten(page.sections||[]).filter(s=>s.dataSource==='catalog'&&labels[s.type]&&Array.isArray(catalog[s.type]));
    if(!connected.length)continue;
    const matches=(s:any,type:string)=>catalog[type].some((row:any)=>
      normalize(row.name)&&normalize(s.title)===normalize(row.name)&&normalize(s.body)===normalize(row.description));
    for(const section of connected)if(matches(section,section.type)){
      section.title=labels[section.type];section.body='';
    }
    const clean=(sections:any[]):any[]=>sections.filter(s=>{
      if(Array.isArray(s.children)){
        s.children=clean(s.children);
        if(!s.children.length&&s.type==='group')return false;
      }
      if(!['about','text'].includes(s.type)||s.image||s.media?.length||s.targetPageId||s.href||s.buttonText||s.anchor)return true;
      return !connected.some(c=>matches(s,c.type));
    });
    page.sections=clean(page.sections||[]);
  }
  if(model.pages?.[0])model.sections=model.pages[0].sections;
  return model;
}

/** Generated catalog previews already render their own destination action.
 * Remove a redundant adjacent button in the same layout group. This runs only
 * during generation and never removes a merchant-authored edit. */
export function dedupeGeneratedPreviewActions(model:Record<string,any>) {
  const walk=(sections:any[]):any[]=>{
    const result:any[]=[];
    for(const section of sections||[]){
      if(Array.isArray(section.children)){
        section.children=walk(section.children);
        if(section.type==='group'&&!section.children.length)continue;
      }
      const previous=result[result.length-1];
      if(section.type==='button'&&section.targetPageId&&!section.href&&
        previous?.preview&&['menu','collection'].includes(previous.type)&&
        previous.targetPageId===section.targetPageId)continue;
      result.push(section);
    }
    return result;
  };
  for(const page of model.pages||[])page.sections=walk(page.sections);
  if(model.pages?.[0])model.sections=model.pages[0].sections;
  return model;
}

export function applyFolioComposition(model: Record<string, any>) {
  const direction=isFolioArtDirection(model.artDirection)?model.artDirection:undefined;
  const visit = (sections: any[]) => {
    for (const section of sections || []) {
      if (Array.isArray(section.children)) visit(section.children);
      if (section.folioLayout !== undefined || !FOLIO_LAYOUTS[section.type]) continue;
      const selection=!!(section.preview||section.limit);
      // Explicit section choices always win. For undecided sections, carry the
      // brand's selected rhythm into the native, editable composition.
      if(section.type==='collection')section.folioLayout=direction?.rhythm==='compact'
        ? selection?'catalog-grid':'catalog-index'
        : direction?.rhythm==='alternating' ? selection?'selection-mosaic':'catalog-folio'
        : direction?.rhythm==='sequence' ? selection?'selection-mosaic':'catalog-grid'
        : selection?'selection-folio':'catalog-folio';
      else if(section.type==='menu'&&direction?.rhythm==='compact')section.folioLayout='menu-columns';
      else if(['services','integrations'].includes(section.type)&&direction?.rhythm==='compact')section.folioLayout='service-grid';
      else section.folioLayout=FOLIO_LAYOUTS[section.type][0];
    }
  };
  for (const page of model.pages || []) visit(page.sections);
  if (model.pages?.[0]) model.sections = model.pages[0].sections;
  model.folioSystem = 'folio-v1';
  if (!model.productPageLayout && ['objects', 'editorial'].includes(model.designProfile))
    model.productPageLayout = 'gallery-first';
  return model;
}
