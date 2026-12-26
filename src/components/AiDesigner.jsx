import { useEffect, useRef, useState } from "react";
import MerchantContentFields from "./MerchantContentFields";
import WebsiteGuidedCreation from "./WebsiteGuidedCreation";
import WebsiteRenderer from "../editor/WebsiteRenderer";
import { preserveProductReferences } from "../editor/aiPreviewModel.js";
import { customBackendRequest } from "../services/customBackendSession";
import { parseAiHelpText } from "../utils/aiHelpText.js";
import "../styles/aiDesigner.css";

const describeChange=value=>value==null?'Empty':Array.isArray(value)?value.map(item=>[item.name,item.price!=null?'Price '+item.price:'',item.stock!=null?'Stock '+item.stock:''].filter(Boolean).join(' · ')).join(' | '):String(value);
const jobKey='cyb-pending-website-job';
async function waitForWebsiteJob(id) {
  for(let i=0;i<120;i++){
    const job=await customBackendRequest('/websites/ai/jobs/'+encodeURIComponent(id));
    if(job.status==='completed')return job.result;
    if(job.status==='needs-review')throw Error('Generation needs support review. Keep this request ID: '+id);
    await new Promise(resolve=>setTimeout(resolve,2000));
  }
  throw Error('Generation is still running. Resume this request later.');
}

export default function AiDesigner({ model = {}, products = [], catalog, onApply, onProductsChanged, onRecordsChanged, onClose, onUndo, onRedo, canUndo = false, canRedo = false, initialTab = "design", publicMode = false }) {
  const [creationMode,setCreationMode]=useState("guided");
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('cyb-creation-mode', { detail: creationMode }));
  }, [creationMode]);
  const guidedRef=useRef(null);
  const [tab, setTab] = useState(initialTab === "help" || publicMode ? "help" : "design");
  const [prompt, setPrompt] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [review, setReview] = useState([]);
  const [quality, setQuality] = useState(null);
  const [editHistory, setEditHistory] = useState([]);
  const [previewSlug, setPreviewSlug] = useState("");
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pendingModel, setPendingModel] = useState(null);
  const [pendingProductChange,setPendingProductChange]=useState(null);
  const [pendingWebsiteChanged,setPendingWebsiteChanged]=useState(true);
  const [pendingSummary, setPendingSummary] = useState("");
  const [previewDevice, setPreviewDevice] = useState("laptop");
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [appliedNotice, setAppliedNotice] = useState("");
  const inFlight = useRef(false);
  const requestRef = useRef(null);
  const [savedJob,setSavedJob]=useState(()=>sessionStorage.getItem(jobKey));
  const [canStartFresh, setCanStartFresh] = useState(false);
  const [merchantContent,setMerchantContent] = useState({facts:"",assets:[]});
  const [uploadingContent,setUploadingContent] = useState(false);
  const [reuseImages, setReuseImages] = useState(true);
  const [retryAt, setRetryAt] = useState(0);
  const [imageAvailable, setImageAvailable] = useState(false);
  const [flexAvailable,setFlexAvailable]=useState(false);
  const [useFlexible,setUseFlexible]=useState(false);
  useEffect(() => {
    if (publicMode) return;
    let active = true;
    customBackendRequest("/websites/ai/status").then(status => {
      if (active) {setImageAvailable(status.imageAvailable === true);setFlexAvailable(status.flexibleBuilderAvailable === true);}
    }).catch(() => {});
    return () => { active = false; };
  }, [publicMode]);
  const [retryWaiting, setRetryWaiting] = useState(false);
  useEffect(() => {
    if (!retryAt || retryAt <= Date.now()) return;
    const timer = window.setTimeout(() => { setRetryWaiting(false); setRetryAt(0); }, retryAt - Date.now());
    return () => window.clearTimeout(timer);
  }, [retryAt]);
  const dialogRef = useRef(null);
  const returnFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const hasExistingWebsite = Boolean(model.pages?.some(page => page.sections?.length) || model.sections?.length);

  async function closeDialog(){
    try{await guidedRef.current?.flush();onClose();}
    catch(e){setError(e.message||"Save your creation draft before closing.");}
  }
  async function switchCreationMode(mode){
    try{await guidedRef.current?.flush();setError("");setCreationMode(mode);}
    catch(e){setError(e.message);}
  }
  async function switchTab(next){
    try{await guidedRef.current?.flush();setTab(next);setPendingModel(null);setConfirmOverwrite(false);setError("");}
    catch(e){setError(e.message);}
  }
  useEffect(() => { onCloseRef.current = closeDialog; });

  useEffect(() => {
    returnFocusRef.current = document.activeElement;
    dialogRef.current?.querySelector("button, textarea, input")?.focus();
    function onKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')].filter(element => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      returnFocusRef.current?.focus?.();
    };
  }, []);

  async function design(event, mode = "create", guided = null) {
    event?.preventDefault();
    const currentPrompt=guided?.prompt ?? prompt;
    const currentName=guided?.businessName ?? businessName;
    const currentContent=guided?.merchantContent ?? merchantContent;
    if (inFlight.current || uploadingContent || !currentPrompt.trim()) return;
    if (mode === "create" && (currentContent.assets.some(a=>!a.alt.trim()) || ["hero","logo"].some(role=>currentContent.assets.filter(a=>a.role===role).length>1))) { setError("Add descriptions and choose at most one logo and homepage image."); return; } inFlight.current = true; setBusy(true); setError(""); setAppliedNotice(""); setCanStartFresh(false);
    try {
      const payload = { prompt: currentPrompt.trim(), mode: mode === "create" ? "builder" : mode,
        ...(mode === "create" && flexAvailable && useFlexible ? {builderEngine:"flexible"} : {}),
        ...(mode === "create" ? {merchantContent:{facts:currentContent.facts,assets:currentContent.assets.map(({id,role,alt})=>({id,role,alt}))}} : {}),
        ...(mode === "create" && currentName.trim() ? { businessName: currentName.trim() } : {}),
        ...(mode === "create" && hasExistingWebsite ? { reuseImages } : {}),
        ...(guided?.designPreferences ? {designPreferences:guided.designPreferences,businessType:guided.businessType,websiteLanguage:guided.websiteLanguage} : {}),
        ...(mode === "modify" ? { model, context: editHistory.slice(-4).join("\n").slice(-1600) } : {}) };
      const signature = JSON.stringify(payload);
      if (!requestRef.current || requestRef.current.signature !== signature)
        requestRef.current = { signature, id: crypto.randomUUID() };
      let result;
      if(mode==='create'){
        const id=requestRef.current.id;
        sessionStorage.setItem(jobKey,id);
        setSavedJob(id);
        await customBackendRequest('/websites/ai/jobs',{method:'POST',
          body:JSON.stringify({...payload,requestId:id})});
        result=await waitForWebsiteJob(id);
        sessionStorage.removeItem(jobKey);
        setSavedJob(null);
      }else{
        result=await customBackendRequest("/websites/ai/design", { method: "POST",
          body: JSON.stringify({ ...payload, requestId: requestRef.current.id }) });
      }
      requestRef.current = null;
      setPendingModel(mode === "modify" ? preserveProductReferences(model, result.model) : result.model);
      setPendingProductChange(result.productChange||null);
      setPendingWebsiteChanged(result.websiteChanged!==false);
      setPendingSummary(result.changesSummary || "A complete editable first draft");
      setQuality(result.quality || null);
      setReview(Array.isArray(result.review) ? [...new Set(result.review.filter(item => typeof item === "string"))] : []);
      setPreviewSlug("");
      if (mode === "modify") setEditHistory(history => [...history, "User: " + prompt.trim(), "Proposed: " + (result.changesSummary || "Website updated")].slice(-8));
    } catch (e) {
      setCanStartFresh(Boolean(requestRef.current));
      const detail = String(e.message || "");
      if (e.status === 429) {
        setRetryWaiting(true);
        setRetryAt(Date.now() + Math.min(120, Math.max(5, Number(e.retryAfterSeconds) || 30)) * 1000);
      }
      setError(e.status === 429 || /too many|rate.?limit/i.test(detail)
        ? "CYB AI is busy right now. Your prompt is still here; wait a moment and try again."
        : /timeout|timed out|abort/i.test(detail)
          ? "This request took too long to finish. Your prompt is still here; try again, or use a shorter description."
          : /network|fetch failed|connection/i.test(detail)
            ? "We couldn’t reach CYB AI. Check your connection and try again; your prompt is still here."
            : detail || "We couldn’t create a design. Your prompt is still here; please try again.");
    } finally { inFlight.current = false; setBusy(false); }
  }

  async function resumeGeneration(){
    if(!savedJob||inFlight.current)return;
    inFlight.current=true;setBusy(true);setError("");
    try{
      const result=await waitForWebsiteJob(savedJob);
      setPendingModel(result.model);setQuality(result.quality||null);
      setReview(Array.isArray(result.review)?result.review:[]);
      setPendingSummary(result.changesSummary||"A complete editable first draft");
      setPendingWebsiteChanged(true);setPreviewSlug("");
      sessionStorage.removeItem(jobKey);setSavedJob(null);
    }catch(e){setError(e.message||"Unable to resume generation.");}
    finally{inFlight.current=false;setBusy(false);}
  }

  async function generateHeroImage() {
    if (inFlight.current || !pendingModel || !prompt.trim()) return;
    inFlight.current = true; setBusy(true); setError("");
    try {
      const result = await customBackendRequest("/websites/ai/image", {
        method: "POST", body: JSON.stringify({ prompt: prompt.trim() })
      });
      if (!/^\/api\/v1\/uploads\/media\/[a-f0-9-]{36}$/.test(result.url || "")) throw new Error("The image could not be saved.");
      setPendingModel(previous => {
        const pages = previous.pages.map((page, index) => index ? page : {
          ...page, sections: page.sections.map(section => section.type !== "hero" ? section : {
            ...section, media: undefined, images: undefined, imageUrl: undefined,
            image: result.url, alt: previous.language === "ar" ? "صورة توضيحية مولدة" : "AI-generated editorial illustration"
          })
        });
        return { ...previous, pages, sections: pages[0].sections };
      });
      setPreviewSlug("");
    } catch (error) {
      setError(error.message || "Image generation failed. Your current design is preserved.");
    } finally { inFlight.current = false; setBusy(false); }
  }

  async function ask(event) {
    event.preventDefault(); if (inFlight.current || !question.trim()) return; inFlight.current = true;
    const next = [...messages, { role: "user", text: question.trim() }]; setMessages(next); setBusy(true); setError("");
    try {
      const endpoint = publicMode ? "/websites/public/ai/help" : "/websites/ai/help";
      const result = await customBackendRequest(endpoint, { method: "POST", body: JSON.stringify({ message: next.at(-1).text, context: { brandName: model.brandName, pages: model.pages?.map(page => ({ title: page.title, sections: page.sections?.map(section => section.type) })) || model.sections?.map(section => section.type), history: next.slice(-8) } }) });
      if (!result.answer?.trim()) throw new Error("AI returned an empty reply. Please try again."); setMessages([...next, { role: "assistant", text: result.answer }]); setQuestion("");
    } catch (e) { setError(e.message); setQuestion(next.at(-1).text); }
    finally { inFlight.current = false; setBusy(false); }
  }

  async function applyPendingDesign() {
    if (!pendingModel || inFlight.current) return;
    if (tab === "design" && hasExistingWebsite && !confirmOverwrite) {
      setConfirmOverwrite(true);
      return;
    }
    if(pendingProductChange){
      inFlight.current=true;setBusy(true);setError('');
      try{
        await customBackendRequest('/products/ai-apply',{method:'POST',body:JSON.stringify({data:pendingProductChange})});
        onProductsChanged?.(pendingProductChange);
      }catch(error){setError(error.message||'Product update failed. Request a new preview.');return;}
      finally{inFlight.current=false;setBusy(false);}
    }
    if(pendingWebsiteChanged)onApply(pendingModel);
    setPendingProductChange(null);
    setPendingModel(null);
    setPendingSummary("");
    setReview([]);
    setQuality(null);
    setConfirmOverwrite(false);
    setPrompt("");
    setAppliedNotice(pendingProductChange?"Product inventory updated. You can edit it again in Products.":"Changes are in your editor as an editable draft. You can ask CYB AI for another change now.");
    if (tab === "design") setTab("edit");
  }

  function cancelPreview() {
    setPendingProductChange(null);
    setPendingModel(null);
    setConfirmOverwrite(false);
    void closeDialog();
  }

  return <div className="ai-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) void closeDialog(); }}>
    <section ref={dialogRef} className="ai-dialog" role="dialog" aria-modal="true" aria-busy={busy} aria-labelledby="ai-title" tabIndex={-1}>
      <header className="ai-header"><div><span className="ai-kicker">CYB AI</span><h2 id="ai-title">{publicMode ? "Get help with CYB" : "Create or edit your website with AI"}</h2></div><button type="button" aria-label="Close" onClick={()=>void closeDialog()}>×</button></header>
      <nav className="ai-tabs" aria-label="AI tools">{!publicMode && <><button type="button" className={tab === "design" ? "active" : ""} onClick={() => void switchTab("design")}>Create Website with AI</button><button type="button" data-guide="ai-edit" className={tab === "edit" ? "active" : ""} onClick={() => void switchTab("edit")}>Edit Website with AI</button></>}<button type="button" className={tab === "help" ? "active" : ""} onClick={() => void switchTab("help")}>Ask for help</button></nav>
      {!publicMode && savedJob && !pendingModel && <div className="ai-review" role="status">
        <p>{busy ? "Website generation is running. You can reconnect later." : "A website generation request is saved."}</p>
        <button type="button" className="ai-secondary" disabled={busy} onClick={()=>{setTab("design");void resumeGeneration();}}>Resume generation</button>
      </div>}
      {tab === "edit" && onUndo && <div className="ai-actions" role="group" aria-label="Website change history"><button type="button" className="ai-secondary" disabled={!canUndo || busy || !!pendingModel} onClick={() => { onUndo(); setAppliedNotice("Last editor change undone."); }}>Undo</button><button type="button" className="ai-secondary" disabled={!canRedo || busy || !!pendingModel} onClick={() => { onRedo(); setAppliedNotice("Editor change restored."); }}>Redo</button></div>}
      {(tab === "design" || tab === "edit") && <>{appliedNotice && <p className="ai-success" role="status">{appliedNotice}</p>}{pendingModel ? <div className="ai-result" data-guide="ai-result"><p>{tab === "edit" ? "Preview the proposed edits. Your current website stays unchanged until you apply them." : "Preview your editable first draft before applying it to the editor."}</p><div className="ai-result-preview"><strong>{pendingModel.brandName}</strong><span>{pendingSummary || pendingModel.pages?.[0]?.sections?.map(section => section.title).filter(Boolean).slice(0, 4).join(" · ")}</span></div>{pendingProductChange && <section className="ai-review"><h3>Product inventory change</h3><p>Applying this updates the actual merchant product.</p><dl>{Object.entries(pendingProductChange.fields).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{describeChange(pendingProductChange.before[key])} → {describeChange(value)}</dd></div>)}</dl></section>}
        {imageAvailable && tab === "design" && pendingModel.pages?.length > 0 && <button type="button" className="ai-secondary" disabled={busy || !prompt.trim()} onClick={generateHeroImage}>{busy ? "Generating image…" : "Generate a new hero image"}</button>}<div className="ai-preview-devices" role="group" aria-label="Preview size">{["laptop", "ipad", "phone"].map(device => <button type="button" key={device} className={previewDevice === device ? "active" : ""} onClick={() => setPreviewDevice(device)}>{device === "ipad" ? "Tablet" : device === "phone" ? "Mobile" : "Desktop"}</button>)}</div><div className={`ai-visual-preview ${previewDevice}`}><WebsiteRenderer allowSamples model={pendingModel} products={products} catalog={catalog} device={previewDevice} slug={previewSlug} onPageChange={page => setPreviewSlug(page.slug)} /></div>{confirmOverwrite && <p className="ai-confirm" role="alert">This will replace the current website draft in your editor. Confirm only if you want to replace it.</p>}{quality?.checks?.length > 0 && <details className="ai-review"><summary>Design review</summary><ul>{quality.checks.map(check => <li key={check.criterion}><strong>{check.criterion} — {check.status}</strong> {check.detail}</li>)}</ul><p>{quality.limitations}</p></details>}{review.length > 0 && <div className="ai-review"><strong>Before publishing</strong><ul>{review.map(item => <li key={item}>{item}</li>)}</ul></div>}<div className="ai-actions">{confirmOverwrite ? <><button type="button" className="ai-secondary" onClick={() => setConfirmOverwrite(false)}>Keep current website</button><button type="button" className="ai-primary" onClick={applyPendingDesign}>Confirm replacement</button></> : <><button type="button" className="ai-secondary" onClick={() => setPendingModel(null)}>Try another prompt</button><button type="button" className="ai-secondary" onClick={cancelPreview}>Cancel</button><button type="button" className="ai-primary" disabled={busy} onClick={applyPendingDesign}>{pendingProductChange ? "Apply product change" : tab === "edit" ? "Apply changes" : hasExistingWebsite ? "Replace website…" : "Apply design"}</button></>}</div></div> : tab==="design" && creationMode==="guided" ? <>
        <div className="guided-mode"><strong>Guided creation</strong><button type="button" className="ai-secondary" disabled={busy} onClick={()=>void switchCreationMode("direct")}>Use a complete prompt instead</button></div>
        <WebsiteGuidedCreation ref={guidedRef} busy={busy} onRecordsChanged={onRecordsChanged} onGenerate={async payload=>{
          setPrompt(payload.prompt);setBusinessName(payload.businessName);setMerchantContent(payload.merchantContent);
          await design(null,"create",payload);
        }}/>
      </> : <form className="ai-form" data-guide="direct-form" onSubmit={event => design(event, tab === "edit" ? "modify" : "create")}><p>{tab === "edit" ? "Describe a change in plain language. CYB AI will prepare an editable update and preserve the rest of your website." : "Describe your business, audience, offerings and goals. CYB AI will create connected, editable pages for you to review."}</p>{tab === "design" && <><button type="button" className="ai-secondary" onClick={()=>void switchCreationMode("guided")}>Use guided creation</button><label htmlFor="ai-business-name">Business name (optional)</label><input id="ai-business-name" maxLength={200} value={businessName} onChange={event => setBusinessName(event.target.value)} placeholder="Your business name" />{flexAvailable && <label className="ai-reuse"><input type="checkbox" checked={useFlexible} onChange={e=>setUseFlexible(e.target.checked)} /> Use flexible staging builder</label>}<MerchantContentFields value={merchantContent} onChange={setMerchantContent} onBusyChange={setUploadingContent}/>{hasExistingWebsite && <label className="ai-reuse"><input type="checkbox" checked={reuseImages} onChange={event => setReuseImages(event.target.checked)} /> Reuse the current website’s uploaded hero image when available</label>}</>}
        {tab === "edit" && editHistory.length > 0 && <div className="ai-edit-history" aria-label="Recent editing conversation">{editHistory.map((entry, index) => <p key={index}>{entry}</p>)}</div>}
        <label htmlFor="ai-prompt">{tab === "edit" ? "What should I change?" : "Describe your website"}</label><textarea id="ai-prompt" rows="5" maxLength={1200} required minLength={8} value={prompt} onChange={event => setPrompt(event.target.value)} placeholder={tab === "edit" ? "Example: Make the background black, make the main heading larger, and move the story section above the products." : "Example: A luxury skincare shop for sensitive skin. I want a product catalogue and a calm, premium design."}/><small>{tab === "edit" ? "You can ask for another change after this one." : "You can keep editing the result in the visual editor."}</small><button className="ai-primary" disabled={busy || uploadingContent || retryWaiting || prompt.trim().length < 8}>{busy ? <><span className="ai-spinner" aria-hidden="true" />{tab === "edit" ? "Preparing your changes…" : "Creating your draft…"}</> : (tab === "edit" ? "Preview changes" : "Create my website")}</button></form>}</>}
      {tab === "help" && <div className="ai-chat"><div className="ai-chat-log">{messages.length ? messages.map((message,index) => <p key={index} className={`ai-message ${message.role}`}>{message.role === "assistant" ? parseAiHelpText(message.text).map((part,partIndex) => part.bold ? <strong key={partIndex}>{part.text}</strong> : <span key={partIndex}>{part.text}</span>) : message.text}</p>) : <p className="ai-chat-intro">{publicMode ? "Ask us about CYB, building a website, or getting started. For help with your own account, sign in first." : "Ask how to change colours, add products, create a page, publish your site, or anything else in the editor."}</p>}</div><form onSubmit={ask}><input aria-label={publicMode ? "Ask a question about CYB" : "Ask CYB AI a question"} value={question} onChange={event => setQuestion(event.target.value)} placeholder={publicMode ? "Ask a question about CYB…" : "What do you need help with?"} maxLength={2000} disabled={busy}/><button className="ai-primary" disabled={busy || !question.trim()}>{busy ? <><span className="ai-spinner" aria-hidden="true"/>Sending…</> : "Send"}</button></form></div>}
      {error && <><p className="ai-error" role="alert">{error}</p>{canStartFresh && !retryWaiting && <button type="button" className="ai-secondary" onClick={() => {
        requestRef.current = null; sessionStorage.removeItem(jobKey); setSavedJob(null); setCanStartFresh(false); setError("The next submission starts a new AI request and may use additional credits.");
      }}>Start a fresh request</button>}</>}
      <footer className="ai-footer">{publicMode ? "CYB AI can guide you before you create an account." : "AI drafts are editable. Review the result before publishing."}</footer>
    </section>
  </div>;
}
