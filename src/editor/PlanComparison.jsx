export default function PlanComparison({plans,language='en'}) {
  const ar=language==='ar';
  const features=[...new Set(plans.flatMap(p=>typeof p.features==='string'?p.features.split('\n').map(v=>v.trim()).filter(Boolean):[]))];
  if(plans.length<2||!features.length)return null;
  return <div className="cyb-plan-comparison" role="region" aria-label={ar?'مقارنة الخطط':'Compare plan features'} tabIndex={0}>
    <p className="cyb-plan-scroll-hint">{ar?'مرّر أفقياً لمقارنة الخطط.':'Scroll horizontally to compare plans.'}</p>
    <table><caption>{ar?'مقارنة الخطط':'Compare plan features'}</caption>
      <thead><tr><th scope="col">{ar?'الميزة':'Feature'}</th>{plans.map(p=><th scope="col" key={p.id}>{p.name}</th>)}</tr></thead>
      <tbody>{features.map(feature=><tr key={feature}><th scope="row">{feature}</th>{plans.map(p=><td key={p.id}>
        {(typeof p.features==='string'?p.features.split('\n').map(v=>v.trim()):[]).includes(feature)?(ar?'مدرج':'Listed'):(ar?'غير محدد':'Not specified')}
      </td>)}</tr>)}</tbody>
    </table>
    <div className="cyb-plan-mobile">
      <p className="cyb-plan-mobile-title">{ar?'مقارنة الخطط':'Compare plan features'}</p>
      {plans.map(p=><section key={p.id} className="cyb-plan-mobile-card">
        <h3>{p.name}</h3>
        <dl>{features.map(feature=><div key={feature}><dt>{feature}</dt>
          <dd>{(typeof p.features==='string'?p.features.split('\n').map(v=>v.trim()):[]).includes(feature)
            ?(ar?'مدرج':'Listed'):(ar?'غير محدد':'Not specified')}</dd>
        </div>)}</dl>
      </section>)}
    </div>
  </div>;
}
