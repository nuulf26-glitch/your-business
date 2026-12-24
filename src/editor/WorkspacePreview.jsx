import { useState } from 'react';
import { workspacePreviewIndex } from './selectWorkspacePreview.js';

// A clearly labeled, interactive illustration of merchant-supplied use cases.
// It never represents an actual product screenshot or invents metrics.
export default function WorkspacePreview({ catalog, language, brand, focus }) {
  const cases = (Array.isArray(catalog?.useCases) ? catalog.useCases : [])
    .filter(item => item.active !== false && item.name && item.description).slice(0, 6);
  const [selected, setSelected] = useState(() => workspacePreviewIndex(cases, focus));
  const integrations = (Array.isArray(catalog?.integrations) ? catalog.integrations : [])
    .filter(item => item.active !== false && item.name).slice(0, 4);
  if (!cases.length) return null;
  const index = Math.min(selected, cases.length - 1);
  const ar = language === 'ar';
  return <div className="cyb-workspace-preview" dir={ar ? 'rtl' : 'ltr'}>
    <div className="cyb-workspace-chrome">
      <span aria-hidden="true" className="cyb-workspace-dots"><i/><i/><i/></span>
      <span>{ar ? 'تصور توضيحي لمسارات العمل' : 'Illustrative workflow preview'}</span>
    </div>
    <div className="cyb-workspace-content">
      <div className="cyb-workspace-nav">
        <strong>{brand}</strong>
        <span>{ar ? 'حالات الاستخدام' : 'Use cases'}</span>
        <div role="group" aria-label={ar ? 'حالات الاستخدام' : 'Use cases'}>
          {cases.map((item, i) => <button key={item.id || i} type="button"
            aria-pressed={index === i} onClick={() => setSelected(i)}>{item.name}</button>)}
        </div>
      </div>
      <div className="cyb-workspace-detail" aria-live="polite">
        <span>{ar ? 'حالة الاستخدام' : 'Use case'} · {String(index + 1).padStart(2, '0')}</span>
        <h3>{cases[index].name}</h3>
        <p>{cases[index].description}</p>
        {!!integrations.length &&
          <div className="cyb-workspace-integrations">
            <strong>{ar ? 'التكاملات' : 'Integrations'}</strong>
            <ul>{integrations.map((item, i) => <li key={item.id || i}>{item.name}</li>)}</ul>
          </div>}
      </div>
    </div>
  </div>;
}
