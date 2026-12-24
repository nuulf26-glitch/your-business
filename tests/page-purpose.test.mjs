import test from 'node:test';
import assert from 'node:assert/strict';
import { websitePagePurpose } from '../src/editor/pagePurpose.js';

test('resolves generated page roles independently of opaque IDs', () => {
  const pages = [
    {id:'page-0', title:'Studio', slug:''},
    {id:'page-1', title:'Shop', slug:'shop'},
    {id:'page-2', title:'Lookbook', slug:'lookbook'},
    {id:'page-3', title:'Reservations', slug:'reservations'},
    {id:'page-4', title:'Commission inquiry', slug:'inquiry'},
    {id:'page-5', title:'قائمة الطعام', slug:'page-123'},
  ];
  assert.deepEqual(pages.map(p => websitePagePurpose(p,pages)),
    ['home','offering','journey','booking','contact','offering']);
});

test('uses nested content only when the page title is inconclusive', () => {
  const page={id:'page-2',title:'Explore',slug:'explore',sections:[
    {type:'group',children:[{type:'plans'}]}
  ]};
  assert.equal(websitePagePurpose(page,[{id:'page-0',slug:''},page]),'offering');
  assert.equal(websitePagePurpose({id:'about',title:'About'},[]),'about');
  assert.equal(websitePagePurpose(null,[]),undefined);
});
