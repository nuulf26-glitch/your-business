// Public-facing merchant facts only. Never pass raw settings, costs, customer
// records, credentials or media URLs to a generation provider.
type Row=Record<string,any>;
const text=(v:unknown,n=240)=>typeof v==='string'?v.trim().slice(0,n):'';
const amount=(v:unknown)=>v!==''&&v!=null&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):undefined;
const active=(v:unknown):Row[]=>Array.isArray(v)?v.filter(x=>x&&typeof x==='object'&&x.active!==false&&!['hidden','archived'].includes(String(x.status||''))):[];
const details=(v:unknown)=>{const d=v&&typeof v==='object'?v as Row:{};return Object.fromEntries(
  ['collection','material','dimensions','care','measurements','colors'].map(k=>[k,text(d[k],400)]).filter(([,s])=>s));};
export function merchantDesignContext(products:Row[],catalog:Row={}) {
  const productRows=active(products).slice(0,40).map(p=>({
    name:text(p.name,100),category:text(p.category,100),description:text(p.description,500),
    price:amount(p.sellingPrice??p.price),details:details(p.productDetails),
    options:active(p.variants).slice(0,12).map(v=>text(v.name,80)).filter(Boolean),
    featured:p.featured===true
  }));
  const list=(rows:unknown,kind:string)=>active(rows).slice(0,40).map(r=>({
    name:text(r.name,100),description:text(r.description,400),
    ...(kind==='menu'?{category:text(r.category,80),dietary:text(r.dietary,120),allergens:text(r.allergens,160),price:amount(r.price)}:{}),
    ...(kind==='plans'?{price:amount(r.price),period:text(r.period,40),features:text(r.features,600)}:{}),
    ...(kind==='integrations'?{url:undefined}:{}),
  }));
  const hours=Object.fromEntries(Object.entries(catalog.hours||{}).filter(([k,v])=>/^[0-6]$/.test(k)&&v&&typeof v==='object')
    .map(([k,v])=>{const r=v as Row;return [k,{closed:r.closed===true,open:text(r.open,5),close:text(r.close,5)}]}));
  return {currency:/^[A-Z]{3}$/.test(String(catalog.currency))?catalog.currency:'USD',
    products:productRows,menu:list(catalog.menu,'menu'),plans:list(catalog.plans,'plans'),
    integrations:list(catalog.integrations,'integrations'),services:list(catalog.services,'services'),useCases:list(catalog.useCases,'useCases'),
    projects:list(catalog.projects,'projects'),hours};
}

export function merchantDesignQuestions(products:Row[],catalog:Row,brief='') {
  const context=merchantDesignContext(products,catalog);
  const questions:Array<{key:string;question:string;destination:string}>=[];
  const ask=(key:string,question:string,destination:string)=>questions.push({key,question,destination});
  if(/fashion|clothing|jewelry|jewellery|shop|store|منتجات|مجوهرات|أزياء|متجر/iu.test(brief)||context.products.length){
    if(!context.products.length)ask('products','Which products, prices, stock and authorized photos can you supply?','Products');
    else if(context.products.some(p=>!p.description))ask('descriptions','What should customers know about each product?','Products');
    if(/fashion|clothing|أزياء/iu.test(brief)&&context.products.some(p=>!p.details.measurements))
      ask('measurements','What garment measurements and size guidance can you verify?','Products');
    if(/jewelry|jewellery|مجوهرات/iu.test(brief)&&context.products.some(p=>!p.details.material||!p.details.dimensions||!p.details.care))
      ask('jewelryDetails','What are the verified materials, dimensions and care instructions?','Products');
  }
  if(/restaurant|café|cafe|مطعم|مقهى/iu.test(brief)){
    if(!context.menu.length)ask('menu','What dishes, categories, prices and dietary information should appear?','Business workspace → Menu');
    if(!Object.keys(context.hours).length)ask('hours','What are your opening hours and time zone?','Business workspace → Hours');
  }
  if(/software|saas|technology|برمج/iu.test(brief)){
    if(!context.plans.length)ask('plans','Which pricing plans, billing periods and features can you verify?','Business workspace → Pricing plans');
    if(!context.integrations.length)ask('integrations','Which integrations are supported?','Business workspace → Integrations');
    if(!context.projects.length)ask('screenshots','Which product screenshots or demonstrations may we show?','Business workspace → Projects');
    if(!context.useCases.length)ask('useCases','Which use cases can you describe accurately?','Business workspace → Use cases');
  }
  return questions;
}

// Include verified public prices in the factual review context. The reviewer
// still rejects numbers absent from both the brief and the merchant catalog.
export function merchantReviewFacts(context:Record<string,unknown>={}) {
  const currency=String(context.currency||'USD');
  const symbol=({USD:'$',GBP:'£',EUR:'€'} as Record<string,string>)[currency];
  const rows=['products','menu','plans','services'].flatMap(key=>Array.isArray(context[key])?context[key] as Row[]:[]);
  return rows.flatMap(row=>[row.name,row.description,...(row.details?Object.values(row.details):[]),
    ...(typeof row.price==='number'?[currency+' '+row.price,currency+' '+row.price.toFixed(2),
      ...(symbol?[symbol+row.price,symbol+row.price.toFixed(2)]:[])]:[])]).filter(Boolean).join(' ');
}
