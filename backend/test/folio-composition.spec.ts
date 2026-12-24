import { applyFolioComposition, normalizeCatalogNarrative, dedupeGeneratedPreviewActions } from '../src/folio-composition';
import { validateWebsite, publicWebsite } from '../src/website-policy';

describe('editorial page composition', () => {
  const fixture = () => ({
    brandName: 'Example', pages: [
      { id: 'home', slug: '', sections: [
        { id: 'hero', type: 'hero', title: 'Welcome' },
        { id: 'selection', type: 'collection', preview: true, limit: 4 },
      ] },
      { id: 'shop', slug: 'shop', sections: [
        { id: 'catalog', type: 'collection', dataSource: 'catalog' },
        { id: 'group', type: 'group', children: [
          { id: 'story', type: 'text', title: 'Craft', body: 'Verified copy.' },
        ] },
        { id: 'contact', type: 'contact' },
      ] },
    ],
  });
  it('assigns responsive treatments by content role without changing merchant content or order', () => {
    const model: any = fixture();
    const original = structuredClone(model);
    applyFolioComposition(model);
    expect(model.pages[0].sections[1].folioLayout).toBe('selection-folio');
    expect(model.pages[1].sections[0].folioLayout).toBe('catalog-folio');
    expect(model.pages[1].sections[1].children[0].folioLayout).toBe('text-chapter');
    expect(model.pages[1].sections[2]).toEqual(original.pages[1].sections[2]);
    expect(validateWebsite(model).folioSystem).toBe('folio-v1');
    expect(publicWebsite(model).folioSystem).toBe('folio-v1');
  });
  it('preserves explicit editor choices and rejects treatments for unrelated sections', () => {
    const model: any = fixture();
    model.pages[0].sections[1].folioLayout = 'standard';
    applyFolioComposition(model);
    expect(model.pages[0].sections[1].folioLayout).toBe('standard');
    model.pages[0].sections[1].folioLayout = 'menu-register';
    expect(() => validateWebsite(model)).toThrow();
  });
  it('leaves old published sites unchanged until opted in', () => {
    expect(validateWebsite(fixture()).folioSystem).toBeUndefined();
  });
  it('removes only exact unlinked catalog repetitions from generated pages',()=>{
    const model:any={language:'en',pages:[{sections:[
      {id:'plans',type:'plans',dataSource:'catalog',title:'Team',body:'For teams.'},
      {id:'business',type:'about',title:'Business',body:'For larger teams.'},
      {id:'linked',type:'about',title:'Business',body:'For larger teams.',targetPageId:'contact'},
      {id:'detail',type:'about',title:'Business',body:'Additional deployment detail.'},
    ]}]};
    normalizeCatalogNarrative(model,{plans:[{name:'Team',description:'For teams.'},
      {name:'Business',description:'For larger teams.'}]});
    expect(model.pages[0].sections.map((s:any)=>s.id)).toEqual(['plans','linked','detail']);
    expect(model.pages[0].sections[0]).toMatchObject({title:'Plan comparison',body:''});
  });
});
it('removes an adjacent generated duplicate preview action without removing other journeys',()=>{
  const model:any={pages:[{sections:[{type:'group',children:[
    {type:'menu',preview:true,targetPageId:'menu'},
    {type:'button',targetPageId:'menu'},
    {type:'button',targetPageId:'booking'}
  ]}]}]};
  dedupeGeneratedPreviewActions(model);
  expect(model.pages[0].sections[0].children).toEqual([
    {type:'menu',preview:true,targetPageId:'menu'},
    {type:'button',targetPageId:'booking'}
  ]);
});
