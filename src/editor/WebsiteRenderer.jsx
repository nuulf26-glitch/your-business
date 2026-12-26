import { websiteFontStack, WEBSITE_FONTS } from './typography';
import { formatProductPrice } from "../services/productPolicy";
import CatalogCollection from "./CatalogCollection";
import PlanComparison from './PlanComparison';
import { actionForeground, accessibleTextColor } from './contrast';
import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import { safeHref, websitePages, websiteNavigation } from './pages';
import './website.css';
import './editorial.css';
import './folio.css';
import WorkspacePreview from './WorkspacePreview';
import { collectionStoryProduct } from './collectionStory';
import MediaDisplay from '../media/MediaDisplay';
import { mediaItems, resolveMediaUrl } from '../media/media';
import { sectionStyle } from './sectionStyle';
import { layoutVariables, spanVariables } from './layoutSpec';
import { websitePagePurpose } from './pagePurpose';

function Image({ src, alt = '', className = '' }) {
  return src ? <img className={`cyb-image ${className}`} src={src} alt={alt} loading="lazy" /> : null;
}
const PageLinks = createContext(null);
const Language = createContext('en');
function languagePrice(value,language,currency) {
  if(value==null||value===''||!Number.isFinite(Number(value)))return '';
  return new Intl.NumberFormat(language==='ar'?'ar-AE':'en-US',{style:'currency',currency:/^[A-Z]{3}$/.test(currency||'')?currency:'USD'}).format(Number(value));
}
function BusinessHours({catalog,language}) {
  const days=language==='ar'?['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const hours=catalog?.hours;
  if(!hours)return <p className="cyb-note">{language==='ar'?'ساعات العمل غير متاحة حالياً.':'Opening hours are not available yet.'}</p>;
  return <dl className="cyb-business-hours">{days.map((day,index)=>{
    const row=hours[index];if(!row||(!row.closed&&(!row.open||!row.close)))return null;
    return <div key={day}><dt>{day}</dt><dd>{row.closed?(language==='ar'?'مغلق':'Closed'):`${row.open} – ${row.close}`}</dd></div>;
  })}</dl>;
}
const labels = {
  en: { skip: 'Skip to content', menu: 'Menu', toggle: 'Toggle navigation', pages: 'Website pages', cart: 'Cart', name: 'Your name', email: 'Email', message: 'Message', send: 'Send inquiry', sending: 'Sending…', success: 'Thank you. Your message has been received.', failure: 'Could not send your message. Please try again.', choose: 'Choose an option', story: 'Our story', offering: 'What we offer', menuTitle: 'The menu', appointment: 'By appointment', collection: 'The collection', add: 'Add to cart', options: 'Choose options', sold: 'Out of stock', contact: 'Contact us', explore: 'Explore', getInTouch: 'Get in touch', allergens: 'Allergens', noMenu: 'The current menu is unavailable online.', noServices: 'Service details are currently unavailable.', noBooking: 'Online booking is not available yet.', noProjects: 'No project samples are available online.', noProduct: 'Product unavailable.', noProducts: 'No products are currently listed.', emailUs: 'Email us', formPreview: 'Form preview. Submission is available on the published website when configured.', notFound: 'Page not found', home: 'Return home' },
  ar: { skip: 'تخطى إلى المحتوى', menu: 'القائمة', toggle: 'فتح قائمة التنقل', pages: 'صفحات الموقع', cart: 'السلة', name: 'اسمك', email: 'البريد الإلكتروني', message: 'الرسالة', send: 'إرسال الاستفسار', sending: 'جار الإرسال…', success: 'شكراً لك. تم استلام رسالتك.', failure: 'تعذر إرسال الرسالة. يرجى المحاولة مجدداً.', choose: 'اختر خياراً', story: 'قصتنا', offering: 'ما نقدمه', menuTitle: 'قائمة الطعام', appointment: 'بالموعد', collection: 'المجموعة', add: 'أضف إلى السلة', options: 'اختر الخيارات', sold: 'نفد المخزون', contact: 'اتصل بنا', explore: 'اكتشف', getInTouch: 'تواصل معنا', allergens: 'مسببات الحساسية', noMenu: 'القائمة الحالية غير متاحة عبر الإنترنت.', noServices: 'تفاصيل الخدمات غير متاحة حالياً.', noBooking: 'الحجز عبر الإنترنت غير متاح بعد.', noProjects: 'لا توجد نماذج أعمال متاحة عبر الإنترنت.', noProduct: 'المنتج غير متاح.', noProducts: 'لا توجد منتجات معروضة حالياً.', emailUs: 'راسلنا', formPreview: 'معاينة النموذج. يتاح الإرسال على الموقع المنشور بعد الإعداد.', notFound: 'الصفحة غير موجودة', home: 'العودة إلى الرئيسية' }
};
function Action({ section, children, className = '' }) {
  const links = useContext(PageLinks);
  const target = links?.pages.find(page => page.id === section.targetPageId);
  const href = target ? (links.baseUrl + (target.slug ? '/' + target.slug : '') || '#') : safeHref(section.href);
  if (!href) return null;
  const contextualLabel = target && typeof children === 'string' && /^(learn more|read more|اعرف المزيد)$/i.test(children.trim())
    ? `${children} — ${target.title}` : undefined;
  const label=children || target?.title || section.title;
  if(!label)return null;
  return <a className={`cyb-action ${className}`} href={href} aria-label={contextualLabel} onClick={target && links.onPageChange ? event => { event.preventDefault(); links.onPageChange(target); } : undefined}>{label}</a>;
}
function CatalogNote({ children }) {
  const t = labels[useContext(Language)];
  const links = useContext(PageLinks);
  const contact = links?.pages.find(page => page.sections?.some(section => section.type === 'contact') && page.slug);
  return <p className="cyb-note">{children}{contact && <> <Action section={{ targetPageId: contact.id }}>{contact.title || t.contact}</Action></>}</p>;
}
function SectionContent({ section, primaryHeading, model, products = [], addToCart, publicLinks, editText, booking, submitForm, catalog, pickup, selectedId, onSelectSection, onDragSection, onDropSection, dropTarget }) {
  const t = labels[useContext(Language)];
  const links=useContext(PageLinks);
  const s = section.dataSource === 'catalog' && catalog ? { ...section,
    ...(section.type === 'menu' ? { items: (catalog.menu || []).filter(item => item.active !== false&&(!section.menuCategory||item.category===section.menuCategory)).map(item => ({ ...item,
      price: item.price!==''&&item.price!=null&&Number.isFinite(Number(item.price)) ? new Intl.NumberFormat(model.language==='ar'?'ar-AE':'en-US',{style:'currency',currency:/^[A-Z]{3}$/.test(catalog.currency||'')?catalog.currency:'USD'}).format(Number(item.price)) : '' })) } : {}),
    ...(section.type === 'services' ? { items: ((section.dataSource==='useCases'?catalog.useCases:catalog.services) || []).filter(item => item.active !== false) } : {}),
    ...(section.type === 'gallery' ? { images: (catalog.projects || []).filter(item => item.active !== false).map(item => item.image).filter(Boolean) } : {})
  } : section.type==='services'&&section.dataSource==='useCases' ? {...section,items:(catalog?.useCases||[]).filter(item=>item.active!==false)} : section;
  const title = (tag = primaryHeading ? 'h1' : 'h2') => {
    if (!s.title && !editText) return null;
    const Tag = tag;
    return <Tag contentEditable={!!editText && !s.locked} suppressContentEditableWarning onBlur={event => editText?.(s.id, 'title', event.currentTarget.textContent)}>{s.title}</Tag>;
  };
  const body = <p className="cyb-body" contentEditable={!!editText && !s.locked} suppressContentEditableWarning onBlur={event => editText?.(s.id, 'body', event.currentTarget.textContent)}>{s.body}</p>;
  const storyMedia=mediaItems(s);
  const storyLayout=['plate','diptych','sequence','margin'].includes(s.storySpec?.layout)?s.storySpec.layout:undefined;
  if(storyLayout&&['about','text','gallery'].includes(s.type)&&section.dataSource!=='catalog'&&storyMedia.length){
    return <div className="cyb-story-composition" data-story-section={s.id} data-story-layout={storyLayout}
      data-story-mobile={['wide','stack'].includes(s.storySpec.mobile)?s.storySpec.mobile:'inset'} data-story-side={s.storySpec.side==='end'?'end':'start'}>
      <div className="cyb-story-intro">{s.eyebrow&&<p className="cyb-eyebrow">{s.eyebrow}</p>}
        {title()}{body}{s.targetPageId&&<Action section={s}>{s.buttonText}</Action>}</div>
      <div className="cyb-story-plates">{storyMedia.map((item,index)=>
        <div className="cyb-story-plate" key={item.id||index}>
          <MediaDisplay value={{media:[item]}} title={item.alt||s.title}/>
        </div>)}</div>
    </div>;
  }
  if (['group','container','columns'].includes(s.type)) return <div className={`cyb-group cyb-group-${s.type} ${s.layoutSpec ? "cyb-layout-grid" : ""}`} data-motion={s.layoutSpec?.motion === "fade" ? "fade" : undefined} style={s.layoutSpec ? layoutVariables(s.layoutSpec) : s.type==='columns'?{'--cyb-column-count':Math.max(1,Math.min(4,Number(s.columnCount)||2)), ...(s.layoutRatio==='lead' && Number(s.columnCount)===2 ? {'--cyb-column-template':'minmax(0,1.65fr) minmax(0,1fr)'} : {})}:undefined}>{(s.children || []).map(child => <div key={child.id} id={child.anchor || child.id} data-cyb-section-id={child.id} data-folio-layout={child.folioLayout} className={`cyb-section cyb-type-${child.type} ${s.layoutSpec ? "cyb-layout-item" : ""} ${onSelectSection ? `editor-section ${selectedId===child.id?'selected':''} ${dropTarget?.id===child.id?`drop-${dropTarget.position}`:''}`:''}`} style={{...sectionStyle(child,model.renderDevice || 'laptop',model.typographySystem === 'v1',model.language === 'ar'), ...(s.layoutSpec ? spanVariables(child.layoutSpan) : {})}} onClick={event=>{if(!onSelectSection)return;event.stopPropagation();onSelectSection(child.id);}} onDragOver={event=>{if(!onDropSection)return;event.preventDefault();event.stopPropagation();const rect=event.currentTarget.getBoundingClientRect();onDropSection('over',child.id,event.clientY>=rect.top+rect.height/2?'after':'before');}} onDragLeave={()=>onDropSection?.('leave',child.id)} onDrop={event=>{if(!onDropSection)return;event.preventDefault();event.stopPropagation();onDropSection('drop',child.id);}}>{onSelectSection && <div className="editor-section-label"><span>{child.layerName||child.label||child.type}</span><button type="button" draggable aria-label={`Move ${child.layerName||child.label||child.type}`} onClick={event=>event.stopPropagation()} onDragStart={event=>{event.stopPropagation();event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',child.id);onDragSection?.(child.id);}} onDragEnd={()=>onDragSection?.(null)}>⠿</button></div>}<WebsiteSection section={child} model={model} products={products} addToCart={addToCart} publicLinks={publicLinks} editText={editText} booking={booking} submitForm={submitForm} catalog={catalog} pickup={pickup} selectedId={selectedId} onSelectSection={onSelectSection} onDragSection={onDragSection} onDropSection={onDropSection} dropTarget={dropTarget}/></div>)}</div>;
  const editorial = model.designSystem === 'editorial-v1';
  const compositionVariants = { gallery: 'framed', catalogue: 'stacked', journal: 'editorial', feature: 'offset', product: 'split' };
  const composition = Object.hasOwn(compositionVariants, s.composition) &&
    (s.type !== 'hero' || compositionVariants[s.composition] === s.variant) ? s.composition : undefined;
  if (s.type === 'hero') return <div data-composition={composition} data-hero-layout={['split','masthead','image-first','overlay'].includes(s.heroLayout)?s.heroLayout:undefined} className={`cyb-hero cyb-variant-${s.variant || 'split'} ${mediaItems(s).length || (s.interfacePreview && catalog?.useCases?.length) ? 'with-image' : ''}`}><div className="cyb-hero-copy" data-interface-contrast={
    !s.style?.color || String(s.style.color).toLowerCase()===String(model.textColor || '').toLowerCase() ? 'auto' : undefined
  }><p className="cyb-eyebrow">{s.eyebrow || model.tagline || model.brandName}</p>{title('h1')}{body}<Action section={s}>{s.buttonText || t.explore} <svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 13 13 3M5 3h8v8"/></svg></Action></div>
    {s.interfacePreview && Array.isArray(catalog?.useCases) && catalog.useCases.some(item=>item.active!==false&&item.name&&item.description)
      ? <WorkspacePreview catalog={catalog} language={model.language} brand={model.brandName} focus={s.title}/>
      : editorial ? <div className="cyb-editorial-image"><MediaDisplay value={s} title={s.alt || s.title} priority/>{s.caption && <span>{s.caption}</span>}</div> : <MediaDisplay value={s} title={s.alt || s.title} priority/>}
    {!model.visualTheme && <span className="cyb-hero-index" aria-hidden="true">01 / {model.brandName}</span>}</div>;
  if (s.type === 'about' && s.eyebrow && !mediaItems(s).length) return <div className="cyb-chapter"><p className="cyb-eyebrow">{s.eyebrow}</p>{title()}{body}<Action section={s}>{s.buttonText}</Action></div>;
  if (s.type === 'about') return <div data-composition={composition} className="cyb-about"><MediaDisplay value={s} title={s.alt || s.title}/><div><p className="cyb-eyebrow">{s.eyebrow || t.story}</p>{title()}{body}<Action section={s}>{s.buttonText}</Action></div></div>;
  if (s.type === 'services') return <><p className="cyb-eyebrow">{s.eyebrow || t.offering}</p>{title()}{body}<div className="cyb-services">{(s.items || []).map((item, index) => <article key={item.id||index}>{!model.visualTheme && <small>{String(index+1).padStart(2,'0')}</small>}<h3>{typeof item === 'string' ? item : item.name}</h3>{item.description && <p>{item.description}</p>}{item.price!=null&&item.price!==''&&<p>{languagePrice(item.price,model.language,catalog?.currency)}</p>}{Number(item.duration)>0&&<small>{model.language==='ar'?`${item.duration} دقيقة`:`${item.duration} minutes`}</small>}</article>)}</div>{!(s.items || []).length && <CatalogNote>{t.noServices}</CatalogNote>}{s.targetPageId && <Action section={s}>{s.buttonText || t.explore}</Action>}</>;
  if (s.type === 'menu') {
    const items = Array.isArray(s.items) ? (s.preview && Number.isInteger(s.limit) ? s.items.slice(0, s.limit) : s.items) : [];
    const groups=Object.entries(items.reduce((result,item)=>{const key=String(item.category||'');(result[key]||=[]).push(item);return result;},Object.create(null)));
    const CategoryHeading = primaryHeading ? 'h2' : 'h3';
    return <><p className="cyb-eyebrow">{t.menuTitle}</p>{title()}{body}
      {!s.preview&&groups.length>2&&groups.every(([category])=>category)&&<nav className="cyb-menu-index" aria-label={model.language==='ar'?'فئات القائمة':'Menu categories'}>
        {groups.map(([category],index)=><a key={category} href={'#'+encodeURIComponent(s.id+'-category-'+index)}>{category}</a>)}
      </nav>}
      <div className="cyb-menu">{groups.map(([category,entries],groupIndex)=><div key={category} className="cyb-menu-category">{category&&<CategoryHeading className="cyb-menu-category-title" id={s.id+'-category-'+groupIndex} tabIndex={-1}>{category}</CategoryHeading>}{entries.map((item, index) => {
        const ItemHeading = category ? (primaryHeading ? 'h3' : 'h4') : (primaryHeading ? 'h2' : 'h3');
        return <article key={item.id || index}>
        <div><MediaDisplay value={item} title={item.name}/><ItemHeading className="cyb-menu-item-title">{item.name}</ItemHeading>
          {item.description && <p>{item.description}</p>}{item.dietary&&<small className="cyb-dietary">{item.dietary}</small>}{item.allergens && <small>{t.allergens}: {item.allergens}</small>}</div>
        <strong>{item.price}</strong></article>;})}</div>)}</div>
      {!items.length && !s.preview && <CatalogNote>{t.noMenu}</CatalogNote>}
      {s.preview ? <Action section={s}>{s.buttonText}</Action> : pickup}
    </>;
  }
  if (s.type === 'booking') return <div className="cyb-booking"><div><p className="cyb-eyebrow">{t.appointment}</p>{title()}{body}</div>{booking || <div className="cyb-note">{t.noBooking} <Action section={s}>{s.buttonText || t.contact}</Action></div>}</div>;
  if (s.type === 'hours') return <>{title()}{body}<BusinessHours catalog={catalog} language={model.language}/></>;
  if (s.type === 'plans' || s.type === 'integrations') {
    const items=(catalog?.[s.type]||[]).filter(item=>item.active!==false);
    const contact=links?.pages.find(page=>page.sections?.some(section=>section.type==='contact'));
    return <>{title()}{body}<div className="cyb-services">{items.map(item=>{
      const href=typeof item.url==='string'&&/^https?:\/\//i.test(item.url)?safeHref(item.url):'';
      return <article key={item.id}><h3>{item.name}</h3>{item.description&&<p>{item.description}</p>}
        {s.type==='plans'&&item.price!=null&&item.price!==''&&<p>{languagePrice(item.price,model.language,catalog?.currency)}{item.period&&` / ${item.period}`}</p>}
        {s.type==='plans'&&typeof item.features==='string'&&item.features.trim()&&<ul>{item.features.split('\n').filter(Boolean).map((feature,index)=><li key={index}>{feature}</li>)}</ul>}
        {href&&<a href={href} rel="noopener noreferrer">{model.language==='ar'?'المزيد من المعلومات':'Learn more'}</a>}
        {s.type==='plans'&&contact&&<Action section={{targetPageId:contact.id}}>{t.contact}</Action>}</article>;
    })}</div>{s.type==='plans'&&<PlanComparison plans={items} language={model.language}/>}{!items.length&&<CatalogNote>{model.language==='ar'?'لم تتم إضافة التفاصيل بعد.':'Details have not been added yet.'}</CatalogNote>}</>;
  }
  if (s.type === 'cta') return <div className="cyb-cta">{title()}{body}<Action section={s}>{s.buttonText || t.getInTouch}</Action></div>;
  if (s.type === 'gallery' && section.dataSource==='catalog') {
    const projects=(catalog?.projects||[]).filter(item=>item.active!==false);
    return <>{title()}{body}<div className="cyb-project-grid">{projects.map(item=><article key={item.id}>
      {item.image&&<MediaDisplay value={item} title={item.name}/>} {primaryHeading ? <h2>{item.name}</h2> : <h3>{item.name}</h3>}{item.description&&<p>{item.description}</p>}
    </article>)}</div>{!projects.length&&<CatalogNote>{t.noProjects}</CatalogNote>}</>;
  }
  if (s.type === 'gallery') return <>{title()}{body}<MediaDisplay value={s} title={s.title}/>{!mediaItems(s).length && !s.imagePlaceholderCount && <CatalogNote>{t.noProjects}</CatalogNote>}</>;
  if (s.type === 'faq') return <>{title()}{body}<div className="cyb-faq">{(s.items || []).map((item, index) => <details key={index}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</div></>;
  if (s.type === 'reviews') return <>{title()}{body}<div className="cyb-reviews">{(s.items || []).map((item, index) => <blockquote key={index}><p>“{item.quote}”</p><cite>{item.name}</cite></blockquote>)}</div></>;
  if (s.type === 'product') {
    const named = s.productName ? products.filter(item => item.name === s.productName) : [];
    const product = s.productId ? products.find(item => item.id === s.productId || item.legacyId === s.productId) : named.length === 1 ? named[0] : undefined;
    return <div className="cyb-product"><MediaDisplay value={product || s} title={product?.name || s.alt || s.title}/><div><p className="cyb-eyebrow">{t.collection}</p>{title()}{body}{product && <><strong>{formatProductPrice(product)}</strong>{publicLinks && product.id ? <a className="cyb-action" href={'/product/'+encodeURIComponent(product.id)}>{t.options}</a> : <button className="cyb-action" disabled={!addToCart || (Array.isArray(product.variants) && product.variants.length ? product.variants.every(variant => variant.stock !== undefined && Number(variant.stock) <= 0) : product.stock !== undefined && Number(product.stock) <= 0)} onClick={() => addToCart(product)}>{Array.isArray(product.variants) && product.variants.length ? t.options : product.stock !== undefined && Number(product.stock) <= 0 ? t.sold : t.add}</button>}</>}{!product && <p className="cyb-note">{t.noProduct}</p>}</div></div>;
  }
  if (s.type === 'collection') return <>{title()}{body}
    <CatalogCollection sectionLabel={s.title || s.id} products={products} addToCart={addToCart} publicLinks={publicLinks} language={model.language}
      limit={s.limit} browse={!s.preview && s.browse !== false} view={s.catalogView} categoryFilter={s.categoryFilter} collectionFilter={s.collectionFilter}
      presentation={s.preview ? 'edit' : s.categoryFilter || s.collectionFilter ? 'index' : 'catalog'}
      folioLayout={s.folioLayout} sampleIndustry={model.showSampleCatalog&&model.catalogSetupRequired ? model.sampleIndustry||'retail' : undefined}/>
    {!products.length && !s.preview && <CatalogNote>{t.noProducts}</CatalogNote>}
    {s.preview && <Action section={s}>{s.buttonText}</Action>}
  </>;
  if (s.type === 'heading') return title();
  if (s.type === 'text') {
    const story = model.layoutSystem === 'flex-grid-v1' && collectionStoryProduct(s.title, products);
    const manual = model.layoutSystem === 'flex-grid-v1' && mediaItems(s).find(item=>item.type==='image');
    if (manual || (story && s.showCollectionImage!==false)) return <div className="cyb-collection-story">
      <figure><MediaDisplay value={{media:[manual||story.image]}} title={manual?s.title:story.product.name}/>
        {!manual&&<figcaption>{story.product.name}</figcaption>}</figure>
      <div>{title()}{body}{!manual&&publicLinks&&<a className="cyb-story-link" href={'/product/'+encodeURIComponent(story.product.id)}>
        {model.language==='ar'?'عرض المنتج':'View product'} · {story.product.name}</a>}</div>
    </div>;
    if (s.folioLayout==='text-chapter'&&s.title) return <div className="cyb-folio-chapter">
      {title()}{body}
    </div>;
    return <>{model.layoutSystem === 'flex-grid-v1' && s.title && title()}{body}</>;
  }
  if (s.type === 'button') return <Action section={s}>{s.buttonText || s.title}</Action>;
  if (s.type === 'video') return <MediaDisplay value={s} title={s.alt || s.title}/>;
  if (s.type === 'photo') return <MediaDisplay value={s} title={s.alt || s.title}/>;
  if (s.type === 'chat') return <><h3>{s.title}</h3>{body}{s.email && <a className="cyb-action" href={`mailto:${s.email}`}>{t.emailUs} ↗</a>}</>;
  if (s.type === 'contact') return <>{title()}{body}<WebsiteForm section={s} submitForm={submitForm} /></>;
  if (s.type === 'divider') return <hr />;
  if (s.type === 'spacer') return <div style={{ minHeight: s.style?.height || 64 }} />;
  if (s.type === 'footer') return <div className="cyb-footer"><div>{title()}{body}</div><small>© {new Date().getFullYear()} {model.brandName}</small></div>;
  return null;
}
export function WebsiteSection(props) {
  const hasOwnMedia=['hero','about','photo','product','gallery','video'].includes(props.section.type) ||
    (props.section.type==='text' && props.section.storySpec && mediaItems(props.section).length>0);
  return <><SectionContent {...props}/>{!hasOwnMedia&&<MediaDisplay value={props.section} title={props.section.title}/>}</>;
}
function WebsiteForm({ section, submitForm }) {
  const t = labels[useContext(Language)];
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState({});
  const fields = Array.isArray(section.formFields) ? section.formFields.slice(0, 12) : [];
  const visibleFields = fields.filter(field => !field.showWhen || String(answers[field.showWhen.fieldId] ?? '') === String(field.showWhen.value));
  const setAnswer = (fieldId, value) => setAnswers(current => {
    const next = { ...current, [fieldId]: value };
    for (const field of fields) if (field.showWhen && String(next[field.showWhen.fieldId] ?? '') !== String(field.showWhen.value)) delete next[field.id];
    return next;
  });
  return <form className="cyb-form" onSubmit={async event => {
    event.preventDefault(); if (!submitForm) return;
    const form = event.currentTarget;
    const data = Object.fromEntries([...new FormData(form)].filter(([key]) => !key.startsWith('custom_')));
    const customAnswers = Object.fromEntries(visibleFields.flatMap(field => {
      const input = form.elements.namedItem(`custom_${field.id}`);
      if (!input) return [];
      if (field.type === 'checkbox') return input.checked ? [[field.id, 'true']] : [];
      return [[field.id, String(input.value || '')]];
    }));
    setBusy(true); setStatus('');
    try { await submitForm({ ...data, formId: section.id, ...(fields.length ? { answers: customAnswers } : {}) }); setStatus(t.success); form.reset(); setAnswers({}); }
    catch { setStatus(t.failure); } finally { setBusy(false); }
  }}><label>{t.name}<input name="name" required maxLength={120} autoComplete="name" /></label><label>{t.email}<input name="email" type="email" required autoComplete="email" /></label><label>{t.message}<textarea name="message" required maxLength={4000} rows={4} /></label>{visibleFields.map(field => <label key={field.id}>{field.label}{field.type === 'textarea' ? <textarea name={`custom_${field.id}`} required={!!field.required} maxLength={2000} rows={3} value={answers[field.id] || ''} onChange={event => setAnswer(field.id, event.target.value)} /> : field.type === 'select' ? <select name={`custom_${field.id}`} required={!!field.required} value={answers[field.id] || ''} onChange={event => setAnswer(field.id, event.target.value)}><option value="">{t.choose}</option>{(field.options || []).map(option => <option key={option} value={option}>{option}</option>)}</select> : field.type === 'checkbox' ? <input name={`custom_${field.id}`} type="checkbox" value="true" required={!!field.required} checked={answers[field.id] === 'true'} onChange={event => setAnswer(field.id, event.target.checked ? 'true' : '')} /> : <input name={`custom_${field.id}`} type="text" required={!!field.required} maxLength={2000} value={answers[field.id] || ''} onChange={event => setAnswer(field.id, event.target.value)} />}</label>)}<button className="cyb-action" disabled={!submitForm || busy}>{busy ? t.sending : t.send}</button>{!submitForm && <p className="cyb-note">{t.formPreview}</p>}<p role="status">{status}</p></form>;
}
export default function WebsiteRenderer({ model, products = [], addToCart, baseUrl = '', slug = '', onPageChange, booking, submitForm, catalog, pickup, allowSamples = false, device = 'auto', className = '', style, renderSection, editText, selectedId, onSelectSection, onDragSection, onDropSection, dropTarget }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [observedDevice, setObservedDevice] = useState('laptop');
  const rootRef = useRef(null);
  const mainRef = useRef(null);
  const menuRef = useRef(null);
  const navigationId = useId();
  const mainId = useId();
  const lastSlug = useRef(slug);
  useEffect(() => { if (lastSlug.current !== slug) { mainRef.current?.focus(); lastSlug.current = slug; } }, [slug]);
  const actualDevice = device === 'auto' ? observedDevice : device;
  useEffect(() => {
    if (device !== 'auto' || !rootRef.current) return;
    const observer = new ResizeObserver(entries => { const width = entries[0].contentRect.width; setObservedDevice(width <= 600 ? 'phone' : width <= 900 ? 'ipad' : 'laptop'); });
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  },[device]);
  const language = model.language === 'ar' ? 'ar' : 'en';
  const t = labels[language];
  const pages = websitePages(model);
  const hasCommerceSection = sections => (sections || []).some(section =>
    ['product', 'collection'].includes(section.type) || hasCommerceSection(section.children));
  const showCart = !!addToCart && pages.some(page => hasCommerceSection(page.sections));
  const navigation = websiteNavigation(model);
  const navLink=item=>{
    const target=item.type==='page'?pages.find(candidate=>candidate.id===item.pageId):null;
    if(item.type==='page'&&!target)return null;
    const href=target?`${baseUrl}${target.slug?`/${target.slug}`:''}`||'#':safeHref(item.href);
    return <a key={item.id||`${item.type}:${item.pageId||item.href}`} href={href||'#'}
      target={item.type==='external'?'_blank':undefined} rel={item.type==='external'?'noopener noreferrer':undefined}
      aria-current={target&&page?.id===target.id?'page':undefined}
      onClick={target&&onPageChange?event=>{event.preventDefault();onPageChange(target);setMenuOpen(false);}:undefined}>
      {item.label||target?.title}</a>;
  };
  const page = pages.find(item => item.slug === slug);
  return <Language.Provider value={language}><PageLinks.Provider value={{ pages, baseUrl, onPageChange }}><div ref={rootRef} lang={language} dir={language === 'ar' ? 'rtl' : (model.language === 'en' ? 'ltr' : 'auto')} data-typography-system={model.typographySystem === 'v1' ? 'v1' : undefined} data-page-purpose={model.folioSystem === 'folio-v1' ? websitePagePurpose(page, pages) : (['home','about','offering','journey','contact','booking'].includes(page?.id) ? page.id : undefined)} data-design-profile={['objects','process','scene','interface','editorial'].includes(model.designProfile) ? model.designProfile : undefined} data-folio-system={model.folioSystem === 'folio-v1' ? 'folio-v1' : undefined} data-layout-system={model.layoutSystem === 'flex-grid-v1' ? 'flex-grid-v1' : undefined} data-design-system={model.designSystem === 'editorial-v1' ? 'editorial-v1' : undefined} data-visual-theme={["beauty","restaurant","fashion","jewelry","home","fitness","education","technology","realestate","wellness","travel","creative","retail","professional","other"].includes(model.visualTheme) ? model.visualTheme : undefined} className={`cyb-site cyb-device-${actualDevice} ${className}`.trim()} style={{ '--cyb-heading-font': model.typographySystem === 'v1' ? websiteFontStack(model.headingFont, language === 'ar') : (WEBSITE_FONTS.includes(model.headingFont) ? model.headingFont : 'Georgia'), background: model.backgroundColor || '#f5f2ea', color: accessibleTextColor(model.textColor || '#25231f', model.backgroundColor || '#f5f2ea'), '--cyb-body-font': model.typographySystem === 'v1' ? websiteFontStack(model.bodyFont, language === 'ar') : model.bodyFont || 'Arial, sans-serif', '--cyb-surface': model.backgroundColor || '#f5f2ea', '--cyb-site-ink': accessibleTextColor(model.textColor || '#25231f', model.backgroundColor || '#f5f2ea'), '--cyb-primary': model.primaryColor || '#18243a', '--cyb-on-primary': actionForeground(model.primaryColor || '#18243a'), '--cyb-button-radius': model.buttonRadius || '0', fontFamily: model.typographySystem === 'v1' ? websiteFontStack(model.bodyFont, language === 'ar') : model.bodyFont || 'Arial, sans-serif', ...style }}>
    {!renderSection && <a href={`#${mainId}`} className="cyb-skip-link" onClick={event => { event.preventDefault(); mainRef.current?.focus(); }}>{t.skip}</a>}
    <header className="cyb-nav"><a href={baseUrl || '#'} className="cyb-logo" onClick={onPageChange ? event => { event.preventDefault(); onPageChange(pages[0]); } : undefined}>{model.logo ? <Image src={resolveMediaUrl(model.logo)} alt={model.brandName} /> : model.brandName}</a><button ref={menuRef} type="button" className="cyb-menu-toggle" aria-controls={navigationId} aria-label={t.menu + " " + t.toggle} aria-expanded={menuOpen} onKeyDown={event => { if (event.key === 'Escape') setMenuOpen(false); }} onClick={() => setMenuOpen(!menuOpen)}>{t.menu} {menuOpen ? '−' : '+'}</button><nav id={navigationId} className={menuOpen?'open':''} onKeyDown={event=>{
      if(event.key==='Escape'){
        const open=event.currentTarget.querySelector('details[open]');
        if(open){open.removeAttribute('open');open.querySelector('summary')?.focus();}
        else if(menuOpen){setMenuOpen(false);menuRef.current?.focus();}
      }
    }} aria-label={t.pages}>
      {navigation.slice(0,5).map(navLink)}
      {navigation.length>5&&<details className="cyb-nav-more"><summary>{language==='ar'?'المزيد':'More'}</summary>
        <div>{navigation.slice(5).map(navLink)}</div></details>}
    </nav>{showCart && <a href="/cart" className="cyb-cart">{t.cart}</a>}</header>
    <main key={page?.id || slug} id={mainId} ref={mainRef} tabIndex={-1} aria-label={page?.title || t.notFound}>{page ? page.sections.map(section => {
      const content = <WebsiteSection section={section} primaryHeading={page.sections[0]?.id === section.id && section.type !== "hero" && (page.slug !== "" || !!model.visualTheme)} model={{...model,renderDevice:actualDevice,showSampleCatalog:allowSamples}} products={products} addToCart={addToCart} publicLinks={!!baseUrl} editText={editText} booking={booking} submitForm={submitForm} catalog={catalog} pickup={pickup} selectedId={selectedId} onSelectSection={onSelectSection} onDragSection={onDragSection} onDropSection={onDropSection} dropTarget={dropTarget} />;
      const props = { section, content, device: actualDevice, style: sectionStyle(section, actualDevice,model.typographySystem === 'v1',language === 'ar') };
      return renderSection ? renderSection(props) : <section key={section.id} id={section.anchor || section.id} data-cyb-section-id={section.id} data-folio-layout={section.folioLayout} className={`cyb-section cyb-type-${section.type} ${['centered','offset','columns'].includes(section.variant) ? 'cyb-layout-' + section.variant : ''}`} style={props.style}>{content}</section>;
    }) : <section className="cyb-section"><h1>{t.notFound}</h1><a href={baseUrl}>{t.home}</a></section>}</main>
  </div></PageLinks.Provider></Language.Provider>;
}
