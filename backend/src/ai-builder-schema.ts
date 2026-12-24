// Structured plans keep provider output compatible with the editable CYB model.
const string = { type: 'string' };
const array = (items: unknown) => ({ type: 'array', items });
const object = (properties: Record<string, unknown>) => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: false
});
const choice = (...values: string[]) => ({ type: 'string', enum: values });
const copy = object({ heading: string, intro: string });
export const AI_BUILDER_SCHEMA = object({
  industry: choice('beauty','restaurant','fashion','jewelry','home','fitness','education','technology','realestate','wellness','travel','creative','retail','professional','other'),
  features: object({ commerce: { type: 'boolean' }, booking: { type: 'boolean' }, menu: { type: 'boolean' }, portfolio: { type: 'boolean' } }),
  palette: object({ primaryColor: string, backgroundColor: string, textColor: string, headingFont: string, bodyFont: string }),
  design: object({
    composition: choice('gallery','catalogue','journal','feature','product'),
    heroVariant: choice('split','editorial','framed','stacked','offset'),
    sectionVariant: choice('standard','centered','offset','columns'),
    density: choice('compact','comfortable','airy'), artDirection: choice('illustration','line')
  }),
  pages: object({
    home: object({ heading: string, intro: string, blocks: array(choice('about','offering','booking','contact')), previews: object({about:copy,offering:copy,contact:copy}) }),
    about: copy,
    offering: object({ heading: string, intro: string, highlights: array(object({ name: string, description: string })) }),
    contact: copy, booking: copy, menu: copy, portfolio: copy,
    faq: object({ heading: string, items: array(object({ question: string, answer: string })) })
  }),
  journey: object({ heading: string, intro: string, steps: array(object({ name: string, description: string })) }),
  extraPages: array(object({ title: string, heading: string, intro: string, sections: array(copy) }))
});
