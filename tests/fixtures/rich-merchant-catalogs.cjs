// Fictional QA data. Editorial photographs are illustrative, licensed assets
// from public/images/editorial/sources.json, not photographs of these items.
const image=name=>'/images/editorial/'+name;
// Generated studies are fictional QA assets, never merchant product evidence.
const study=(industry,index,name,fallback)=>require('node:fs').existsSync(require('node:path').resolve(__dirname,'../../public/images/qa-studio',`${industry}-${index}-detail.jpg`))?({
 imageUrl:`/images/qa-studio/${industry}-${index}.jpg`,
 media:[{id:'front',type:'image',url:`/images/qa-studio/${industry}-${index}.jpg`,alt:'AI-generated fictional study of '+name},
  {id:'detail',type:'image',url:`/images/qa-studio/${industry}-${index}-detail.jpg`,alt:'Detail crop of the fictional '+name+' study'}]
}):({imageUrl:image(fallback),media:[
 {id:'front',type:'image',url:image(fallback),alt:'Illustrative editorial reference for '+name},
 {id:'detail',type:'image',url:image('ring-detail.jpg'),alt:'Illustrative reference image'}]});
const fashionRows=[
 ['Column Dress','Dresses','Silk crepe','A straight evening silhouette with a softly draped neckline.',240,'fashion-evening.jpg'],
 ['Wrap Dress','Dresses','Cotton poplin','An adjustable wrap with a midi hem and side tie.',165,'fashion-dress.jpg'],
 ['Pleated Gown','Dresses','Silk georgette','Fine pleats fall from a fitted waist into a full skirt.',320,'evening-green.jpg'],
 ['Atelier Kaftan','Dresses','Viscose','A fluid, longline layer with wide sleeves.',195,'modest-fashion.jpg'],
 ['Tailored Blazer','Tailoring','Wool blend','A structured single-breasted jacket with notched lapels.',285,'modest-editorial.jpg'],
 ['Wide Trousers','Tailoring','Wool blend','A high-rise waist and wide leg create a clean line.',155,'sewing.jpg'],
 ['Evening Jacket','Tailoring','Velvet','A cropped jacket with a shawl collar.',260,'fashion-evening.jpg'],
 ['Drape Blouse','Separates','Silk crepe','A relaxed blouse with a folded neck detail.',135,'fashion-dress.jpg'],
 ['Linen Shirt','Separates','Linen','A boxy shirt with a button front and dropped shoulder.',110,'sewing.jpg'],
 ['Column Skirt','Separates','Cotton twill','A straight skirt with a discreet back vent.',125,'modest-editorial.jpg'],
 ['Sculpted Vest','Tailoring','Wool blend','A fitted vest with a shaped waist seam.',145,'sewing.jpg'],
 ['Bias Slip','Dresses','Silk satin','A bias-cut slip with slender adjustable straps.',175,'fashion-dress.jpg'],
 ['Ribbon Dress','Dresses','Cotton poplin','A sleeveless tiered dress with a tied back neckline.',180,'modest-fashion.jpg'],
 ['Fold Dress','Dresses','Viscose','An asymmetric wrap dress with a folded shoulder.',170,'evening-green.jpg'],
 ['Cocoon Coat','Outerwear','Wool blend','A rounded knee-length coat with a curved sleeve.',340,'modest-editorial.jpg'],
 ['Field Jacket','Outerwear','Cotton twill','A cropped utility jacket with four patch pockets.',295,'sewing.jpg'],
 ['Collar Cape','Outerwear','Wool blend','A short cape with a high standing collar.',225,'fashion-evening.jpg'],
 ['Neck Ribbon','Accessories','Silk','A narrow long silk ribbon with pointed ends.',65,'fashion-dress.jpg'],
 ['Pleat Shirt','Separates','Cotton poplin','A long-sleeved shirt with a front pleat.',95,'sewing.jpg'],
 ['Pleat Trouser','Tailoring','Linen','A tapered trouser with a pressed front pleat.',130,'modest-editorial.jpg'],
 ['Soft Blazer','Tailoring','Linen','An unstructured jacket with a relaxed shoulder.',210,'modest-fashion.jpg'],
 ['Tiered Skirt','Separates','Viscose','A lightweight skirt with three gathered tiers.',120,'evening-green.jpg'],
 ['Lapel Dress','Dresses','Wool blend','A tailored dress with a folded lapel.',205,'fashion-evening.jpg'],
 ['Studio Tunic','Separates','Linen','A long tunic with side vents and a rounded neck.',115,'modest-fashion.jpg']
];
const fashion=fashionRows.map(([name,category,material,description,price,img],i)=>({
 id:'fashion-'+i,name,category,description,sellingPrice:price,stock:8+i%6,status:'active',featured:i%5===0,
 ...study('fashion',i,name,img),productDetails:{collection:['Evening Edit','Studio Tailoring','Everyday Forms'][i%3],material,
 colors:['Ink','Sand','Olive'][i%3],measurements:'Sample size chart in cm. S: bust 84–88, waist 66–70. M: bust 89–93, waist 71–75. L: bust 94–98, waist 76–80.',
 care:'Sample care guidance. Follow the garment label.'},
 variants:['S','M','L'].map((size,j)=>({id:size,name:size+' / '+['Ink','Sand','Olive'][i%3],price,stock:3+j}))
}));
const jewelryRows=[
 ['Contour Ring','Rings','Gold vermeil','A curved band with a polished ridge.',145,'rings.jpg','Band width 4 mm'],
 ['Surface Ring','Rings','Sterling silver','A softly textured band with an irregular edge.',95,'ring-detail.jpg','Band width 5 mm'],
 ['Arc Pendant','Necklaces','Gold vermeil','An open arc suspended from a fine chain.',120,'gold-necklace.jpg','Pendant 18 × 12 mm'],
 ['Pearl Strand','Necklaces','Freshwater pearl','A graduated strand with a small clasp.',210,'pearl-necklace.jpg','Length 42 cm'],
 ['Filigree Drop','Earrings','Sterling silver','Open lattice drops with a slender hook.',135,'filigree-necklace.jpg','Drop 28 mm'],
 ['Sapphire Signet','Rings','Gold vermeil and sapphire','A dark inset stone sits within a broad face.',260,'gemstone-sapphire.jpg','Face 9 × 7 mm'],
 ['Link Bracelet','Bracelets','Sterling silver','Flattened links form a flexible chain.',155,'silver-bracelet.jpg','Length 18 cm'],
 ['Line Chain','Necklaces','Gold vermeil','A fine chain with a small round clasp.',110,'gold-chain.jpg','Length 45 cm'],
 ['Open Band','Rings','Sterling silver','An open band with rounded ends.',90,'filigree-ring.jpg','Band width 3 mm'],
 ['Stone Drop','Earrings','Gold vermeil and sapphire','A small stone drop on a narrow post.',195,'gemstone-sapphire.jpg','Drop 22 mm'],
 ['Contour Cuff','Bracelets','Gold vermeil','A slim open cuff with a raised edge.',180,'gemstone-gold.jpg','Width 6 mm'],
 ['Lattice Pendant','Necklaces','Gold vermeil','A pierced pendant with a repeating lattice.',165,'filigree-necklace.jpg','Pendant 24 mm'],
 ['Ripple Band','Rings','Gold vermeil','A rippled band with a matte recess.',130,'rings.jpg','Band width 4 mm'],
 ['Pearl Stud','Earrings','Freshwater pearl','A round pearl set on a simple post.',105,'pearl-necklace.jpg','Pearl diameter 7 mm'],
 ['Fine Link','Bracelets','Sterling silver','A close-link bracelet with a lobster clasp.',125,'silver-bracelet.jpg','Length 17 cm'],
 ['Sculpture Ring','Rings','Gold vermeil','A raised oval form tapering toward the band.',230,'ring-detail.jpg','Face 12 × 9 mm'],
 ['Arc Stud','Earrings','Sterling silver','A curved stud with a brushed face.',115,'filigree-ring.jpg','Width 12 mm'],
 ['Stone Pendant','Necklaces','Gold vermeil and sapphire','A framed stone on a fine chain.',245,'gemstone-gold.jpg','Pendant 16 × 10 mm']
];
const jewelry=jewelryRows.map(([name,category,material,description,price,img,dimensions],i)=>({
 id:'jewelry-'+i,name,category,description,sellingPrice:price,stock:6,status:'active',featured:i%4===0,
 ...study('jewelry',i,name,img),productDetails:{collection:['Contour','Lattice','Linework'][i%3],material,dimensions,
 care:'Sample care guidance. Store separately in a dry pouch.'}
}));
const menuGroups=[
 ['Small plates',[['Garden mezze','Chickpea purée, herbs and flatbread.',14,'Vegetarian','Sesame, wheat'],['Roasted carrots','Carrots with yogurt and toasted seeds.',12,'Vegetarian','Milk'],['Herb flatbread','Warm flatbread with olive oil and herbs.',9,'Vegetarian','Wheat'],['Olive plate','Mixed olives with citrus peel.',8,'Vegan',''],['Labneh bowl','Strained yogurt with cucumber and mint.',11,'Vegetarian','Milk'],['Spiced potatoes','Crisp potatoes with cumin and lemon.',10,'Vegan','']]],
 ['Salads',[['Market salad','Seasonal leaves, cucumber and lemon dressing.',15,'Vegan',''],['Tomato salad','Tomatoes, basil and olive oil.',14,'Vegan',''],['Lentil salad','Lentils, parsley and roasted vegetables.',16,'Vegan',''],['Grilled greens','Charred greens with yogurt dressing.',15,'Vegetarian','Milk'],['Citrus salad','Citrus, fennel and fresh mint.',14,'Vegan',''],['Cucumber salad','Cucumber with dill and tahini.',13,'Vegan','Sesame']]],
 ['Mains',[['Roast chicken','Roast chicken with lemon and potatoes.',26,'',''],['Mushroom rice','Rice with mushrooms and herbs.',22,'Vegetarian','Milk'],['Grilled fish','Grilled fish with greens and lemon.',29,'','Fish'],['Aubergine bake','Baked aubergine with tomato and herbs.',21,'Vegan',''],['Lamb rice','Slow-cooked lamb served with spiced rice.',28,'',''],['Herb pasta','Pasta with herbs and parmesan.',23,'Vegetarian','Wheat, milk'],['Chickpea stew','Chickpeas in a tomato and spice broth.',20,'Vegan',''],['Vegetable grill','Grilled seasonal vegetables with rice.',19,'Vegan','']]],
 ['Desserts',[['Date cake','Date cake with a spoon of cream.',11,'Vegetarian','Wheat, milk, egg'],['Citrus sorbet','A scoop of citrus sorbet.',8,'Vegan',''],['Pistachio custard','Baked custard with pistachio.',12,'Vegetarian','Milk, egg, nuts'],['Fruit plate','Sliced seasonal fruit.',9,'Vegan','']]],
 ['Drinks',[['Mint tea','Fresh mint steeped in hot water.',5,'Vegan',''],['Lemon cooler','Lemon and sparkling water.',7,'Vegan',''],['Espresso','A short espresso.',4,'Vegan',''],['Flat white','Espresso with steamed milk.',6,'Vegetarian','Milk']]]
];
const menu=menuGroups.flatMap(([category,items])=>items.map(([name,description,price,dietary,allergens],i)=>({id:category+'-'+i,name,description,price,dietary,allergens,category,active:true})));
const restaurant={businessCategory:'restaurant',timeZone:'Asia/Dubai',currency:'USD',menu,
 hours:Object.fromEntries(Array.from({length:7},(_,i)=>[i,{open:i===5?'12:00':'10:00',close:i===5?'23:00':'22:00'}])),
 tables:[{id:'table-2',name:'Table for two',capacity:2,active:true},{id:'table-4',name:'Table for four',capacity:4,active:true}]};
const technology={businessCategory:'general',currency:'USD',timeZone:'UTC',
 plans:[
 {id:'team',name:'Team',price:29,period:'month',description:'For small reporting teams.',features:'Three workspaces\nCSV exports\nScheduled reports',active:true},
 {id:'business',name:'Business',price:79,period:'month',description:'For teams sharing reports across departments.',features:'Ten workspaces\nApproval workflows\nScheduled reports',active:true},
 {id:'enterprise',name:'Enterprise',description:'For organizations that need a tailored deployment.',features:'Custom workspace allocation\nRole-based access\nDeployment consultation',active:true}],
 integrations:[
 {id:'csv',name:'CSV import',description:'Import tabular reporting data.',active:true},
 {id:'workspace',name:'Workspace connector',description:'Connect a workspace to reporting.',active:true},
 {id:'webhook',name:'Webhook export',description:'Send report events to an endpoint.',active:true}],
 projects:[
 {id:'demo',name:'Reporting workspace',description:'A sample view of the reporting interface.',image:image('analytics-screen.jpg'),active:true},
 {id:'approval',name:'Approval workflow',description:'A sample review and approval journey.',image:image('approval-flow.svg'),active:true}],
 useCases:[
 {id:'operations',name:'Operations reporting',description:'Review recurring operational reports in a shared workspace.',active:true},
 {id:'finance',name:'Finance review',description:'Compare reporting periods and route reports for review.',active:true},
 {id:'delivery',name:'Delivery tracking',description:'Follow project reporting across teams.',active:true}],
 services:[{id:'ops',name:'Operations reporting',description:'Review recurring operational reports.',active:true}]};
module.exports={fashion,jewelry,restaurant,technology};
