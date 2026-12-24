import test from 'node:test';
import assert from 'node:assert/strict';
import { productPageMetadata, tags } from '../src/seo/metadata.js';

test('product pages expose their own canonical, description and structured data', () => {
  const data = productPageMetadata({ id:'p1', name:'Silver ring', storeName:'Studio',
    description:'A polished silver band.', imageUrl:'/images/ring.jpg' });
  assert.equal(data.url, 'https://getcyb.fit/product/p1');
  assert.equal(data.title, 'Silver ring — Studio');
  const elements = tags(data, false);
  assert(elements.some(([tag, attrs]) => tag==='link' && attrs.rel==='canonical' && attrs.href===data.url));
  assert(elements.some(([tag, attrs]) => tag==='meta' && attrs.name==='description' && attrs.content===data.description));
  assert.equal(JSON.parse(elements.find(([tag])=>tag==='script')[2])['@type'], 'Product');
  assert.equal(productPageMetadata({id:'p2',name:'Ring',imageUrl:'//untrusted.test/a'}).image, undefined);
});
