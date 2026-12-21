// Original fictional briefs, hand-authored layout plans and illustrative assets.
// No provider calls. Run after building the backend.
const {compileLayoutTree}=require('../../backend/dist/website-layout-tree');
const fs=require('node:fs');
const grid=(laptop,ipad,phone,extra={})=>({tracks:{laptop,ipad,phone},gap:'wide',align:'start',inset:'none',motion:'none',...extra});
const leaf=sectionId=>({kind:'section',sectionId});
const group=(layout,children)=>({kind:'grid',layout,children});
const image=(file,alt,ratio='4 / 3')=>[{id:'image-'+file.replace(/\W/g,''),type:'image',url:'/images/editorial/'+file,alt,aspectRatio:ratio,width:100,unit:'%'}];
const section=(id,type,props={})=>({id,type,label:type,title:'',style:{paddingY:0,paddingX:0},...props});
const hero=(title,body,file,alt,layout,target,ratio)=>section('hero','hero',{title,body,eyebrow:'',heroLayout:layout,media:image(file,alt,ratio),buttonText:'Explore',targetPageId:target});
const photo=(id,file,alt,ratio)=>section(id,'photo',{title:alt,media:image(file,alt,ratio)});
const heading=(id,title,body)=>section(id,'about',{title,body,eyebrow:'Field notes'});
const footer=name=>section('footer','footer',{title:name,body:''});
const page=(id,title,slug,sections)=>({id,title,slug,sections});
const span=(node,laptop,ipad=1,phone=1)=>({...node,span:{laptop,ipad,phone}});
const configs=[
 {name:'Aster Atelier',font:'Georgia',bg:'#f5f0e7',fg:'#27221e',accent:'#554236',
  home:[hero('Filigree, in focus','An exploration of fine lines, open spaces and reflection in sculptural jewelry.','filigree-ring.jpg','Gold filigree ring on dark fabric','masthead','collection','16 / 9'),
    photo('detail','ring-detail.jpg','Close view of a ring setting','3 / 4'),
    heading('notes','A study in detail','A closer look reveals how surface and silhouette interact. Explore the collection to consider the forms from another angle.'),
    photo('chain','gold-necklace.jpg','Fine chain and pendant','3 / 4'),footer('Aster Atelier')],
  layout:[leaf('hero'),group(grid([1,1,1],[1,1],[1]),[leaf('detail'),leaf('notes'),leaf('chain')]),leaf('footer')],
  detail:[heading('intro','Collection notes','Explore the materials and shapes shown in this editorial collection.'),photo('piece','filigree-necklace.jpg','Detailed necklace on a neutral surface','4 / 3'),footer('Aster Atelier')]},
 {name:'Mode Index',font:'Georgia',bg:'#f1eee8',fg:'#201f1c',accent:'#683c35',
  home:[hero('The evening edit','A study of drape, proportion and movement in evening dressing.','fashion-evening.jpg','Evening garment editorial photograph','image-first','collection','3 / 4'),
    photo('look','fashion-dress.jpg','Dress silhouette in editorial light','3 / 4'),
    heading('notes','Movement in focus','The edit pairs fluid silhouettes with structured lines. See the collection for a closer view.'),
    photo('detail','modest-editorial.jpg','Layered fashion silhouette','3 / 4'),footer('Mode Index')],
  layout:[leaf('hero'),group(grid([2,1],[2,1],[1]),[leaf('look'),group(grid([1],[1],[1],{gap:'tight'}),[leaf('notes'),leaf('detail')])]),leaf('footer')],
  detail:[heading('intro','The lookbook','View the silhouettes and styling directions from the evening edit.'),photo('piece','evening-green.jpg','Evening look in green','3 / 4'),footer('Mode Index')]},
 {name:'Relay Console',font:'Arial',bg:'#101923',fg:'#f2f5f8',accent:'#305ba4',
  home:[hero('Make approvals visible','A workspace for reviewing requests and recording decisions.','approval-flow.svg','Illustration of a request, review and decision workflow','split','workflow','4 / 3'),
    heading('request','01 / Request','Start with a document and identify the people who need to review it.'),
    heading('review','02 / Review','Reviewers inspect the request and share feedback in the workflow.'),
    heading('decision','03 / Decision','Record the outcome so the team can follow the request history.'),
    footer('Relay Console')],
  layout:[leaf('hero'),group(grid([1,1,1],[1,1],[1],{gap:'normal',motion:'fade'}),[leaf('request'),leaf('review'),span(leaf('decision'),1)]),leaf('footer')],
  detail:[heading('intro','Approval workflow','Follow a request from submission through review to a recorded decision.'),photo('piece','approval-flow.svg','Illustration of an approval flow','16 / 9'),footer('Relay Console')]}
];
const results=configs.map((c,i)=>{
 const contact=[section('contact-form','contact',{title:'Contact',body:'Send a question about this project.'}),footer(c.name)];
 const pages=[page('home','Home','',c.home),page('collection',i===2?'Workflow':'Collection',i===2?'workflow':'collection',c.detail),page('contact','Contact','contact',contact)];
 // The hero on the technology example points to the same page ID as the other briefs.
 c.home[0].targetPageId='collection';
 for(const p of pages)for(const s of p.sections)s.style={};
 const model={brandName:c.name,language:'en',designSystem:'editorial-v1',headingFont:c.font,bodyFont:'Arial',backgroundColor:c.bg,textColor:c.fg,primaryColor:c.accent,pages,sections:c.home};
 const plan={pages:[{pageId:'home',nodes:c.layout},...pages.slice(1).map(p=>({pageId:p.id,nodes:p.sections.map(s=>leaf(s.id))}))]};
 return compileLayoutTree(model,plan);
});
fs.mkdirSync('artifacts/flexible-design',{recursive:true});
fs.writeFileSync('artifacts/flexible-design/references.json',JSON.stringify(results,null,2));
console.log('Compiled three non-billable reference sites.');
