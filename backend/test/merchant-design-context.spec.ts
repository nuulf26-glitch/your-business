import { merchantDesignContext, merchantDesignQuestions, merchantReviewFacts } from '../src/merchant-design-context';
import { publicProductDetails, productDataValidationError } from '../src/product-policy';
import { reviewGeneratedWebsite } from '../src/builder-quality';
const fixtures=require('../../tests/fixtures/rich-merchant-catalogs.cjs');

describe('merchant design context',()=>{
 it('provides rich public facts while excluding private, hidden and operational data',()=>{
  const products=[...fixtures.fashion,{name:'Hidden',status:'hidden',costPrice:123},
    {name:'Private',status:'archived',description:'private'}];
  const context=merchantDesignContext(products,{...fixtures.restaurant,secret:'secret',customerEmail:'private@example.test'});
  expect(context.products).toHaveLength(24);
  expect(context.products[0]).toMatchObject({name:'Column Dress',details:{material:'Silk crepe'},price:240});
  expect(context.menu).toHaveLength(28);
  expect(JSON.stringify(context)).not.toMatch(/costPrice|customerEmail|private@example|secret|imageUrl|stock/);
 });
 it('asks for missing facts and does not request verified fields again',()=>{
  expect(merchantDesignQuestions([],{},'Jewelry online store').map(q=>q.key)).toContain('products');
  expect(merchantDesignQuestions(fixtures.jewelry,{},'Jewelry online store')).toEqual([]);
  expect(merchantDesignQuestions(fixtures.fashion,{},'Fashion store')).toEqual([]);
  expect(merchantDesignQuestions([],fixtures.restaurant,'Restaurant menu')).toEqual([]);
  expect(merchantDesignQuestions([],{},'Restaurant menu').map(q=>q.key)).toEqual(['menu','hours']);
  expect(merchantDesignQuestions([],fixtures.technology,'Software platform').map(q=>q.key)).not.toContain('plans');
 });
 it('validates and projects only supported product specifications',()=>{
  expect(productDataValidationError({name:'Ring',productDetails:{material:'Silver'}})).toBeNull();
  expect(productDataValidationError({name:'Ring',productDetails:{secret:'x'}})).toBeTruthy();
  expect(publicProductDetails({material:'Silver',secret:'private'})).toEqual({material:'Silver'});
 });
 it('accepts supplied catalog prices in copy and still rejects invented prices',()=>{
  const model={pages:[{id:'home',sections:[{type:'hero',title:'Lunch',body:'Garden mezze costs $14.00.'}]}]};
  const facts=merchantReviewFacts(merchantDesignContext([],fixtures.restaurant));
  expect(()=>reviewGeneratedWebsite(structuredClone(model),{brief:'Restaurant',industry:'restaurant',facts})).not.toThrow();
  model.pages[0].sections[0].body='Lunch costs $999.00.';
  expect(()=>reviewGeneratedWebsite(model,{brief:'Restaurant',industry:'restaurant',facts})).toThrow(/numeric business claim/);
 });
});
