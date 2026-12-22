import { createHash } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import { validateWebsite } from './website-policy';
import { validateLayoutSpec } from './layout-policy';

const fail = (): never => { throw new BadRequestException('Invalid page layout plan.'); };
const groupable = new Set(['about','services','menu','gallery','faq','heading','text','button','photo','divider','spacer','cta','columns','container','group']);
const devices = ['laptop','ipad','phone'] as const;

/** Safe fallback for a rejected planner response. Preserve all content and
 * reading order, grouping adjacent editorial sections into responsive rows. */
export function fallbackLayoutPlan(model:Record<string,any>) {
  return {pages:model.pages.map((page:any)=>{
    const nodes:any[]=[];
    const sections=page.sections;
    for(let i=0;i<sections.length;){
      const s=sections[i];
      if(i===0||i===sections.length-1||!groupable.has(s.type)){
        nodes.push({kind:'section',sectionId:s.id});i++;continue;
      }
      const row:any[]=[];
      while(i<sections.length-1&&groupable.has(sections[i].type)&&row.length<3){
        row.push({kind:'section',sectionId:sections[i].id});i++;
      }
      if(row.length===1)nodes.push(row[0]);
      else nodes.push({kind:'grid',layout:{tracks:{laptop:Array(row.length).fill(1),ipad:[1],phone:[1]},
        gap:'wide',align:'start',inset:'small',motion:'none'},children:row});
    }
    return {pageId:page.id,nodes};
  })};
}

/** Lift root-only sections out of invalid grids without changing reading order. */
export function repairLayoutPlacement(model:Record<string,any>,plan:any) {
  if(!Array.isArray(plan?.pages))return plan;
  if(Object.keys(plan).some(k=>k!=='pages'))fail();
  // Repair placement only. Never discard unexpected fields or invalid layout values.
  const check=(node:any,depth:number):void=>{
    if(!node||typeof node!=='object'||Array.isArray(node)||depth>3)fail();
    if(node.span!==undefined)validateLayoutSpec({type:'text',layoutSpan:node.span});
    if(node.kind==='section'){
      if(Object.keys(node).some(k=>!['kind','sectionId','span'].includes(k)))fail();
      return;
    }
    if(node.kind!=='grid'||Object.keys(node).some(k=>!['kind','layout','children','span'].includes(k))||
      !node.layout||!Array.isArray(node.children)||!node.children.length||node.children.length>24)fail();
    validateLayoutSpec({type:'group',layoutSpec:node.layout});
    node.children.forEach((child:any)=>check(child,depth+1));
  };
  for(const page of plan.pages){
    if(!page||Object.keys(page).some(k=>!['pageId','nodes'].includes(k))||!Array.isArray(page.nodes))fail();
    page.nodes.forEach((node:any)=>check(node,0));
  }
  const pages=plan.pages.map((p:any)=>{
    const source=model.pages?.find((x:any)=>x.id===p?.pageId);
    if(!source||!Array.isArray(p.nodes))return p;
    const types=new Map<string,string>(source.sections.map((s:any)=>[s.id,s.type]));
    const edges=new Set([source.sections[0]?.id,source.sections.at(-1)?.id]);
    const containsEdge=(n:any):boolean=>n?.kind==='section'?edges.has(n.sectionId):Array.isArray(n?.children)&&n.children.some(containsEdge);
    const lift=(node:any):any[]=>{
      if(node?.kind!=='grid'||!Array.isArray(node.children))return [node];
      const children=node.children.flatMap(lift);
      if(containsEdge(node)||children.some((c:any)=>c?.kind==='section'&&!groupable.has(types.get(c.sectionId)||'')))
        return children.map((c:any)=>({...c,span:{laptop:1,ipad:1,phone:1}}));
      return [{...node,children}];
    };
    return {...p,nodes:p.nodes.flatMap(lift)};
  });
  return {...plan,pages};
}

/** Compile a bounded layout tree over existing sections. No HTML, CSS, links or
 * business data can be introduced by the layout planner. Preserve DOM order. */
export function compileLayoutTree(model: Record<string, any>, plan: any) {
  if (!Array.isArray(plan?.pages) || plan.pages.length !== model.pages?.length) fail();
  const pages = model.pages.map((page: any) => {
    const matches = plan.pages.filter((p: any) => p?.pageId === page.id);
    if (matches.length !== 1 || !Array.isArray(matches[0].nodes)) fail();
    const original = new Map<string, any>(page.sections.map((s: any) => [s.id,s]));
    const used: string[] = [];
    const ids = new Set(original.keys());
    const walk = (node: any, path: string, depth: number, parent?: any): any => {
      if (!node || typeof node !== 'object' || depth > 3) fail();
      const span = node.span;
      if (span !== undefined) {
        validateLayoutSpec({type:'text',layoutSpan:span});
        if ((!parent && devices.some(d => (span[d] || 1) !== 1)) || (parent && devices.some(d => (span[d] || 1) > parent.tracks[d].length))) fail();
      }
      if (node.kind === 'section') {
        if (Object.keys(node).some(k => !['kind','sectionId','span'].includes(k))) fail();
        const section = original.get(node.sectionId);
        if (!section) fail();
        used.push(section.id);
        return { ...section, ...(span && parent ? {layoutSpan:span} : {}) };
      }
      if (node.kind !== 'grid' || Object.keys(node).some(k => !['kind','layout','children','span'].includes(k)) ||
          !Array.isArray(node.children) || !node.children.length || node.children.length > 24) fail();
      const section = {type:'group',layoutSpec:node.layout};
      if (!section.layoutSpec) fail();
      validateLayoutSpec(section);
      const children = node.children.map((child: any, i: number) => walk(child, path+'.'+i, depth+1, node.layout));
      if (children.some((child: any) => !groupable.has(child.type))) fail();
      const id = 'grid-' + createHash('sha256').update(page.id+':'+path).digest('hex').slice(0,16);
      if (ids.has(id)) fail();
      ids.add(id);
      return { id, type:'group', label:'Layout', title:'Layout', layoutSpec:node.layout,
        ...(span && parent ? {layoutSpan:span} : {}), style:parent ? {paddingY:0,paddingX:0} : {}, children };
    };
    const sections = matches[0].nodes.map((node: any, index: number) => walk(node,String(index),0));
    if (used.length !== page.sections.length || used.some((id,i) => id !== page.sections[i].id) ||
        sections[0]?.id !== page.sections[0]?.id || sections.at(-1)?.id !== page.sections.at(-1)?.id) fail();
    return {...page,sections};
  });
  return validateWebsite({...model,layoutSystem:'flex-grid-v1',pages,sections:pages[0].sections},true);
}

// Structured output schema for a future separately authorized provider integration.
// Layouts reference the inventory only. The compiler remains the authority.
const spanSchema = { type:'object', additionalProperties:false, required:[...devices],
  properties:Object.fromEntries(devices.map(d=>[d,{type:'integer',minimum:1,maximum:6}])) };
const layoutSchema = { type:'object',additionalProperties:false,required:['tracks','gap','align','inset','motion'],
  properties:{
    tracks:{type:'object',additionalProperties:false,required:[...devices],
      properties:Object.fromEntries(devices.map(d=>[d,{type:'array',minItems:1,maxItems:6,items:{type:'integer',minimum:1,maximum:4}}]))},
    gap:{type:'string',enum:['none','tight','normal','wide']},
    align:{type:'string',enum:['start','center','end','stretch']},
    inset:{type:'string',enum:['none','small','medium','large']},
    motion:{type:'string',enum:['none','fade']}
  } };
export const FLEX_LAYOUT_SCHEMA = {
  type:'object',additionalProperties:false,required:['pages'],
  properties:{pages:{type:'array',items:{type:'object',additionalProperties:false,required:['pageId','nodes'],
    properties:{pageId:{type:'string'},nodes:{type:'array',items:{$ref:'#/$defs/node'}}}}}},
  $defs:{node:{anyOf:[
    {type:'object',additionalProperties:false,required:['kind','sectionId','span'],
      properties:{kind:{type:'string',enum:['section']},sectionId:{type:'string'},span:spanSchema}},
    {type:'object',additionalProperties:false,required:['kind','layout','children','span'],
      properties:{kind:{type:'string',enum:['grid']},layout:layoutSchema,
        children:{type:'array',minItems:1,maxItems:24,items:{$ref:'#/$defs/node'}},span:spanSchema}}
  ]}}
};

export const FLEX_LAYOUT_INSTRUCTIONS = 'Compose a distinctive responsive page for each brief using only the supplied section IDs. ' +
  'Preserve every section exactly once in its original reading order. Keep the first and last sections at the root. ' +
  'Use nested grids only for groupable sections. Vary track proportions and density to support the content. ' +
  'Use span 1 on every device unless a wider span is justified and fits the parent tracks. ' +
  'Do not invent content, HTML, CSS, URLs, or interactions.';

export async function runFlexibleLayoutExperiment(
  model: Record<string, any>, brief: string,
  provider: (input: Record<string, unknown>) => Promise<any>
) {
  const inventory = model.pages.map((p: any) => ({pageId:p.id,title:p.title,
    sections:p.sections.map((s: any)=>({id:s.id,type:s.type,title:s.title,groupable:groupable.has(s.type)}))}));
  const plan = await provider({brief,inventory,schema:FLEX_LAYOUT_SCHEMA,instructions:FLEX_LAYOUT_INSTRUCTIONS});
  // A rejected plan is surfaced to the caller for recovery. No implicit paid retry.
  return compileLayoutTree(model,plan);
}
