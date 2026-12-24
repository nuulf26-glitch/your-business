import {selectEditorialImage} from '../src/builder-editorial';
import {buildAiWebsite} from '../src/ai-website-builder';
import {validateWebsite} from '../src/website-policy';
import {AI_BUILDER_SCHEMA} from '../src/ai-builder-schema';

describe('technology design composition',()=>{
  it('uses a relevant conceptual interface for workflow briefs and preserves specific subjects',()=>{
    expect(selectEditorialImage('technology','Operations software with task workflows')).toMatchObject({
      image:'/images/editorial/workflow-workspace.svg',alt:expect.stringContaining('Conceptual')
    });
    expect(selectEditorialImage('technology','Document approval software')?.image).toContain('approval-flow.svg');
    expect(selectEditorialImage('technology','Reporting dashboard software')?.image).toContain('reporting-flow.svg');
    expect(selectEditorialImage('technology','سير العمل',false,true)?.alt).toContain('واجهة');
  });
  it('retains owned hero images and validates substantive editable extra pages',()=>{
    const plan={industry:'technology',features:{},palette:{},design:{},
      pages:{home:{heading:'Operations workspace',intro:'Review tasks in one workspace.'},
        about:{heading:'About the workspace',intro:'A workspace for operations teams.'},
        offering:{heading:'Workflow tools',intro:'Review the available workflow tools.'},
        contact:{heading:'Contact',intro:'Ask about the workspace.'}},
      extraPages:[{title:'Use cases',heading:'Operations use cases',intro:'Explore the supplied workflows.',
        sections:[{heading:'Review requests',intro:'Review a request before handing it to the next team.'},
          {heading:'Review requests',intro:'Duplicate heading.'},{heading:'Track handoffs',intro:'Follow the handoff between teams.'}]}]};
    const hero={url:'/api/v1/uploads/media/12345678-1234-1234-1234-123456789abc',alt:'Merchant workspace'};
    const {model}=buildAiWebsite(plan,'Example','Workflow software for operations teams',hero);
    expect(model.pages[0].sections[0].image).toBe(hero.url);
    const page=model.pages.find((p:any)=>p.title==='Use cases');
    expect(page.sections.filter((s:any)=>s.type!=='footer'&&s.type!=='text').map((s:any)=>s.title)).toEqual(['Operations use cases','Review requests','Track handoffs']);
    expect(page.sections.filter((s:any)=>s.type==='text').map((s:any)=>s.body)).toEqual([
      'Review a request before handing it to the next team.','Follow the handoff between teams.'
    ]);
    expect(validateWebsite(model,true)).toBeDefined();
    expect((AI_BUILDER_SCHEMA.properties.extraPages as any).items.required).toContain('sections');
  });
});
