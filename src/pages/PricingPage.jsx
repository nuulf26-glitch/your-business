import { Link } from 'react-router-dom';
import Navbar from '../landing/Navbar';
import DefaultPricing from '../landing/Pricing';
import CommercialPricing from '../landing/CommercialPricing';
const Pricing = import.meta.env.VITE_CYB_COMMERCIAL_ENABLED === 'true' ? CommercialPricing : DefaultPricing;
import Footer from '../landing/Footer';
import '../landing/landing.css';

export default function PricingPage() {
  return <div className="landing-page"><Navbar /><main><Pricing /></main><Footer /><p className="pricing-back"><Link to="/">Back to CYB home</Link></p></div>;
}
