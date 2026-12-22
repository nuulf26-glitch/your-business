import { prepareProductEdit } from '../src/ai-product-edits';

const row={id:'p1',name:'Silver earrings',updatedAt:new Date('2026-01-01T00:00:00Z'),
  data:{description:'Existing copy',sellingPrice:50,stock:4,featured:false}};
const op=(fields:Record<string,unknown>,productId='p1')=>({type:'update_product',productId,fields});

describe('product edit proposals',()=>{
  it('returns an explicitly requested edit and revision without writing the product',()=>{
    const result=prepareProductEdit(op({description:'Updated copy'}),[row],'Update the description of Silver earrings');
    expect(result).toMatchObject({id:'p1',revision:row.updatedAt.toISOString(),before:{description:'Existing copy'},fields:{description:'Updated copy'}});
    expect(row.data.description).toBe('Existing copy');
  });
  it('rejects unknown products, unrelated fields and unchanged values',()=>{
    for(const operation of [op({description:'New'},'other'),op({name:'Other'}),op({description:'Existing copy'}),op({imageUrl:'https://example.test'})])
      expect(()=>prepareProductEdit(operation,[row],'Update the description of Silver earrings')).toThrow();
  });
  it('requires exact explicit price and stock values and rejects variant-wide changes',()=>{
    expect(prepareProductEdit(op({sellingPrice:60}),[row],'Set price of Silver earrings to 60').fields.sellingPrice).toBe(60);
    expect(()=>prepareProductEdit(op({sellingPrice:61}),[row],'Set price of Silver earrings to 60')).toThrow();
    expect(()=>prepareProductEdit(op({stock:2}),[{...row,data:{...row.data,variants:[{}]}}],'Set stock of Silver earrings to 2')).toThrow();
  });
  it('changes only the named option using the exact requested value',()=>{
    const product={...row,data:{...row.data,variants:[{id:'large',name:'Large',price:50,stock:4},{id:'small',name:'Small',price:45,stock:3}]}};
    const operation={type:'update_product_variant',productId:'p1',variantId:'large',fields:{stock:2}};
    const change=prepareProductEdit(operation,[product],'Set stock of Large option for Silver earrings to 2');
    expect(change.fields.variants[0].stock).toBe(2);
    expect(change.fields.variants[1]).toEqual(product.data.variants[1]);
    expect(product.data.variants[0].stock).toBe(4);
    expect(()=>prepareProductEdit(operation,[product],'Set stock of Small option for Silver earrings to 2')).toThrow();
    expect(()=>prepareProductEdit(operation,[product],'Set stock of Large option for Silver earrings to 3')).toThrow();
  });
});
