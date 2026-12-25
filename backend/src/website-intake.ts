import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { DbService } from './database';

export const INTAKE_INDUSTRIES = ['store','restaurant','salon','services','portfolio','general'] as const;
export const DESIGN_FONTS = ['Georgia','Arial','Verdana','Trebuchet MS','Inter','DM Sans','Playfair Display','Montserrat','Poppins','Roboto','Open Sans','Lato','Tahoma','Geeza Pro','Noto Naskh Arabic','Noto Sans Arabic','Helvetica','Times New Roman'] as const;
export type DesignPreferences = {primaryColor?:string;backgroundColor?:string;textColor?:string;headingFont?:string;bodyFont?:string};
export function parseDesignPreferences(value:unknown):DesignPreferences {
  if(value==null)return {};
  if(typeof value!=='object'||Array.isArray(value))throw new BadRequestException('Invalid design preferences.');
  const input=value as Record<string,unknown>, result:DesignPreferences={};
  for(const key of ['primaryColor','backgroundColor','textColor'] as const){
    if(input[key]==null||input[key]==='')continue;
    if(typeof input[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(input[key] as string))throw new BadRequestException('Use six-digit hex colors.');
    result[key]=input[key] as string;
  }
  for(const key of ['headingFont','bodyFont'] as const){
    if(input[key]==null||input[key]==='')continue;
    if(!DESIGN_FONTS.includes(input[key] as any))throw new BadRequestException('Choose a supported font.');
    result[key]=input[key] as string;
  }
  return result;
}

// Apply only to a newly generated draft. Saved and published designs are untouched.
export function applyWebsiteDesignPreferences(model:Record<string,any>, preferences:DesignPreferences, brief:string, hasBrandIdentity=false) {
  const originalInk=model.textColor, originalBackground=model.backgroundColor;
  const hasPalette=/#[0-9a-f]{3,8}\b|\b(?:navy|blue|red|green|pink|purple|black|white|beige|cream|orange|brown|teal|violet|burgundy|colou?rs?|palette|brand (?:guide|identity|guidelines)|(?:gold|silver) (?:palette|colou?r|theme))\b|ألوان|الوان|أزرق|ازرق|أحمر|احمر|وردي|هوية بصرية/iu.test(brief);
  if(!hasPalette&&!hasBrandIdentity){
    const oldInk=model.textColor;
    model.backgroundColor='#ffffff';model.textColor='#111111';model.primaryColor='#111111';
    // Generated section colors often repeat the original global ink. Replace
    // those only, preserving deliberate accent surfaces and their foregrounds.
    const visit=(sections:any[])=>{for(const s of sections){if(oldInk && s.style && !s.style.backgroundColor && s.style.color===oldInk)s.style.color='#111111';if(Array.isArray(s.children))visit(s.children);}};
    for(const page of model.pages||[])visit(page.sections||[]);
  }
  const explicit:DesignPreferences={};
  const roles:Array<[keyof DesignPreferences,string]>=[
    ['backgroundColor','(?:background|background colou?r|خلفية|لون الخلفية)'],
    ['textColor','(?:text|text colou?r|typography colou?r|لون النص)'],
    ['primaryColor','(?:primary|accent|primary colou?r|accent colou?r|اللون الرئيسي)']
  ];
  for(const [key,role] of roles){
    const match=brief.match(new RegExp(role+'\\s*(?:(?:is|in|color|colour|:|=|بلون)\\s*)?(#[0-9a-f]{6})\\b','iu'));
    if(match)explicit[key]=match[1];
  }
  const requestedBackground=preferences.backgroundColor||explicit.backgroundColor;
  if(requestedBackground&&!preferences.textColor&&!explicit.textColor){
    const rgb=[1,3,5].map(i=>parseInt(requestedBackground.slice(i,i+2),16)/255)
      .map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
    const lum=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
    const ink=(lum+.05)/.05>=1.05/(lum+.05)?'#111111':'#ffffff';
    explicit.textColor=ink;
    if(!preferences.primaryColor&&!explicit.primaryColor)explicit.primaryColor=ink;
  }
  const oldHeading=model.headingFont;
  const namedFont=DESIGN_FONTS.find(font=>brief.toLowerCase().includes(font.toLowerCase()));
  const headings:Record<string,string>={jewelry:'Playfair Display',beauty:'Playfair Display',fashion:'Montserrat',
    restaurant:'Georgia',technology:'Inter',fitness:'Poppins',creative:'DM Sans',professional:'Inter'};
  const arabic=model.language==='ar';
  const defaultHeading=arabic?'Noto Naskh Arabic':headings[model.visualTheme]||model.headingFont||'Georgia';
  const heading=preferences.headingFont||namedFont||(/\b(?:sans-serif|sans serif)\b/i.test(brief)?'Inter':/\bserif\b/i.test(brief)?'Georgia':defaultHeading);
  const body=preferences.bodyFont||namedFont||(arabic?'Noto Sans Arabic':'Inter');
  Object.assign(model,explicit,preferences,{headingFont:heading,bodyFont:body});
  const visit=(sections:any[])=>{for(const s of sections){
    if(s.style){
      if(s.style.fontFamily===oldHeading)s.style.fontFamily=heading;
      if(s.style.backgroundColor===originalBackground)s.style.backgroundColor=model.backgroundColor;
      if((s.style.color===originalInk||s.style.color==='#111111')&&(!s.style.backgroundColor||s.style.backgroundColor===model.backgroundColor))s.style.color=model.textColor;
    }
    if(Array.isArray(s.children))visit(s.children);
  }};
  for(const page of model.pages||[])visit(page.sections||[]);
  model.typographySystem='v1';
  if(model.pages?.[0])model.sections=model.pages[0].sections;
  return model;
}

export type IntakeDraft={industry:string;name:string;brief:string;audience:string;direction:string;language:string;details:Record<string,string>;preferences:DesignPreferences;assets:Array<{id:string;role:'logo'|'hero';alt:string}>;step:number};
export function parseIntake(value:unknown):IntakeDraft {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new BadRequestException('Invalid creation draft.');
  const v=value as Record<string,any>;
  const str=(x:unknown,max:number)=>{if(x==null)return '';if(typeof x!=='string'||x.length>max)throw new BadRequestException('A creation field is too long.');return x.trim();};
  if(!INTAKE_INDUSTRIES.includes(v.industry))throw new BadRequestException('Choose a business type.');
  const details:Record<string,string>={};
  if(v.details&&typeof v.details==='object'&&!Array.isArray(v.details)){
    for(const key of ['offerings','hours','location','services','projects','contact','materials','booking'])if(v.details[key]!=null)details[key]=str(v.details[key],400);
  }
  const assets=v.assets??[];
  if(!Array.isArray(assets)||assets.length>2)throw new BadRequestException('Choose up to two brand images.');
  const roles=new Set<string>(),ids=new Set<string>();
  const checked=assets.map((a:any)=>{
    if(!a||!['logo','hero'].includes(a.role)||typeof a.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(a.id)||roles.has(a.role)||ids.has(a.id))throw new BadRequestException('Invalid brand image.');
    roles.add(a.role);ids.add(a.id);return {id:a.id,role:a.role as 'logo'|'hero',alt:str(a.alt,200)};
  });
  const preferences={...(v.preferences&&typeof v.preferences==='object'&&!Array.isArray(v.preferences)?v.preferences:{})};
  const partial:DesignPreferences={};
  for(const key of ['primaryColor','backgroundColor','textColor'] as const){
    const color=preferences[key];
    if(color!=null&&color!==''){
      if(typeof color!=='string'||!/^#[0-9a-f]{0,6}$/i.test(color))throw new BadRequestException('Use a hex color.');
      partial[key]=color;
    }
    delete preferences[key];
  }
  return {industry:v.industry,name:str(v.name,200),brief:str(v.brief,1200),audience:str(v.audience,400),details,
    direction:str(v.direction,300),language:['auto','en','ar'].includes(v.language)?v.language:'auto',preferences:{...parseDesignPreferences(preferences),...partial},assets:checked,step:Number.isInteger(v.step)&&v.step>=0&&v.step<=3?v.step:0};
}

export class WebsiteIntakeStore {
  constructor(private db:DbService){}
  async get(businessId:string){
    const row=await this.db.businessRecord.findUnique({where:{id:'website-intake:'+businessId}});
    return row&&row.businessId===businessId?{draft:row.data,revision:Number(row.status)}:{draft:null,revision:0};
  }
  async save(businessId:string,ownerId:string,value:unknown,revision:number){
    if(!Number.isSafeInteger(revision)||revision<0)throw new BadRequestException('Invalid draft revision.');
    const draft=parseIntake(value);
    if(draft.assets.length){
      const rows=await this.db.mediaAsset.findMany({where:{id:{in:draft.assets.map(a=>a.id)},ownerId,status:'READY',contentType:{startsWith:'image/'}},select:{id:true}});
      if(rows.length!==draft.assets.length)throw new BadRequestException('Use images uploaded to this account.');
    }
    const id='website-intake:'+businessId, next=revision+1;
    if(revision===0){
      try{await this.db.businessRecord.create({data:{id,businessId,type:'website-intake',status:String(next),data:draft as unknown as Prisma.InputJsonValue}});}
      catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')throw new ConflictException('This creation draft changed in another session. Reload it before saving.');throw e;}
    }else{
      const result=await this.db.businessRecord.updateMany({where:{id,businessId,type:'website-intake',status:String(revision)},data:{status:String(next),data:draft as unknown as Prisma.InputJsonValue}});
      if(!result.count)throw new ConflictException('This creation draft changed in another session. Reload it before saving.');
    }
    return {draft,revision:next};
  }
}
