import Navbar from "./Navbar";
import HeroDefault from "./Hero";
import HeroCommercial from "./CommercialHero";
const Hero = import.meta.env.VITE_CYB_COMMERCIAL_ENABLED === "true" ? HeroCommercial : HeroDefault;
import HowItWorksDefault from "./HowItWorks";
import HowItWorksCommercial from "./CommercialHowItWorks";
const HowItWorks = import.meta.env.VITE_CYB_COMMERCIAL_ENABLED === "true" ? HowItWorksCommercial : HowItWorksDefault;
import WebsiteBuilder from "./WebsiteBuilder";
import Analytics from "./Analytics";
import AiDesignFeature from "./AiDesignFeature";
import PricingDefault from "./Pricing";
import PricingCommercial from "./CommercialPricing";
const Pricing = import.meta.env.VITE_CYB_COMMERCIAL_ENABLED === "true" ? PricingCommercial : PricingDefault;
import FAQDefault from "./FAQ";
import FAQCommercial from "./CommercialFAQ";
const FAQ = import.meta.env.VITE_CYB_COMMERCIAL_ENABLED === "true" ? FAQCommercial : FAQDefault;
import Footer from "./Footer";
import AiHelpWidget from "../components/AiHelpWidget";
import DesignSamples from "./DesignSamples";
import "./landing.css";

function LandingPage() {
  return (
    <div className="landing-page">
      <Navbar />

      <main>
        <Hero />
        <HowItWorks />
        <DesignSamples />
        <WebsiteBuilder />
        <Analytics />
        <AiDesignFeature />
        <Pricing />
        <FAQ />
      </main>

      <Footer />
      <AiHelpWidget publicMode />
    </div>
  );
}

export default LandingPage;
