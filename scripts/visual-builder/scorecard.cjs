const fs=require('node:fs');
const path=require('node:path');
const criteria=['prompt adherence','industry relevance','originality','layout','typography','imagery',
 'brand consistency','responsive design','accessibility','navigation and functionality','content','editing','SEO'];
function assess(card,root) {
 if(!card||typeof card.reviewer!=='string'||!card.reviewer.trim()||!Array.isArray(card.criteria))
  return {accepted:false,reason:'Independent review is incomplete.'};
 const scores=[];
 for(const name of criteria) {
  const entries=card.criteria.filter(c=>c.name===name);
  const c=entries[0];
  if(entries.length!==1||!Number.isFinite(c.score)||c.score<0||c.score>10||
    typeof c.evidence!=='string'||!c.evidence.trim()||!Array.isArray(c.files)||!c.files.length||
    c.files.some(f=>typeof f!=='string'||path.isAbsolute(f)||f.includes('..')||!fs.existsSync(path.join(root,f))))
   return {accepted:false,reason:'Missing evidence for '+name};
  scores.push(c.score);
 }
 const mean=scores.reduce((a,b)=>a+b,0)/scores.length;
 return {accepted:mean>=9.5&&card.criticalFailures===0&&card.humanAccessibilityReviewed===true,
  mean,reason:'Reviewer evidence and critical-failure declarations require independent verification.'};
}
if(require.main===module){
 const file=process.argv[2];if(!file)throw Error('Supply a completed reviewer JSON file.');
 const result=assess(JSON.parse(fs.readFileSync(file,'utf8')),path.dirname(path.resolve(file)));
 console.log(JSON.stringify(result,null,2));if(!result.accepted)process.exitCode=1;
}
module.exports={criteria,assess};
