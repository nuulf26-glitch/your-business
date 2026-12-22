import { BadRequestException } from '@nestjs/common';
const textFields=['name','description','category'];
export const namedProductMention=(prompt:string,name:unknown)=>{
  if(typeof name!=='string'||!name.trim())return false;
  const escaped=name.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  return new RegExp('(?:^|[^\\p{L}\\p{N}])'+escaped+'(?:$|[^\\p{L}\\p{N}])','iu').test(prompt);
};
const explicitNumber=(prompt:string,value:number)=>{
  const numbers=prompt.match(/\d+(?:\.\d+)?/g)||[];
  return numbers.length===1&&Number(numbers[0])===value;
};
export function prepareProductEdit(operation:any,rows:any[],prompt:string){
  const fail=()=>{throw new BadRequestException('Specify one existing product and the fields to change. No product was updated.');};
  if(operation?.type==='update_product_variant'){
    const row=rows.find(p=>p.id===operation.productId);
    if(!row||!String(prompt).toLocaleLowerCase().includes(String(row.name).toLocaleLowerCase())||!Array.isArray(row.data?.variants))return fail();
    const variants=row.data.variants as any[],index=variants.findIndex(v=>String(v.id||v.sku||v.name)===operation.variantId);
    const variant=variants[index],fields=operation.fields;
    const matches=variants.filter(v=>v&&typeof v==='object'&&(namedProductMention(prompt,v.name)||namedProductMention(prompt,v.sku)));
    if(!variant||matches.length!==1||matches[0]!==variant||!fields||typeof fields!=='object'||Array.isArray(fields)||
      !Object.keys(fields).length||Object.keys(fields).some(k=>!['name','price','stock'].includes(k)))return fail();
    for(const [key,value] of Object.entries(fields)){
      if(key==='name'&&(typeof value!=='string'||!value.trim()||value.length>100||!/rename|name|اسم|سمّ/iu.test(prompt)))return fail();
      if(key==='price'||key==='stock'){
        const intent=key==='price'?/price|cost|سعر/iu:/stock|inventory|مخزون/iu;
        if(typeof value!=='number'||!Number.isFinite(value)||value<0||(key==='stock'&&!Number.isInteger(value))||
          !intent.test(prompt)||!explicitNumber(prompt,value))return fail();
      }
    }
    if(Object.entries(fields).every(([key,value])=>variant[key]===value))return fail();
    const updated=variants.map((v,i)=>i===index?{...v,...fields}:v);
    return {id:row.id,revision:row.updatedAt.toISOString(),name:row.name,fields:{variants:updated},before:{variants}};
  }
  if(!operation||operation.type!=='update_product'||typeof operation.productId!=='string'||!operation.fields||typeof operation.fields!=='object'||Array.isArray(operation.fields))return fail();
  const row=rows.find(p=>p.id===operation.productId);
  if(!row||(!prompt.toLocaleLowerCase().includes(String(row.name).toLocaleLowerCase())&&!prompt.includes(row.id)))return fail();
  const fields=operation.fields,keys=Object.keys(fields);
  if(!keys.length||keys.some(k=>!['name','description','category','featured','sellingPrice','stock'].includes(k)))return fail();
  const intentByField:Record<string,RegExp>={
    name:/rename|name|اسم|سمّ/iu,description:/description|describe|copy|وصف/iu,
    category:/category|categorize|categorise|فئة|تصنيف/iu,featured:/feature|featured|تمييز|مميز/iu,
    sellingPrice:/price|cost|سعر/iu,stock:/stock|inventory|مخزون/iu
  };
  if(keys.some(k=>!intentByField[k].test(prompt)))return fail();
  if(Array.isArray(row.data?.variants)&&row.data.variants.length&&keys.some(k=>['sellingPrice','stock'].includes(k)))return fail();
  for(const [key,value] of Object.entries(fields)){
    if(textFields.includes(key)&&(typeof value!=='string'||!value.trim()||value.length>(key==='description'?2000:200)))return fail();
    if(key==='featured'&&(typeof value!=='boolean'||!/(?:feature|featured|تمييز|مميز)/iu.test(prompt)))return fail();
    if(['sellingPrice','stock'].includes(key)){
      const intent=key==='stock'?/stock|inventory|مخزون/iu:/price|cost|سعر/iu;
      if(typeof value!=='number'||!Number.isFinite(value)||value<0||(key==='stock'&&!Number.isInteger(value))||!intent.test(prompt)||
        !explicitNumber(prompt,value))return fail();
    }
  }
  const data=(row.data||{}) as Record<string,unknown>;
  if(keys.every(k=>fields[k]===(k==='name'?row.name:data[k])))return fail();
  return {id:row.id,revision:row.updatedAt.toISOString(),name:row.name,fields,
    before:Object.fromEntries(keys.map(k=>[k,k==='name'?row.name:data[k]??null]))};
}
