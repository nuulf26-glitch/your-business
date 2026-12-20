import { useNavigate } from "react-router-dom";
import "./landing.css";

const steps = [
  ["01", "Describe the site", "Tell CYB what you sell, who you serve, and the style you want."],
  ["02", "Review the draft", "Check the layout on desktop, tablet and mobile."],
  ["03", "Edit the preview", "Adjust colors, text, typography and section order."],
  ["04", "Keep control", "Create an account to keep your design as a private draft."],
];

export default function AiDesignFeature() {
  const navigate = useNavigate();
  return <section id="ai-design" style={{ background: "#f9f8f6", color: "#171513", padding: "100px 5%", borderBottom: "1px solid #e5e5e0" }}>
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 24, fontSize: ".75rem", letterSpacing: "1.5px", textTransform: "uppercase", color: "#666", marginBottom: 38 }}><span>PRIVATE PREVIEW</span><span>EDITABLE BY YOU</span></div>
      <div className="ai-design-layout" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.1fr) minmax(280px,.9fr)", gap: "8%", alignItems: "start" }}>
        <div><h2 style={{ fontSize: "clamp(2.2rem,4.5vw,3.5rem)", fontWeight: 400, lineHeight: 1.1, letterSpacing: "-.03em", margin: "0 0 22px", textTransform: "lowercase" }}>Start with a prompt.<br/><span style={{ color: "#666" }}>Make it your own.</span></h2><p style={{ color: "#555", lineHeight: 1.7, maxWidth: 640 }}>Start with a free website preview. Customize your design by hand and save a private draft. Paid AI editing is unavailable.</p><div style={{ background: "#fff", border: "1px solid #e5e5e0", padding: "22px 24px", marginTop: 28 }}><small style={{ display: "block", color: "#777", letterSpacing: ".12em", textTransform: "uppercase", marginBottom: 10 }}>Example request</small><p style={{ margin: 0, fontFamily: "Georgia,serif", fontSize: "1.15rem", lineHeight: 1.55 }}>“Create a beige skincare website with a product gallery, a clear contact section, and a large editorial headline.”</p></div><button type="button" onClick={() => navigate("/try")} style={{ background: "#171513", color: "white", border: 0, padding: "15px 22px", marginTop: 28, cursor: "pointer" }}>Try a free preview</button></div>
        <div style={{ display: "grid", gap: 20 }}>{steps.map(([number, title, copy]) => <article key={number} style={{ borderTop: "1px solid #d9d6cf", paddingTop: 18, display: "grid", gridTemplateColumns: "38px 1fr", gap: 14 }}><span style={{ color: "#777", fontSize: ".8rem" }}>{number}</span><div><h3 style={{ margin: "0 0 8px", fontSize: "1.05rem", fontWeight: 500 }}>{title}</h3><p style={{ margin: 0, color: "#666", lineHeight: 1.6, fontSize: ".92rem" }}>{copy}</p></div></article>)}</div>
      </div>
    </div>
  </section>;
}
