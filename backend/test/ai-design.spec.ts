import { WebsiteController } from '../src/routes';
import { CYB_AI_MODEL } from '../src/ai-qa-budget';
import { applyAiWebsiteOperations, normalizeGeneratedWebsite } from '../src/ai-website';

function aiDatabase(extra: any = {}) {
  const tx = { $queryRaw: jest.fn().mockResolvedValue([{ id: 'reserved' }]) };
  return {
    business: { findFirst: jest.fn().mockResolvedValue(null) },
    subscription: { findUnique: jest.fn().mockResolvedValue({ status: 'ACTIVE', billingType: 'ONE_TIME' }) },
    $transaction: jest.fn(async (work: any) => work(tx)),
    apiThrottleBucket: { deleteMany: jest.fn().mockResolvedValue({ count: 1 }) },
    ...extra,
  };
}
describe('AI website design', () => {
  it('resolves the homepage when its visible title is brand-specific',()=>{
    const model={brandName:'Studio',pages:[
      {id:'page-0',slug:'',title:'Studio collection',sections:[{id:'intro',type:'about',title:'Introduction',body:'Original'}]},
      {id:'page-1',slug:'contact',title:'Contact',sections:[{id:'contact',type:'contact',title:'Contact',body:'Contact us'}]}
    ]};
    const result=applyAiWebsiteOperations(model,{operations:[{type:'update_section',pageId:'page-0',
      sectionId:'intro',fields:{body:'Concise introduction'}}]},'On the home page, shorten the introduction.');
    expect(result.model.pages[0].sections[0].body).toBe('Concise introduction');
    expect(model.pages[0].sections[0].body).toBe('Original');
  });
  const originalFetch=global.fetch;
  const originalKey=process.env.OPENAI_API_KEY;
  const originalModel=process.env.OPENAI_MODEL;
  beforeEach(()=>{delete process.env.OPENAI_MODEL;});
  afterEach(()=>{jest.restoreAllMocks();global.fetch=originalFetch;if(originalKey===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=originalKey; if(originalModel===undefined)delete process.env.OPENAI_MODEL;else process.env.OPENAI_MODEL=originalModel;});
  it('requests JSON explicitly and converts raw Responses output to an editable website',async()=>{
    process.env.OPENAI_API_KEY='test-only';
    const timeoutSpy=jest.spyOn(AbortSignal,'timeout');
    global.fetch=jest.fn(async (_url,init:any)=>{
      const body=JSON.parse(init.body);
      expect(body.model).toBe(CYB_AI_MODEL);
      expect(body.reasoning).toEqual({effort:'none'});
      // The provider rejects JSON mode if the input does not request JSON.
      if(body.text.format.type==='json_object'&&!/json/i.test(body.input))return {ok:false,status:400,json:async()=>({error:{code:'invalid_request_error'}})} as any;
      return {ok:true,json:async()=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({brandName:'LUNE',sections:[{type:'hero',title:'Flowers for every moment'},{type:'about',title:'Our story'},{type:'collection',title:'Bouquets'},{type:'footer',title:'Contact'}]})}]}]})} as any;
    });
    const result=await new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt:'Create a luxury flower shop'});
    expect(timeoutSpy).toHaveBeenCalledWith(50000);
    expect(result.model.brandName).toBe('LUNE');
    expect(result.model.pages[0].sections).toHaveLength(4);
    expect(result).not.toHaveProperty('freeDesignUsed');
  });
  it('uses the supported snapshot for both help paths even with a stale launch override', async()=>{
    process.env.OPENAI_API_KEY='test-only';
    process.env.OPENAI_MODEL='gpt-4o-mini-2024-07-18';
    global.fetch=jest.fn(async (_url,init:any)=>{
      const body=JSON.parse(init.body);
      expect(body.model).toBe(CYB_AI_MODEL);
      expect(body.reasoning).toEqual({effort:'none'});
      return {ok:true,json:async()=>({status:'completed',output_text:'Use the editor.'})} as any;
    });
    const controller=new WebsiteController(aiDatabase() as any);
    await expect(controller.aiHelp({user:{id:'test'}} as any,{message:'How do I edit?'})).resolves.toEqual({answer:'Use the editor.'});
    await expect(controller.publicAiHelp({message:'How do I edit?'})).resolves.toEqual({answer:'Use the editor.'});
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
  it('fails safely without a fallback call if the configured model is unknown',async()=>{
    process.env.OPENAI_API_KEY='test-only';process.env.OPENAI_MODEL='unrecognized';
    global.fetch=jest.fn();
    await expect(new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt:'Create a luxury flower shop'})).rejects.toThrow('configuration needs attention');
    expect(global.fetch).not.toHaveBeenCalled();
  });
  it('reserves a QA request before a strict builder call and refuses a mismatched response model', async()=>{
    const keys = ['CYB_AI_QA_ENVIRONMENT','RENDER_SERVICE_ID','CYB_AI_QA_STAGING_SERVICE_ID','CYB_AI_QA_RUN_ID',
      'CYB_AI_QA_EMAIL','CYB_AI_QA_MAX_MICRO_USD','CYB_AI_QA_EXPIRES_AT','CYB_AI_QA_MODEL'] as const;
    const saved = Object.fromEntries(keys.map(key=>[key,process.env[key]]));
    try {
      Object.assign(process.env,{CYB_AI_QA_ENVIRONMENT:'staging',RENDER_SERVICE_ID:'fixture-staging',
        CYB_AI_QA_STAGING_SERVICE_ID:'fixture-staging',CYB_AI_QA_RUN_ID:'fixture-run',
        CYB_AI_QA_EMAIL:'synthetic@example.test',CYB_AI_QA_MAX_MICRO_USD:'3300000',
        CYB_AI_QA_EXPIRES_AT:new Date(Date.now()+3600000).toISOString(),CYB_AI_QA_MODEL:CYB_AI_MODEL});
      process.env.OPENAI_API_KEY='test-only';
      const database={$queryRaw:jest.fn().mockResolvedValue([{totalHits:55000}])};
      global.fetch=jest.fn(async (_url,init:any)=>{
        expect(database.$queryRaw).toHaveBeenCalledTimes(1);
        const body=JSON.parse(init.body);
        expect(body.model).toBe(CYB_AI_MODEL);
        expect(body.reasoning.effort).toBe('none');
        expect(body.text.format).toMatchObject({type:'json_schema',strict:true,name:'cyb_website_plan'});
        return {ok:true,json:async()=>({status:'completed',model:'unexpected-model',output_text:'{}'})} as any;
      });
      const controller=new WebsiteController(aiDatabase(database) as any);
      const request={headers:{'x-cyb-qa-run':'fixture-run'},user:{id:'fixture-user',email:'synthetic@example.test'}} as any;
      await expect(controller.aiDesign(request,{prompt:'Create a synthetic flower shop',mode:'builder'})).rejects.toThrow('unexpected model');
      expect(global.fetch).toHaveBeenCalledTimes(1);
      process.env.CYB_AI_QA_MAX_MICRO_USD='0';
      await expect(controller.aiDesign(request,{prompt:'Create a synthetic flower shop',mode:'builder'})).rejects.toThrow('not authorized');
      expect(global.fetch).toHaveBeenCalledTimes(1);
    } finally {
      for (const key of keys) { if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key]; }
    }
  });
  it('rejects a truncated design without returning a broken editor model',async()=>{
    process.env.OPENAI_API_KEY='test-only';
    global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({status:'incomplete',output:[]})});
    await expect(new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt:'Create a luxury flower shop'})).rejects.toThrow('The design was interrupted');
  });
  it('normalizes object-shaped AI copy and FAQ data into render-safe editable text',async()=>{
    process.env.OPENAI_API_KEY='test-only';
    const generated={brandName:'LUNE',sections:[
      {type:'hero',title:'Ritual, refined',body:'Thoughtful skincare.'},
      {type:'about',title:'Our story',body:'Care in every detail.'},
      {type:'faq',title:'Questions, answered.',body:{question:'How do I use it?',answer:'Follow the label.'},items:[{question:{text:'How do I use it?'},answer:{question:'How do I use it?',answer:'Follow the label.'}}]},
      {type:'footer',title:'LUNE',body:'Skincare, considered.'}
    ]};
    global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({status:'completed',output_text:JSON.stringify(generated)})});
    const result=await new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt:'Create a skincare website with a frequently asked questions section'});
    const faq=result.model.pages[0].sections.find((section:any)=>section.type==='faq');
    expect(faq.body).toBe('How do I use it? — Follow the label.');
    expect(faq.items).toEqual([{question:'How do I use it?',answer:'How do I use it? — Follow the label.'}]);
    expect(typeof faq.title).toBe('string');
  });
  it('applies focused AI edits and preserves all untouched website data',async()=>{
    process.env.OPENAI_API_KEY='test-only';
    global.fetch=jest.fn(async (_url,init:any)=>{
      const body=JSON.parse(init.body);
      expect(body.model).toBe(CYB_AI_MODEL);
      expect(body.reasoning).toEqual({effort:'none'});
      expect(body.text.format.type).toBe('json_object');
      expect(body.input).toContain('Existing editable website JSON');
      return {ok:true,json:async()=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({summary:'Changed the background and enlarged the hero heading.',operations:[
        {type:'site_style',fields:{backgroundColor:'#101010'}},
        {type:'update_section',pageId:'home',sectionId:'hero',fields:{style:{fontSize:72}}}
      ]})}]}]})} as any;
    });
    const model={editorVersion:2,brandName:'LUNE',backgroundColor:'#ffffff',pages:[{id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero',title:'Lune',body:'Flowers',style:{fontSize:48}},{id:'products',type:'collection',title:'Products',body:'Our collection'}]}]};
    const result=await new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt:'Make the background black and make the heading larger',mode:'modify',model});
    expect(result.model.backgroundColor).toBe('#101010');
    expect(result.model.pages[0].sections[0].style.fontSize).toBe(72);
    expect(result.model.pages[0].sections[1]).toEqual(model.pages[0].sections[1]);
    expect(model.backgroundColor).toBe('#ffffff');
  });
  it('does not allow the model to delete content unless the user requested deletion',()=>{
    const model={brandName:'LUNE',sections:[{id:'hero',type:'hero'},{id:'about',type:'about'}]};
    expect(()=>applyAiWebsiteOperations(model,{operations:[{type:'delete_section',sectionId:'about'}]},'Make the site more elegant')).toThrow('remove content you did not ask to remove');
  });
  it('turns gallery item output into editable image placeholders instead of rejecting the edit',()=>{
    const model={editorVersion:2,brandName:'LUNE',pages:[{id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero',title:'Welcome'},{id:'footer',type:'footer',title:'LUNE'}]}]};
    const result=applyAiWebsiteOperations(model,{operations:[{type:'add_section',pageId:'home',afterSectionId:'hero',section:{type:'gallery',title:'Our skincare',items:[{alt:'Serum bottle'},{alt:'Face cream'},{alt:'Skincare routine'}]}}]},'Add product photos');
    const gallery=result.model.pages[0].sections.find((section:any)=>section.type==='gallery');
    expect(gallery.imagePlaceholderCount).toBe(3);
    expect(result.model.pages[0].sections.map((section:any)=>section.id)).toEqual(['hero',gallery.id,'footer']);
    expect(model.pages[0].sections).toHaveLength(2);
  });
  it('routes all seven requested edit prompts through the AI response parser into editable changes',async()=>{
    process.env.OPENAI_API_KEY='test-only';
    const model={editorVersion:2,brandName:'LUNE',backgroundColor:'#f5f2ea',textColor:'#171513',pages:[{id:'home',slug:'',title:'Home',sections:[
      {id:'hero',type:'hero',title:'Lune',body:'Skincare',style:{fontSize:56}},
      {id:'products',type:'collection',title:'The collection',body:'Explore the products'},
      {id:'contact',type:'contact',title:'Contact',body:'Get in touch'},
      {id:'footer',type:'footer',title:'Lune',body:'Footer'}
    ]}]};
    const cases:Array<{prompt:string;output:Record<string,any>;verify:(website:Record<string,any>)=>void}>=[
      {prompt:'Add a product gallery with six products.',output:{operations:[{type:'add_section',pageId:'home',afterSectionId:'hero',section:{type:'collection',title:'Six products',body:'Explore our collection',limit:6}}]},verify:website=>{const section=website.pages[0].sections.find((item:any)=>item.type==='collection'&&item.limit===6);expect(section).toBeTruthy();}},
      {prompt:'Change the background to black.',output:{operations:[{type:'site_style',fields:{backgroundColor:'#000000',textColor:'#ffffff'}}]},verify:website=>{expect(website.backgroundColor).toBe('#000000');expect(website.textColor).toBe('#ffffff');}},
      {prompt:'Move the contact section above the product collection.',output:{operations:[{type:'move_section',pageId:'home',sectionId:'contact',beforeSectionId:'products'}]},verify:website=>{const sections=website.pages[0].sections;expect(sections.findIndex((item:any)=>item.id==='contact')).toBeLessThan(sections.findIndex((item:any)=>item.id==='products'));}},
      {prompt:'Make the website mobile-friendly.',output:{operations:[{type:'update_section',pageId:'home',sectionId:'hero',fields:{responsive:{phone:{fontSize:32,paddingY:32,maxWidth:420},ipad:{fontSize:42,paddingY:48}}}}]},verify:website=>{expect(website.pages[0].sections[0].responsive.phone.fontSize).toBe(32);expect(website.pages[0].sections[0].responsive.ipad.paddingY).toBe(48);}},
      {prompt:'Make the main heading bigger and center it.',output:{operations:[{type:'update_section',pageId:'home',sectionId:'hero',fields:{style:{fontSize:76,textAlign:'center'}}}]},verify:website=>{expect(website.pages[0].sections[0].style.fontSize).toBe(76);expect(website.pages[0].sections[0].style.textAlign).toBe('center');}},
      {prompt:'Add a new FAQ section above the footer.',output:{operations:[{type:'add_section',pageId:'home',afterSectionId:'contact',section:{type:'faq',title:'Frequently asked questions',body:'Answers to common questions.',items:[{question:'How do I use these products?',answer:'Add your verified product instructions here.'}]}}]},verify:website=>{const sections=website.pages[0].sections;const faq=sections.findIndex((item:any)=>item.type==='faq');expect(faq).toBeGreaterThan(sections.findIndex((item:any)=>item.id==='contact'));expect(faq).toBeLessThan(sections.findIndex((item:any)=>item.id==='footer'));}},
      {prompt:'Add a new section explaining our skincare products.',output:{operations:[{type:'add_section',pageId:'home',afterSectionId:'products',section:{type:'about',label:'Our skincare',title:'A thoughtful skincare routine',body:'Add verified information about your ingredients, use, and routine here.'}}]},verify:website=>{expect(website.pages[0].sections.some((item:any)=>item.label==='Our skincare')).toBe(true);}},
      {prompt:'Remove the second section.',output:{operations:[{type:'delete_section',pageId:'home',sectionId:'products'}]},verify:website=>{expect(website.pages[0].sections.map((item:any)=>item.id)).toEqual(['hero','contact','footer']);}},
    ];
    for(const {prompt,output,verify} of cases){
      global.fetch=jest.fn(async (_url,init:any)=>{
        const request=JSON.parse(init.body);
        expect(request.input).toContain(prompt);
        expect(request.input).toContain('Existing editable website JSON');
        return {ok:true,json:async()=>({status:'completed',output_text:JSON.stringify(output)})} as any;
      });
      const result=await new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt,mode:'modify',model});
      verify(result.model);
      expect(result.model.pages[0].sections.some((item:any)=>item.id==='hero')).toBe(true);
    }
  });
  it('creates an editable beige luxury skincare website from the requested prompt',async()=>{
    process.env.OPENAI_API_KEY='test-only';
    const generated={brandName:'LUNE SKIN',primaryColor:'#a6957b',backgroundColor:'#ffffff',textColor:'#211d18',headingFont:'Georgia',bodyFont:'Arial',sections:[
      {type:'hero',title:'Ritual, refined',body:'Thoughtful skincare for daily rituals.'},
      {type:'about',title:'Care in every detail',body:'Created for a considered routine.'},
      {type:'gallery',title:'Skincare imagery',body:'Add your product and lifestyle photography.',imagePlaceholderCount:3},
      {type:'collection',title:'The collection',body:'Explore our products.'},
      {type:'contact',title:'Get in touch',body:'Questions about your routine?'},
      {type:'footer',title:'Lune Skin',body:'Skincare, considered.'}
    ]};
    global.fetch=jest.fn(async (_url,init:any)=>{
      const request=JSON.parse(init.body);
      expect(request.input).toContain('Create a luxury skincare website with beige and white colors.');
      expect(request.instructions).toContain('imagePlaceholderCount:3');
      expect(request.instructions).toContain('Do not output bracketed placeholders');
      expect(request.instructions).toContain('publication-ready copy');
      expect(request.text.format.type).toBe('json_object');
      return {ok:true,json:async()=>({status:'completed',output_text:JSON.stringify(generated)})} as any;
    });
    const result=await new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt:'Create a luxury skincare website with beige and white colors.'});
    expect(result.model.backgroundColor).toBe('#ffffff');
    expect(result.model.pages[0].sections.map((section:any)=>section.type)).toContain('collection');
    expect(result.model.pages[0].sections.map((section:any)=>section.type)).toContain('contact');
    expect(result.model.pages[0].sections.find((section:any)=>section.type==='gallery').imagePlaceholderCount).toBe(3);
  });
  it('replaces AI copy placeholders with complete editable copy and removes placeholder list items',()=>{
    const normalized=normalizeGeneratedWebsite({brandName:'[Add your business name]',sections:[
      {type:'hero',title:'[Add your mission statement here.]',body:'Add a short description of your business.'},
      {type:'services',title:'Services',body:'Choose the service that fits.',items:['[Add more services here.]',{name:'Insert your service name',description:'Add your service details.'}]},
      {type:'contact',title:'Contact',body:'[Add your email]'},
    ]});
    expect(normalized.brandName).toBe('Your business');
    expect(normalized.sections[0]).toMatchObject({title:'Your business',body:'Discover what this business offers and how to get started.'});
    expect(normalized.sections[1].items).toEqual([]);
    expect(normalized.sections[2]).toMatchObject({title:'Contact',body:'Get in touch to ask a question or learn more.'});
    expect(JSON.stringify(normalized)).not.toMatch(/\[(?:Add|Insert|Enter)/i);
  });
  it('rejects malformed responsive values and out-of-range product limits without changing the source model',()=>{
    const model={brandName:'LUNE',pages:[{id:'home',slug:'',title:'Home',sections:[{id:'products',type:'collection',title:'Products',body:''}]}]};
    expect(()=>applyAiWebsiteOperations(model,{operations:[{type:'update_section',pageId:'home',sectionId:'products',fields:{limit:25}}]},'Show more products')).toThrow('invalid product collection size');
    expect(()=>applyAiWebsiteOperations(model,{operations:[{type:'update_section',pageId:'home',sectionId:'products',fields:{responsive:{tablet:{fontSize:30}}}}]},'Make it responsive')).toThrow('invalid responsive settings');
    expect(model.pages[0].sections[0]).not.toHaveProperty('limit');
  });
  it('asks for a specific section before an ambiguous deletion and keeps the source website intact',()=>{
    const model={brandName:'LUNE',pages:[{id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero',title:'Welcome',label:'Hero'},{id:'story',type:'about',title:'Our Story',label:'About'},{id:'footer',type:'footer',title:'Contact',label:'Footer'}]}]};
    expect(()=>applyAiWebsiteOperations(model,{operations:[{type:'delete_section',pageId:'home',sectionId:'story'}]},'Remove a section')).toThrow('specify the section by its title or position');
    expect(model.pages[0].sections).toHaveLength(3);
  });
  it('does not insert a new section at the start when its requested anchor is missing',()=>{
    const model={brandName:'LUNE',pages:[{id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero',title:'Welcome'}]}]};
    expect(()=>applyAiWebsiteOperations(model,{operations:[{type:'add_section',pageId:'home',afterSectionId:'missing',section:{type:'faq',title:'FAQ'}}]},'Add an FAQ')).toThrow('referenced a missing section');
    expect(model.pages[0].sections).toHaveLength(1);
  });
  it('resolves pricing to the unique Plans page while rejecting unknown pages',()=>{
    const model={brandName:'Example',pages:[
      {id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero',title:'Welcome'}]},
      {id:'plans',slug:'plans',title:'Plans',sections:[{id:'intro',type:'about',title:'Plans',body:'Compare plans.'}]},
    ]};
    const ops={operations:[{type:'update_section',pageId:'plans',sectionId:'intro',fields:{body:'Compare available plans.'}}]};
    expect(applyAiWebsiteOperations(model,ops,'On the pricing page, clarify the introduction.').model.pages[1].sections[0].body)
      .toBe('Compare available plans.');
    expect(()=>applyAiWebsiteOperations(model,ops,'On the shipping page, clarify the introduction.')).toThrow('requested page was not found');
    expect(model.pages[1].sections[0]).toMatchObject({body:'Compare plans.'});
  });
  it('prefers the dedicated Plans page over a homepage plan preview',()=>{
    const model={brandName:'Example',pages:[
      {id:'home',slug:'',title:'Home',sections:[{id:'preview',type:'plans',title:'Plans'}]},
      {id:'plans',slug:'plans',title:'Plans',sections:[{id:'intro',type:'about',title:'Plans',body:'Compare plans.'}]},
    ]};
    const ops={operations:[{type:'update_section',pageId:'plans',sectionId:'intro',fields:{body:'Compare available plans.'}}]};
    expect(applyAiWebsiteOperations(model,ops,'On the pricing page, clarify the introduction.')
      .model.pages[1].sections[0].body).toBe('Compare available plans.');
  });
  it('resolves an existing page ID returned as an edit link and rejects unsafe URLs',()=>{
    const model={brandName:'Example',pages:[
      {id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero',title:'Welcome'}]},
      {id:'contact',slug:'contact',title:'Contact',sections:[{id:'form',type:'contact',title:'Contact'}]}
    ]};
    const edit=(href:string)=>applyAiWebsiteOperations(model,{operations:[{type:'update_section',pageId:'home',
      sectionId:'hero',fields:{buttonText:'Inquire',href}}]},'On the home page, clarify the inquiry action.');
    expect(edit('contact').model.pages[0].sections[0]).toMatchObject({targetPageId:'contact',buttonText:'Inquire'});
    expect(()=>edit('javascript:alert(1)')).toThrow('unsafe link');
  });
  it('keeps a missing provider key explicit and reports AI as unavailable',async()=>{
    delete process.env.OPENAI_API_KEY;
    const fetchSpy=jest.fn();global.fetch=fetchSpy as any;
    const controller=new WebsiteController(aiDatabase() as any);
    expect(await controller.aiStatus({user:{id:'test'}} as any)).toEqual({available:false,entitled:true,flexibleBuilderAvailable:false,imageAvailable:false,usageLimited:false});
    await expect(controller.aiDesign({user:{id:'test'}} as any,{prompt:'Create a luxury skincare website'})).rejects.toThrow('OPENAI_API_KEY is not configured on the API service');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it('normalizes a non-JSON upstream error without exposing provider response details',async()=>{
    process.env.OPENAI_API_KEY='test-only';
    global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>{throw new Error('upstream body unavailable')},headers:{get:()=>null}});
    await expect(new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt:'Create a luxury skincare website'})).rejects.toThrow('AI returned an unreadable response');
  });
  it.each([
    [401,'AI connection needs attention'],
    [429,'The AI provider is busy or unavailable'],
  ])('returns a safe actionable message for provider HTTP %s',async(status,message)=>{
    process.env.OPENAI_API_KEY='test-only';
    global.fetch=jest.fn().mockResolvedValue({ok:false,status,json:async()=>({error:{code:'provider_code',message:'private provider detail'}}),headers:{get:()=> 'request-id'}});
    await expect(new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt:'Create a luxury skincare website'})).rejects.toThrow(message as string);
  });
  it('keeps the existing model unchanged after a provider network failure',async()=>{
    process.env.OPENAI_API_KEY='test-only';
    global.fetch=jest.fn().mockRejectedValue(Object.assign(new Error('timeout'),{name:'TimeoutError'}));
    const model={editorVersion:2,brandName:'LUNE',backgroundColor:'#ffffff',pages:[{id:'home',slug:'',title:'Home',sections:[{id:'hero',type:'hero',title:'Welcome',body:'Existing copy'}]}]};
    await expect(new WebsiteController(aiDatabase() as any).aiDesign({user:{id:'test'}} as any,{prompt:'Make the heading bigger',mode:'modify',model})).rejects.toThrow('Your current website was not changed');
    expect(model.pages[0].sections[0].title).toBe('Welcome');
  });
});
