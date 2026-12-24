// Build an offline, independently reviewable packet from existing screenshots.
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve('.local-qa'),out=path.join(base,'reconciliation');
fs.mkdirSync(out,{recursive:true,mode:0o700});
const rubric=[
 ['Prompt adherence','Check the original brief against every page.'],
 ['Industry relevance','Check terminology, workflows and imagery for the industry.'],
 ['Originality','Compare page compositions and identify repeated patterns.'],
 ['Layout','Inspect hierarchy and spacing on listing and detail pages.'],
 ['Typography','Check readability, scale and consistency at both widths.'],
 ['Imagery','Check relevance, missing images and product fidelity.'],
 ['Brand consistency','Check identity and visual consistency across pages.'],
 ['Responsive design','Check mobile reflow, overflow and navigation.'],
 ['Accessibility','Test keyboard focus, zoom and screen-reader labels and announcements.'],
 ['Navigation and functionality','Exercise navigation and the real shopping or booking journey.'],
 ['Content','Check depth, specificity and factual support.'],
 ['Editing','Exercise manual and conversational edits, undo and redo in the dashboard.'],
 ['SEO','Inspect published titles, descriptions, headings and canonical URLs.']
];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const relative=f=>path.relative(out,f).split(path.sep).map(encodeURIComponent).join('/');
function figure(file,label){
 const url=relative(file);
 return '<figure><a href="'+esc(url)+'"><img loading="lazy" src="'+esc(url)+'" alt="'+esc(label)+'"></a><figcaption>'+esc(label)+'</figcaption></figure>';
}
let sections='';
for(const industry of ['fashion','jewelry','restaurant','technology']){
 const folder=path.join(base,'live-provider/evidence',industry);
 let pairs=[];
 if(industry==='technology'){
  const dir=path.join(folder,'recovered');
  const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
  pairs=manifest.entries.filter(e=>e.phase==='initial').map(e=>{
   const other=manifest.entries.find(p=>p.phase==='proposed'&&p.view===e.view&&p.device===e.device);
   return [path.join(dir,e.file),other&&path.join(dir,other.file),e.view+' '+e.device];
  });
 }else{
  pairs=fs.readdirSync(folder).filter(n=>/^before-[\w-]+-(1440|390)\.png$/.test(n)).sort().flatMap(n=>{
   const after=n.replace(/^before-/,'after-');
   return fs.existsSync(path.join(folder,after))?[[path.join(folder,n),path.join(folder,after),n.slice(7,-4)]]:[];
  });
 }
 const figures=pairs.map(([a,b,label])=>'<details><summary>'+esc(label)+'</summary><div class="pair">'+figure(a,'Initial · '+label)+(b?figure(b,'Proposed · '+label):'<p>Proposed screenshot unavailable.</p>')+'</div></details>').join('');
 const fields=rubric.map(([name,tip])=>'<label><strong>'+esc(name)+'</strong><span>'+esc(tip)+'</span><input type="number" min="0" max="10" step="0.1" placeholder="0–10"><textarea placeholder="Evidence or limitation"></textarea></label>').join('');
 sections+='<section><h2>'+esc(industry)+'</h2><p>'+ (industry==='technology'?
  'Saved initial and proposed checkpoints rendered locally. The second live review did not complete. These are not accepted published pages.':
  'Previously saved initial and corrected screenshots. The latest fresh generation was rejected, so these are historical evidence.')+
  '</p><h3>Screenshot pairs</h3>'+figures+'<h3>Independent review</h3><div class="fields">'+fields+
  '</div><label>Decision<select><option>Pending</option><option>PASS</option><option>NO-GO</option></select></label></section>';
}
const html='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>CYB independent review</title><style>'+
 'body{font:16px/1.5 system-ui,sans-serif;max-width:1100px;margin:2rem auto;padding:0 1rem;color:#17212b;background:#f7f8fa}section,header{background:white;padding:1.5rem;margin:1rem 0;border:1px solid #ccd3da;border-radius:8px}summary,button,select{cursor:pointer}summary{padding:.6rem} .pair,.fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}figure{margin:0;min-width:0}img{width:100%;height:auto;border:1px solid #aab3bc}label{display:flex;flex-direction:column;gap:.35rem;padding:.7rem;border:1px solid #ddd}input,textarea,select,button{font:inherit;padding:.4rem}textarea{min-height:3rem}@media(max-width:650px){.pair,.fields{grid-template-columns:1fr}}</style>'+
 '<header><h1>CYB independent visual and accessibility review</h1><p>Review each complete site against all 13 criteria. The acceptance threshold remains 9.5 for every site. Leave criteria unscored when evidence is insufficient. No human acceptance has been recorded.</p>'+
 '<p>For screen-reader checks, use VoiceOver with Safari on macOS. Navigate landmarks and headings, follow the menu with the keyboard, test focus and form errors, then complete the applicable cart or booking flow. Record the browser, assistive technology and observations. Screenshots alone cannot establish editing, accessibility or SEO.</p>'+
 '<p>Open published pages and dashboard separately for functional checks. Save the filled review before closing this page.</p><button id="save">Export review JSON</button></header>'+sections+
 '<script>document.getElementById("save").onclick=()=>{const result=[...document.querySelectorAll("section")].map(s=>({site:s.querySelector("h2").textContent,criteria:[...s.querySelectorAll(".fields label")].map(l=>({name:l.querySelector("strong").textContent,score:l.querySelector("input").value===""?null:Number(l.querySelector("input").value),evidence:l.querySelector("textarea").value})),decision:s.querySelector("select").value}));const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}));a.download="cyb-human-review.json";a.click();URL.revokeObjectURL(a.href)};</script></html>';
fs.writeFileSync(path.join(out,'review.html'),html,{mode:0o600});
console.log('Offline review packet:',path.join(out,'review.html'));
