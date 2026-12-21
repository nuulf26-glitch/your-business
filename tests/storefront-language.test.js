import test from 'node:test';
import assert from 'node:assert/strict';
import { appendCart } from '../src/services/cartPolicy.js';
import { storeLanguage, storeDirection, translateStore } from '../src/services/storefrontLocale.js';

test('Arabic storefront language survives cart additions and quantity updates',()=>{
  const product={id:'p',name:'منتج',storeUrl:'store',storeLanguage:'ar',price:10};
  const cart=appendCart([],product);
  assert.equal(cart[0].storeLanguage,'ar');
  assert.equal(appendCart(cart,product)[0].storeLanguage,'ar');
  assert.equal(storeDirection(storeLanguage(cart[0].storeLanguage)),'rtl');
  assert.equal(translateStore('ar','Continue to checkout'),'المتابعة إلى الدفع');
});
test('unknown storefront languages use English',()=>{
  assert.equal(appendCart([],{id:'p',name:'Item',storeUrl:'store',price:10,storeLanguage:'xx'})[0].storeLanguage,'en');
  assert.equal(storeDirection('xx'),'ltr');
});
