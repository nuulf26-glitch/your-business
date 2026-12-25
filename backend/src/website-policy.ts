import { validateStorySpec } from './editorial-story';
import { validateLayoutSpec } from './layout-policy';
import { BadRequestException } from '@nestjs/common';
import { assertPublishedContactFormDefinition } from './form-policy';
import { FOLIO_LAYOUTS, isFolioArtDirection } from './folio-composition';

const TYPES=new Set(['hero','about','services','menu','booking','hours','plans','integrations','gallery','faq','reviews','footer','heading','text','button','photo','video','cta','container','columns','product','chat','contact','divider','spacer','collection','group']);
export function validateWebsite(input:unknown,publishing=true):Record<string,any>{
  if(!input||typeof input!=='object'||Array.isArray(input))throw new BadRequestException('Invalid website.');
  const model=JSON.parse(JSON.stringify(input));
  if(Buffer.byteLength(JSON.stringify(model))>250000)throw new BadRequestException('Your website is too large. Reduce embedded content.');
  if(!publishing)return model;
  if(model.layoutSystem!==undefined && model.layoutSystem!=='flex-grid-v1')throw new BadRequestException('Invalid layout system.');
  if(model.folioSystem!==undefined && model.folioSystem!=='folio-v1')throw new BadRequestException('Invalid composition system.');
  if(model.artDirection!==undefined && !isFolioArtDirection(model.artDirection))throw new BadRequestException('Invalid art direction.');
  if(typeof model.brandName!=='string'||!model.brandName.trim()||model.brandName.length>200)throw new BadRequestException('Add a business name.');
  const pages=model.pages?.length?model.pages:[{id:'home',slug:'',title:'Home',sections:model.sections}];
  if(!Array.isArray(pages)||pages.length>100)throw new BadRequestException('Too many pages.');
  const ids=new Set<string>(),slugs=new Set<string>(),targets=new Set<string>();
  for(const [index,page]of pages.entries()){
    if(!page.id||ids.has(page.id)||typeof page.slug!=='string'||slugs.has(page.slug)||(index===0&&page.slug!=='')||(index>0&&!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug)))throw new BadRequestException('Page addresses must be valid and unique.');
    ids.add(page.id);slugs.add(page.slug);
    if(!Array.isArray(page.sections)||!page.sections.length||page.sections.length>200)throw new BadRequestException('Every page needs between 1 and 200 sections.');
    const sectionIds=new Set<string>();
    const checkSections=(sections:any[],depth=0)=>{
      if(depth>6||sections.length>200)throw new BadRequestException('Too many nested sections.');
      for(const section of sections){
        if(!section.id||sectionIds.has(section.id)||!TYPES.has(section.type))throw new BadRequestException('Invalid or duplicate section.');sectionIds.add(section.id);
        if(section.interfacePreview!==undefined&&(section.type!=='hero'||typeof section.interfacePreview!=='boolean'))
          throw new BadRequestException('Invalid interface preview.');
        if(section.folioLayout!==undefined&&!FOLIO_LAYOUTS[section.type]?.includes(section.folioLayout))
          throw new BadRequestException('Invalid section composition.');
        if(section.showCollectionImage!==undefined&&(section.type!=='text'||typeof section.showCollectionImage!=='boolean'))
          throw new BadRequestException('Invalid collection image setting.');
        validateStorySpec(section);
        validateLayoutSpec(section);
        if(section.formFields!==undefined){if(section.type!=='contact')throw new BadRequestException('Custom questions can only be added to contact forms.');try{assertPublishedContactFormDefinition(section);}catch(error){throw new BadRequestException(error instanceof Error?error.message:'Invalid contact form.');}}
        if (section.targetPageId !== undefined) {
          if (typeof section.targetPageId !== 'string') throw new BadRequestException('Invalid page link.');
          targets.add(section.targetPageId);
        }
        if(section.href&&!/^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i.test(section.href))throw new BadRequestException('Use a safe link destination.');
        for(const url of [section.image,...(section.images||[])])if(url&&!/^(https:\/\/|\/images\/editorial\/(?:rings|ring-detail|gold-necklace|fashion-dress|fashion-evening|food-table|food-plating|serum|serum-blue|tech-glass|tech-architecture|modest-fashion|bridal-makeup|bakery|tech-purple|filigree-ring|filigree-necklace|gold-chain|modest-editorial|makeup-brushes|gemstone-gold|gemstone-sapphire|evening-green|bakery-counter|pearl-necklace|silver-bracelet|mezze|vegetable-salad|analytics-screen|color-palette|sewing|warehouse)\.jpg$|\/images\/editorial\/(?:raincoat-illustration|silver-earrings|approval-flow|reporting-flow|reporting-workspace|workflow-workspace)\.svg$|\/api\/v1\/uploads\/|\/images\/cyb-builder-(?:pilates|architecture|eveningwear|bakery|city|desert|breathwork|gold-craft|gemstone|wardrobe|italian-table|cafe-table|bridal-beauty|skin-ritual|cloud-system|workflow-system|(?:beauty|restaurant|fashion|jewelry|home|fitness|education|technology|realestate|wellness|travel|creative|retail|professional|other)(?:-line)?)\.svg$)/i.test(url))throw new BadRequestException('Website images must use HTTPS.');
        const media=[...(Array.isArray(section.media)?section.media:[]),...(Array.isArray(section.items)?section.items.flatMap((item:any)=>Array.isArray(item?.media)?item.media:[]):[])];
        for(const item of media){if(!['image','video'].includes(item.type)||typeof item.url!=='string'||! /^(https:\/\/|\/images\/editorial\/(?:rings|ring-detail|gold-necklace|fashion-dress|fashion-evening|food-table|food-plating|serum|serum-blue|tech-glass|tech-architecture|modest-fashion|bridal-makeup|bakery|tech-purple|filigree-ring|filigree-necklace|gold-chain|modest-editorial|makeup-brushes|gemstone-gold|gemstone-sapphire|evening-green|bakery-counter|pearl-necklace|silver-bracelet|mezze|vegetable-salad|analytics-screen|color-palette|sewing|warehouse)\.jpg$|\/images\/editorial\/(?:raincoat-illustration|silver-earrings|approval-flow|reporting-flow|reporting-workspace|workflow-workspace)\.svg$|\/api\/v1\/uploads\/[a-zA-Z0-9_/-]+$|\/images\/cyb-builder-(?:pilates|architecture|eveningwear|bakery|city|desert|breathwork|gold-craft|gemstone|wardrobe|italian-table|cafe-table|bridal-beauty|skin-ritual|cloud-system|workflow-system|(?:beauty|restaurant|fashion|jewelry|home|fitness|education|technology|realestate|wellness|travel|creative|retail|professional|other)(?:-line)?)\.svg$)/i.test(item.url))throw new BadRequestException('Use a safe HTTPS media URL.');}
        if(['group','container','columns'].includes(section.type)){if(!Array.isArray(section.children))throw new BadRequestException('Invalid nested layout.');checkSections(section.children,depth+1);}
        if(sectionIds.size>200)throw new BadRequestException('Too many sections on one page.');
      }
    };
    checkSections(page.sections);
  }
  if ([...targets].some(target => !ids.has(target))) throw new BadRequestException('A section links to a missing page.');
  if(model.navigation!==undefined){
    if(!Array.isArray(model.navigation)||model.navigation.length>100)throw new BadRequestException('Website navigation is invalid.');
    const navigationIds=new Set<string>();
    for(const item of model.navigation){
      if(!item||typeof item!=='object'||!['page','external'].includes(item.type)||!item.id||navigationIds.has(item.id))throw new BadRequestException('Website navigation contains an invalid link.');
      navigationIds.add(item.id);
      if(item.label!==undefined&&(typeof item.label!=='string'||item.label.length>60))throw new BadRequestException('Menu labels must be 60 characters or fewer.');
      if(item.type==='page'&&!ids.has(item.pageId))throw new BadRequestException('A navigation link points to a page that no longer exists.');
      if(item.type==='external'){
        let valid=false;
        try{const url=new URL(item.href);valid=typeof item.href==='string'&&item.href.length<=2048&&['http:','https:'].includes(url.protocol)&&!!url.hostname;}catch{/* invalid URL */}
        if(!valid)throw new BadRequestException('External navigation links must use a valid HTTP or HTTPS URL.');
      }
    }
  }
  return model;
}
export function publicWebsite(model:Record<string,any>){
  const result:Record<string,unknown>={};
  for(const key of ['editorVersion','typographySystem','layoutSystem','designSystem','designProfile','folioSystem','visualTheme','language','brandName','primaryColor','backgroundColor','textColor','bodyFont','headingFont','buttonRadius','logo','tagline','description','pages','navigation','sections','elements','template','headline','buttonText','heroTitle','heroText','heroImageUrl','productPageLayout'])if(model[key]!==undefined)result[key]=model[key];
  if(!result.brandName)result.brandName=model.businessName||model.storeName||'Your Business';
  return result;
}

function publicationProjection(model:Record<string,any>={}){
  const projection=publicWebsite(model);
  // The first page's sections are also stored as a legacy compatibility alias.
  if(Array.isArray(projection.pages)&&(projection.pages as any[]).length)delete projection.sections;
  return projection;
}

function stableValue(value:any):any{
  if(Array.isArray(value))return value.map(stableValue);
  if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,stableValue(value[key])]));
  return value;
}

function safePathKey(key:string){return key.replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,48)||'_';}

/** Returns field paths only; never returns snapshot values or media URLs. */
export function publicationDifferencePaths(draft:Record<string,any>|null|undefined,published:Record<string,any>|null|undefined){
  const left=publicationProjection(draft||{}),right=publicationProjection(published||{}),paths:string[]=[];
  const compare=(a:any,b:any,path:string)=>{
    if(JSON.stringify(stableValue(a))===JSON.stringify(stableValue(b)))return;
    if(Array.isArray(a)||Array.isArray(b)){
      if(!Array.isArray(a)||!Array.isArray(b)){paths.push(path||'$');return;}
      const aa=Array.isArray(a)?a:[],bb=Array.isArray(b)?b:[];
      for(let index=0;index<Math.max(aa.length,bb.length);index++)compare(aa[index],bb[index],`${path}[${index}]`);
      return;
    }
    if(a&&b&&typeof a==='object'&&typeof b==='object'){
      const keys=[...new Set([...Object.keys(a),...Object.keys(b)])].sort();
      for(const key of keys)compare(a[key],b[key],path?`${path}.${safePathKey(key)}`:safePathKey(key));
      return;
    }
    paths.push(path||'$');
  };
  compare(left,right,'');
  return paths;
}
