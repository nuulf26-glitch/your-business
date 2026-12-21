import {compileLayoutTree,repairLayoutPlacement,runFlexibleLayoutExperiment} from '../src/website-layout-tree';
import {validateWebsite} from '../src/website-policy';
import {applyAiWebsiteOperations} from '../src/ai-website';

const spec=()=>({tracks:{laptop:[2,1],ipad:[1,1],phone:[1]},gap:'wide',align:'start',inset:'none',motion:'fade'});
const leaf=(sectionId:string)=>({kind:'section',sectionId});
const model=()=>({brandName:'Studio',pages:[{id:'home',title:'Home',slug:'',sections:[
  {id:'hero',type:'hero',title:'Home',targetPageId:'contact'},
  {id:'photo',type:'photo',title:'Photo',image:'/images/editorial/rings.jpg'},
  {id:'notes',type:'text',body:'Notes'},
  {id:'footer',type:'footer',title:'Studio'}
]},{id:'contact',title:'Contact',slug:'contact',sections:[{id:'form',type:'contact',title:'Contact'}]}]});
const plan=()=>({pages:[{pageId:'home',nodes:[leaf('hero'),{kind:'grid',layout:spec(),children:[leaf('photo'),leaf('notes')]},leaf('footer')]},
 {pageId:'contact',nodes:[leaf('form')]}]});

describe('bounded flexible layout',()=>{
 it('lifts root-only sections from a generated grid without losing or reordering content',()=>{
   const p:any=plan();p.pages[0].nodes=[{kind:'grid',layout:spec(),children:[leaf('hero'),leaf('photo'),leaf('notes'),leaf('footer')]}];
   const repaired=repairLayoutPlacement(model(),p);
   const result=compileLayoutTree(model(),repaired);
   expect(result.pages[0].sections.map((s:any)=>s.id)).toEqual(['hero','photo','notes','footer']);
   p.pages[0].nodes[0].children[1]=leaf('foreign');
   expect(()=>compileLayoutTree(model(),repairLayoutPlacement(model(),p))).toThrow();
   p.pages[0].nodes[0].html='<script>';
   expect(()=>repairLayoutPlacement(model(),p)).toThrow();
 });
 it('preserves content, links, reading order and editable nested structure',async()=>{
   const source=model();const result=await runFlexibleLayoutExperiment(source,'Studio brief',async input=>{
     expect(input.inventory).toHaveLength(2);return plan();
   });
   expect(result.layoutSystem).toBe('flex-grid-v1');
   const group=result.pages[0].sections[1];
   expect(group.children.map((s:any)=>s.id)).toEqual(['photo','notes']);
   expect(result.pages[0].sections[0].targetPageId).toBe('contact');
   const edited=applyAiWebsiteOperations(result,{operations:[{type:'update_section',pageId:'home',sectionId:group.id,
     fields:{layoutSpec:{...spec(),gap:'tight'}}}]},'Change the layout gap');
   expect(edited.model.pages[0].sections[1].layoutSpec.gap).toBe('tight');
   expect(source.pages[0].sections).toHaveLength(4);
 });
 it('rejects foreign IDs, duplicates, reordering, interactive grouping and arbitrary CSS',()=>{
   for(const mutate of [
     (p:any)=>p.pages[0].nodes[1].children[0].sectionId='form',
     (p:any)=>p.pages[0].nodes[1].children[0].sectionId='notes',
     (p:any)=>p.pages[0].nodes[1].children.reverse(),
     (p:any)=>p.pages[0].nodes[1].children[0].html='<script>',
     (p:any)=>p.pages[0].nodes[1].layout.css='body{}',
     (p:any)=>p.pages[0].nodes[1].layout.tracks.phone=[999],
     (p:any)=>p.pages[0].nodes[1].children[0].span={phone:2},
     (p:any)=>p.pages[0].nodes[1].children.unshift(leaf('hero'))
   ]){const p:any=plan();mutate(p);expect(()=>compileLayoutTree(model(),p)).toThrow();}
 });
 it('rejects invalid saved layouts and edits that overflow parent tracks',()=>{
   const result=compileLayoutTree(model(),plan());
   const group=result.pages[0].sections[1];
   group.children[0].layoutSpan={phone:2};
   expect(()=>validateWebsite(result)).toThrow();
   delete group.children[0].layoutSpan;
   expect(()=>applyAiWebsiteOperations(result,{operations:[{type:'update_section',pageId:'home',sectionId:group.children[0].id,
     fields:{layoutSpan:{phone:2}}}]},'Change the mobile span')).toThrow();
 });
 it('rejects a plan without silently retrying the provider',async()=>{
   let calls=0;
   await expect(runFlexibleLayoutExperiment(model(),'brief',async()=>{calls++;return {}; })).rejects.toThrow();
   expect(calls).toBe(1);
 });
});
