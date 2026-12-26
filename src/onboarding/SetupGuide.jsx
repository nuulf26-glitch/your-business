import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { customBackendRequest, getActiveBusinessId } from '../services/customBackendSession';
import { SetupGuideContext, useSetupGuide } from './context';
import { checklist, getGuides } from './steps';
import { copy } from './copy';
import Spotlight from './Spotlight';
import './setup-guide.css';

const endpoint = '/businesses/mine/setup-guide';
const workspace = /^\/(dashboard|editor|create-website|business|products|orders|customers|crm|analytics|settings|shipping|store-setup|store-designer|cms|platform-payment|templates)(\/|$)/;

function GuideDialog({ children, lang, onClose }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={dialog} className="cyb-guide-dialog" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} aria-labelledby="cyb-guide-dialog-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    {children}
  </dialog>;
}

export function SetupGuideProvider({ children }) {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const [businessId, setBusinessId] = useState('');
  const [snapshot, setSnapshot] = useState(null);
  const [screen, setScreen] = useState('');
  const [active, setActive] = useState(null);
  const [error, setError] = useState(false);
  const [lang, setLang] = useState(() => {
    try {
      const stored = localStorage.getItem('cyb-guide-language');
      if (stored === 'ar' || stored === 'en') return stored;
    } catch { /* Browser storage may be unavailable. */ }
    return (document.documentElement.lang || navigator.language).startsWith('ar') ? 'ar' : 'en';
  });
  const requestVersion = useRef(0);
  const scopeId = useRef('');
  const previousPath = useRef(pathname);
  const deferredWelcome = useRef(new Set());
  const writes = useRef(Promise.resolve());
  const failedWrite = useRef(null);
  const latestProgress = useRef(new Map());
  const labels = copy[lang];
  const current = snapshot?.businessId === businessId ? snapshot : null;
  const [direct, setDirect] = useState(false);
  const guides = useMemo(() => getGuides(current?.category || 'general', direct), [current?.category, direct]);
  useEffect(() => {
    function handleMode(event) { setDirect(event.detail === 'direct'); }
    window.addEventListener('cyb-creation-mode', handleMode);
    return () => window.removeEventListener('cyb-creation-mode', handleMode);
  }, []);

  const refresh = useCallback(async id => {
    if (!id) return;
    const version = ++requestVersion.current;
    try {
      await writes.current;
      if (version !== requestVersion.current) return;
      const data = await customBackendRequest(endpoint, { headers: { 'x-cyb-business-id': id } });
      if (version !== requestVersion.current || getActiveBusinessId() !== id || data.businessId !== id) return;
      for (const [key, value] of latestProgress.current.get(id) || []) data.progress[key] = value;
      setSnapshot(data);
      setError(!!failedWrite.current);
    } catch {
      if (version === requestVersion.current) setError(true);
    }
  }, []);

  const scope = useCallback(id => {
    if (!id || id === scopeId.current) return;
    scopeId.current = id;
    setBusinessId(id);
    setDirect(false);
    setActive(null);
    setScreen('');
    setError(false);
    void refresh(id);
  }, [refresh]);

  useEffect(() => {
    if (pathname !== '/dashboard') return;
    const id = getActiveBusinessId();
    if (id && id === scopeId.current) void refresh(id);
  }, [pathname, refresh]);

  useEffect(() => {
    if (!['#payment-providers-title', '#commerce-settings-title'].includes(hash)) return;
    let timer;
    const observer = new MutationObserver(scroll);
    function scroll() {
      const target = document.getElementById(hash.slice(1));
      if (!target) return;
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      observer.disconnect();
      clearTimeout(timer);
    }
    observer.observe(document.body, { childList: true, subtree: true });
    timer = setTimeout(() => observer.disconnect(), 4000);
    scroll();
    return () => { observer.disconnect(); clearTimeout(timer); };
  }, [pathname, hash]);

  useEffect(() => {
    if (pathname !== '/dashboard' || screen || active || !current?.newCustomer || current.progress.welcome || deferredWelcome.current.has(businessId)) return;
    setScreen('welcome');
  }, [pathname, current, active, screen, businessId]);

  useEffect(() => {
    function clearScope() {
      requestVersion.current += 1;
      scopeId.current = '';
      latestProgress.current.clear();
      failedWrite.current = null;
      setBusinessId('');
      setSnapshot(null);
      setActive(null);
      setScreen('');
      setError(false);
    }
    function handleScopeChange(event) {
      if (!event.detail) clearScope();
      else scope(event.detail);
    }
    function onStorage(event) {
      if (event.key === 'getcyb_account_id') clearScope();
      if (event.key === 'cyb_active_business_id') handleScopeChange({ detail: event.newValue });
    }
    // Account changes are sent to both the current tab and other open tabs.
    window.addEventListener('getcyb-auth-changed', clearScope);
    window.addEventListener('cyb-business-scope', handleScopeChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('getcyb-auth-changed', clearScope);
      window.removeEventListener('cyb-business-scope', handleScopeChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [scope]);

  function persist(data) {
    const id = businessId;
    if (!id) return;
    const pending = { status: data.status, step: data.step };
    const byBusiness = latestProgress.current.get(id) || new Map();
    byBusiness.set(data.key, pending);
    latestProgress.current.set(id, byBusiness);
    setSnapshot(value => value?.businessId === id ? { ...value, progress: { ...value.progress, [data.key]: pending } } : value);
    writes.current = writes.current.catch(() => {}).then(async () => {
      if (getActiveBusinessId() !== id && !latestProgress.current.has(id)) return;
      try {
        await customBackendRequest(endpoint, { method: 'PUT', keepalive: true, headers: { 'x-cyb-business-id': id }, body: JSON.stringify({ data }) });
        if (byBusiness.get(data.key) === pending) byBusiness.delete(data.key);
        if (failedWrite.current?.id === id && failedWrite.current.data.key === data.key) {
          failedWrite.current = null;
          setError(false);
        }
      } catch {
        if (byBusiness.get(data.key) === pending && getActiveBusinessId() === id) {
          failedWrite.current = { id, data };
          setError(true);
        }
      }
    });
  }

  function retry() {
    if (failedWrite.current?.id === businessId) persist(failedWrite.current.data);
    void refresh(businessId);
  }

  function setLanguage(value) {
    setLang(value);
    try { localStorage.setItem('cyb-guide-language', value); } catch { /* Language remains selected for this visit. */ }
  }

  function closeDialog() {
    if (screen === 'welcome') deferredWelcome.current.add(businessId);
    setScreen('');
  }

  function goTo(guide, index) {
    const steps = guides[guide];
    const step = steps?.[index];
    if (!step) return;
    setScreen('');
    setActive({ guide, index, stepId: step.id });
    persist({ key: guide, status: 'paused', step: step.id });
    if (pathname !== step.path) navigate(step.path);
  }

  function launch(guide, restart = false) {
    if (!current) { openHelp(); return; }
    if (!guides[guide]) { setScreen('help'); return; }
    if (screen === 'welcome') persist({ key: 'welcome', status: 'dismissed' });
    const previous = current.progress[guide];
    const resume = !restart && previous?.status === 'paused';
    goTo(guide, resume ? Math.max(0, guides[guide].findIndex(step => step.id === previous.step)) : 0);
  }

  const steps = active && guides[active.guide];
  const index = steps ? Math.max(0, steps.findIndex(step => step.id === active.stepId)) : 0;
  const step = steps?.[index];

  useEffect(() => {
    const changed = previousPath.current !== pathname;
    previousPath.current = pathname;
    if (!changed || !step || step.path === pathname || !active) return;
    // Follow normal in-app navigation when a merchant uses a highlighted link or saves a form.
    const following = steps.findIndex((item, order) => order > index && item.path === pathname);
    if (following !== index + 1) return;
    const timer = setTimeout(() => goTo(active.guide, following), 0);
    return () => clearTimeout(timer);
  });

  function advance() {
    if (index + 1 < steps.length) goTo(active.guide, index + 1);
    else {
      persist({ key: active.guide, status: 'complete', step: step.id });
      setActive(null);
    }
  }

  function openHelp() {
    setActive(null);
    setScreen('help');
    const id = getActiveBusinessId();
    if (id && id !== businessId) {
      scopeId.current = id;
      setBusinessId(id);
    }
    if (id) void refresh(id);
    else setError(true);
  }
  const context = { scope, launch, labels, lang, current, error, retry, help: openHelp };
  return <SetupGuideContext.Provider value={context}>
    {children}
    {screen && workspace.test(pathname) && <GuideDialog key={screen} lang={lang} onClose={closeDialog}>
      <div className="cyb-guide-row">
        <label>{labels.language} <select value={lang} onChange={event => setLanguage(event.target.value)}><option value="en">English</option><option value="ar">العربية</option></select></label>
        <button aria-label={labels.close} onClick={closeDialog}>×</button>
      </div>
      {screen === 'welcome' ? <>
        <h2 id="cyb-guide-dialog-title">{labels.welcome}{current?.name ? <>, <bdi>{current.name}</bdi></> : ''}</h2>
        <p>{labels.welcomeBody}</p>
        <div className="cyb-guide-actions">
          <button className="cyb-guide-primary" onClick={() => launch('setup')}>{labels.start}</button>
          <button onClick={() => { persist({ key: 'welcome', status: 'dismissed' }); closeDialog(); }}>{labels.explore}</button>
          <button onClick={closeDialog}>{labels.later}</button>
        </div>
      </> : <>
        <h2 id="cyb-guide-dialog-title">{labels.help}</h2>
        {!current && !error && <p role="status">{labels.loading}</p>}
        {current && <ul className="cyb-guide-list">
          {Object.keys(guides).map(guide => <li key={guide}>
            <span>{labels.guideNames[guide]}{current.progress[guide]?.status === 'complete' && <small> · {labels.complete}</small>}</span>
            <div className="cyb-guide-actions">
              <button onClick={() => launch(guide)}>{current.progress[guide]?.status === 'paused' ? labels.resume : labels.open}</button>
              <button onClick={() => launch(guide, true)}>{labels.restart}</button>
            </div>
          </li>)}
        </ul>}
        {error && <p role="alert">{labels.error} <button onClick={retry}>{labels.retry}</button></p>}
      </>}
    </GuideDialog>}
    {step && !screen && workspace.test(pathname) && <Spotlight key={step.id} step={step} pathname={pathname} index={index} total={steps.length} labels={labels} lang={lang}
      error={error} onRetry={retry} onClose={() => { setActive(null); }} onBack={() => goTo(active.guide, index - 1)} onNext={advance} onNavigate={() => navigate(step.path)} />}
  </SetupGuideContext.Provider>;
}

export function SetupHelpButton({ guide, ...props }) {
  const context = useSetupGuide();
  if (!context) return null;
  return <button type="button" {...props} onClick={() => guide ? context.launch(guide) : context.help()}>
    {props.children || (guide ? context.labels.guideNames[guide] : context.labels.help)}
  </button>;
}

export function SetupChecklist() {
  const { current, labels, lang, error, retry, help } = useSetupGuide();
  if (!current && !error) return null;
  const tasks = current ? checklist(current.category) : [];
  const applicable = tasks.filter(task => task.path);
  const percent = applicable.length ? Math.round(applicable.filter(task => current.complete[task.id]).length * 100 / applicable.length) : 0;
  return <section className="cyb-setup-checklist" dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} aria-labelledby="cyb-checklist-title">
    <div className="cyb-guide-row">
      <h2 id="cyb-checklist-title">{labels.checklist}</h2>
      <button data-guide="help" onClick={help}>{labels.help}</button>
    </div>
    {error && <p role="alert">{labels.error} <button onClick={retry}>{labels.retry}</button></p>}
    {current && <><progress value={percent} max="100" aria-label={labels.progress(percent)} /><p>{labels.progress(percent)}</p>
      <ul className="cyb-guide-list">{tasks.map(task => <li key={task.id}>
        {task.path ? <Link to={task.path}>{task.title[lang]}</Link> : <span>{task.title[lang]}</span>}
        <small>{task.path ? `${current.complete[task.id] ? labels.complete : labels.pending} · ${task.required ? labels.required : labels.optional}` : labels.na}</small>
      </li>)}</ul>
    </>}
  </section>;
}
