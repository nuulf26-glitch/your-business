import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export default function Spotlight({ step, pathname, index, total, lang, labels, error, onRetry, onBack, onNext, onClose, onNavigate }) {
  const panel = useRef(null);
  const restore = useRef(null);
  const target = useRef(null);
  const [position, setPosition] = useState(null);
  const [waiting, setWaiting] = useState(true);
  const [minimized, setMinimized] = useState(false);

  useLayoutEffect(() => {
    let frame;
    let previousTarget;
    let previousPosition = '';
    let previousModal;
    const timer = setTimeout(() => setWaiting(false), 950);
    function measure() {
      const modal = [...document.querySelectorAll('[aria-modal="true"], dialog[open]')].reverse()
        .find(node => !node.classList.contains('cyb-guide-dialog') && node.getClientRects().length);
      const candidates = pathname === step.path
        ? step.targets.flatMap(selector => [...(modal || document).querySelectorAll(selector)]) : [];
      const node = candidates.find(element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
      if (node && node !== previousTarget) {
        const box = node.getBoundingClientRect();
        if (box.bottom > innerHeight || box.top < 0 || box.left < 0 || box.right > innerWidth) {
          node.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        }
      }
      target.current = previousTarget = node;
      const box = node?.getBoundingClientRect();
      const x = Math.max(6, (box?.left || 0) - 4);
      const y = Math.max(6, (box?.top || 0) - 4);
      // Very tall forms are indicated by their top edge so the panel can sit beside them.
      const right = Math.min(innerWidth - 6, (box?.right || 0) + 4);
      const bottom = Math.min(innerHeight - 6, y + innerHeight * 0.45, (box?.bottom || 0) + 4);
      const rect = box && right > x && bottom > y ? { x, y, w: right - x, h: bottom - y } : null;
      const nextPosition = JSON.stringify(rect);
      if (nextPosition !== previousPosition || modal !== previousModal) {
        previousPosition = nextPosition;
        previousModal = modal;
        setPosition({ rect, modal });
      }
    }
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    const observer = new MutationObserver(records => {
      if (records.some(record => !record.target.closest?.('.cyb-guide-layer'))) schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'aria-modal'] });
    document.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    measure();
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
    };
  }, [pathname, step]);

  const rect = position?.rect;
  const modal = position?.modal;
  useLayoutEffect(() => {
    panel.current?.focus({ preventScroll: true });
  }, [step.id, pathname]);

  useLayoutEffect(() => {
    const node = panel.current;
    if (!node || !rect || minimized) return;
    function place() {
      const width = node.offsetWidth;
      const height = node.offsetHeight;
      const gap = 16;
      const centeredX = Math.min(innerWidth - width - 12, Math.max(12, rect.x + (rect.w - width) / 2));
      const centeredY = Math.min(innerHeight - height - 12, Math.max(12, rect.y + (rect.h - height) / 2));
      const choices = {
        below: [centeredX, rect.y + rect.h + gap],
        above: [centeredX, rect.y - height - gap],
        right: [rect.x + rect.w + gap, centeredY],
        left: [rect.x - width - gap, centeredY],
      };
      const side = Object.keys(choices).find(key => {
        const [x, y] = choices[key];
        return x >= 8 && y >= 8 && x + width <= innerWidth - 8 && y + height <= innerHeight - 8;
      });
      const [x, y] = side ? choices[side] : [centeredX, rect.y < innerHeight / 2 ? innerHeight - height - 12 : 12];
      node.style.left = `${x}px`;
      node.style.top = `${y}px`;
      node.dataset.side = side || '';
      node.style.setProperty('--arrow-x', `${Math.min(width - 20, Math.max(20, rect.x + rect.w / 2 - x))}px`);
      node.style.setProperty('--arrow-y', `${Math.min(height - 20, Math.max(20, rect.y + rect.h / 2 - y))}px`);
    }
    const observer = new ResizeObserver(place);
    observer.observe(node);
    place();
    return () => observer.disconnect();
  }, [rect, modal, lang, minimized]);

  function minimize() {
    setMinimized(true);
    requestAnimationFrame(() => restore.current?.focus());
  }

  function expand() {
    setMinimized(false);
    requestAnimationFrame(() => panel.current?.focus({ preventScroll: true }));
  }

  function focusTarget() {
    const node = target.current;
    const selector = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary';
    const control = node?.matches(selector) ? node : [...(node?.querySelectorAll(selector) || [])].find(element => element.getClientRects().length);
    if (control) { setMinimized(true); control.focus(); return; }
    if (!node) return;
    const hadTabIndex = node.hasAttribute('tabindex');
    if (!hadTabIndex) node.setAttribute('tabindex', '-1');
    node.focus();
    if (!hadTabIndex) node.addEventListener('blur', () => node.removeAttribute('tabindex'), { once: true });
  }

  return createPortal(
    <div className="cyb-guide-layer" dir={lang === 'ar' ? 'rtl' : 'ltr'} lang={lang} onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
    }}>
      {rect && !minimized && <div className="cyb-guide-spot" aria-hidden="true" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }} />}
      {minimized ? <button ref={restore} className="cyb-guide-restore" onClick={expand}>{labels.expand}</button> :
      <section ref={panel} tabIndex={-1} className={`cyb-guide-panel${rect ? ' anchored' : ''}`} aria-labelledby="cyb-guide-step" aria-describedby="cyb-guide-description">
        <div className="cyb-guide-row"><span role="status">{labels.step(index + 1, total)}</span><div className="cyb-guide-row"><button aria-label={labels.minimize} onClick={minimize}>−</button><button aria-label={labels.pause} onClick={onClose}>×</button></div></div>
        <h2 id="cyb-guide-step">{step.title[lang]}</h2>
        <p id="cyb-guide-description">{step.body[lang]}</p>
        {rect && <button className="cyb-guide-link" onClick={focusTarget}>{labels.jump}</button>}
        {!rect && pathname !== step.path && <button className="cyb-guide-link" onClick={onNavigate}>{labels.navigate}</button>}
        {!rect && pathname === step.path && !waiting && <p className="cyb-guide-muted" role="status">{labels.unavailable}</p>}
        {error && <p role="alert">{labels.error} <button onClick={onRetry}>{labels.retry}</button></p>}
        <div className="cyb-guide-actions">
          <button onClick={onBack} disabled={!index}>{labels.back}</button>
          <button onClick={onNext}>{labels.skip}</button>
          <button className="cyb-guide-primary" onClick={onNext}>{index === total - 1 ? labels.finish : labels.next}</button>
        </div>
      </section>}
    </div>,
    modal || document.body,
  );
}
