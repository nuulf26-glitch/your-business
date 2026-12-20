import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/checkout.css";
import { COUNTRY_OPTIONS, localizedCountryName } from "../utils/countryOptions.js";
import { customBackendRequest } from "../services/customBackendSession";
import { translateStore, storeLanguage, storeDirection, storeError } from "../services/storefrontLocale";
import { trackWebsiteEvent } from "../services/websiteAnalytics";

const initialForm = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  countryCode: "AE",
  deliveryMethod: "delivery",
  discountCode: "",
  notes: "",
};
const checkoutAttemptKey = "cyb_storefront_checkout_attempt";

async function checkoutScope(cart, form) {
  const payload = {
    storeUrl: String(cart[0]?.storeUrl || ""),
    customerName: form.fullName.trim().slice(0, 160),
    email: form.email.trim().toLowerCase().slice(0, 254),
    phone: form.phone.trim().slice(0, 40),
    address: form.address.trim().slice(0, 300),
    city: form.city.trim().slice(0, 120),
    countryCode: form.countryCode.trim().toUpperCase().slice(0, 3),
    deliveryMethod: form.deliveryMethod.trim().toLowerCase().slice(0, 30),
    discountCode: form.discountCode.trim().toUpperCase().slice(0, 80),
    notes: form.notes.trim().slice(0, 1000),
    items: cart.map((item) => ({
      productId: String(item.id || item.productId || "").slice(0, 120),
      variantId: String(item.variantId || item.variant?.id || "").slice(0, 120),
      quantity: Number(item.quantity || 0),
    })),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function getCheckoutIdempotencyKey(cart, form, attemptRef) {
  const scope = await checkoutScope(cart, form);
  if (attemptRef.current?.scope === scope) return attemptRef.current;
  try {
    const saved = JSON.parse(sessionStorage.getItem(checkoutAttemptKey) || "null");
    if (saved?.scope === scope && /^[A-Za-z0-9_-]{32,128}$/.test(saved.idempotencyKey || "")) {
      attemptRef.current = saved;
      if (/^[A-Za-z0-9_-]{32,128}$/.test(saved.customerActionToken || "")) return saved;
    }
  } catch { /* Private browsing may disable session storage; this submit still receives a fresh key. */ }
  const random = new Uint8Array(64);
  if (!globalThis.crypto?.getRandomValues) throw new Error("Secure checkout is unavailable in this browser. Update your browser and try again.");
  globalThis.crypto.getRandomValues(random);
  const idempotencyKey = Array.from(random.subarray(0, 32), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const customerActionToken = Array.from(random.subarray(32), (byte) => byte.toString(16).padStart(2, "0")).join("");
  attemptRef.current = { scope, idempotencyKey, customerActionToken };
  try { sessionStorage.setItem(checkoutAttemptKey, JSON.stringify(attemptRef.current)); } catch { /* The component ref keeps retry protection for this checkout session. */ }
  return attemptRef.current;
}

function readSavedCart() {
  try {
    const savedCart = localStorage.getItem("businessCart");
    const parsed = savedCart ? JSON.parse(savedCart) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Could not load cart:", error);
    return [];
  }
}

function Checkout() {
  // The cart's checkout button sits below the fold on narrow screens.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  const navigate = useNavigate();
  const checkoutAttemptRef = useRef(null);

  const [cart] = useState(readSavedCart);
  const language = storeLanguage(cart[0]?.storeLanguage);
  const t = text => translateStore(language, text);
  const [form, setForm] = useState(initialForm);
  const [commerceSettings, setCommerceSettings] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const subtotal = useMemo(() => {
    return cart.reduce((total, item) => {
      return total + Number(item.price) * Number(item.quantity);
    }, 0);
  }, [cart]);

  useEffect(() => {
    const storeUrl=cart[0]?.storeUrl;
    if(!storeUrl)return;
    customBackendRequest(`/businesses/public/${encodeURIComponent(storeUrl)}`)
      .then(store=>{
        const settings=store?.settings?.commerceSettings||{};
        if(store?.settings?.businessCatalog?.analyticsEnabled)trackWebsiteEvent({storeUrl,type:'checkout_start',page:'/checkout'}).catch(()=>{});
        setCommerceSettings(settings);
        const countries=[...new Set((settings.shippingZones||[]).flatMap(zone=>zone.countryCodes||[]))];
        if(countries.length)setForm(current=>({...current,countryCode:countries.includes(current.countryCode)?current.countryCode:countries[0]}));
      })
      .catch(()=>setCommerceSettings({}));
  },[cart]);

  const currency=commerceSettings.currency||cart[0]?.currency||'USD';
  const zones=useMemo(()=>Array.isArray(commerceSettings.shippingZones)?commerceSettings.shippingZones:[],[commerceSettings.shippingZones]);
  const hasDeliveryZone=zones.length===0||form.deliveryMethod==='pickup'||zones.some(zone=>(zone.countryCodes||[]).includes(String(form.countryCode||'').toUpperCase()));
  const shipping=useMemo(()=>{
    if(form.deliveryMethod==='pickup')return 0;
    const zone=zones.find(item=>(item.countryCodes||[]).includes(String(form.countryCode||'').toUpperCase()));
    if(zones.length&&!zone)return 0;
    if(zone)return zone.freeShippingThreshold!=null&&subtotal>=Number(zone.freeShippingThreshold)?0:Number(zone.fee)||0;
    return subtotal>=300?0:25;
  },[zones,form.deliveryMethod,form.countryCode,subtotal]);
  const selectedDiscount=(commerceSettings.discounts||[]).find(item=>String(item.code||'').toUpperCase()===form.discountCode.trim().toUpperCase()&&item.enabled!==false);
  const discount=selectedDiscount?(selectedDiscount.type==='percent'?subtotal*Number(selectedDiscount.value||0)/100:Number(selectedDiscount.value||0)):0;
  const taxBase=Math.max(0,subtotal-discount)+(commerceSettings.taxShipping?shipping:0);
  const tax=commerceSettings.taxEnabled?Math.round(taxBase*(Number(commerceSettings.taxRatePercent||0)/100)*100)/100:0;
  const total=Math.max(0,subtotal-discount+shipping+tax);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function validateForm() {
    if (!hasDeliveryZone) { setError(t("This store does not deliver to the selected country.")); return false; }
    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.address.trim() ||
      !form.city.trim()
    ) {
      setError(t("Please complete all required fields."));
      return false;
    }

    if (!form.email.includes("@")) {
      setError(t("Please enter a valid email address."));
      return false;
    }

    return true;
  }

async function handleSubmit(event) {
      event.preventDefault();
    setError("");

    if (cart.length === 0) {
      setError(t("Your cart is empty"));
      return;
    }

    if (new Set(cart.map(item=>item.storeUrl)).size !== 1 || !cart[0]?.storeUrl) { setError(t("Please order from one store at a time.")); return; }

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);

      const orderId = `ORD-${Date.now()}`;
const storeUrl = cart[0]?.storeUrl || "";
     
  const newOrder = {
  id: orderId,
  userId: "",
  storeUrl,
  storeLanguage: language,
  customerName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        countryCode: form.countryCode,
        deliveryMethod: form.deliveryMethod,
        discountCode: form.discountCode.trim(),
        notes: form.notes.trim(),
        items: cart.map(item => ({ ...item, id: item.id || item.productId })),
        subtotal,
        shipping,
        discount,
        tax,
        total,
        currency,
        status: "New",
        paymentStatus: "Pending",
        date: new Date().toISOString(),
      };
const checkoutTokens = await getCheckoutIdempotencyKey(cart, form, checkoutAttemptRef);
const saved = await customBackendRequest('/public/orders', { method: 'POST', body: JSON.stringify({ idempotencyKey: checkoutTokens.idempotencyKey, customerActionToken: checkoutTokens.customerActionToken, data: newOrder }) });
Object.assign(newOrder, saved, { id: saved.id, backendId: saved.id });

     

     


      localStorage.setItem("pendingOrder", JSON.stringify(newOrder));

      navigate("/payment");
    } catch (checkoutError) {
      console.error("Could not create order:", checkoutError);
      setError(storeError(language, checkoutError.message, "Checkout could not be completed. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  if (cart.length === 0) {
    return (
      <div className="checkout-empty-page" lang={language} dir={storeDirection(language)}>
        <h1>{t('Your cart is empty')}</h1>
        <p>{t('Add products before continuing to checkout.')}</p>

        <button type="button" onClick={() => navigate(-1)}>{t('Go back')}</button>
      </div>
    );
  }

  return (
    <div className="checkout-page" lang={language} dir={storeDirection(language)}>
      <header className="checkout-header">
        <button
          type="button"
          className="checkout-logo"
          onClick={() => navigate("/")}
        >
          CYB
        </button>

        <button
          type="button"
          className="checkout-back-button"
          onClick={() => navigate("/cart")}
        >{t('Back to cart')}</button>
      </header>

      <main className="checkout-main">
        <div className="checkout-heading">
          <span>{t('Secure checkout')}</span>
          <h1>{t('Delivery details')}</h1>
          <p>{t('Enter your information below before continuing to payment.')}</p>
        </div>

        <form className="checkout-layout" onSubmit={handleSubmit}>
          <section className="checkout-form-card">
            <div className="checkout-card-heading">
              <span>{t('Customer information')}</span>
              <h2>{t('Your details')}</h2>
            </div>

            <div className="checkout-form-grid">
              <div className="checkout-field full">
                <label htmlFor="fullName">{t('Full name *')}</label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder={t('Your full name')}
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="email">{t('Email *')}</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="phone">{t('Phone number *')}</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+971..."
                />
              </div>

              <div className="checkout-field full">
                <label htmlFor="address">{t('Delivery address *')}</label>
                <input
                  id="address"
                  name="address"
                  type="text"
                  value={form.address}
                  onChange={handleChange}
                  placeholder={t('Street, building, apartment')}
                />
              </div>

              <div className="checkout-field full">
                <label htmlFor="city">{t('City *')}</label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  value={form.city}
                  onChange={handleChange}
                  placeholder={t('Dubai, Abu Dhabi, Al Ain...')}
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="countryCode">{t('Delivery country')}</label>
                <select id="countryCode" name="countryCode" value={form.countryCode} onChange={handleChange}>
                  {COUNTRY_OPTIONS.map(({ code, flag, name }) => (
                    <option key={code} value={code}>
                      {flag} {localizedCountryName(code, language, name)} ({code})
                    </option>
                  ))}
                </select>
              </div>

              {commerceSettings.pickupEnabled && (
                <div className="checkout-field">
                  <label htmlFor="deliveryMethod">{t('Delivery method')}</label>
                  <select id="deliveryMethod" name="deliveryMethod" value={form.deliveryMethod} onChange={handleChange}>
                    <option value="delivery">{t('Delivery')}</option><option value="pickup">{t('Local pickup')}</option>
                  </select>
                </div>
              )}

              <div className="checkout-field full">
                <label htmlFor="discountCode">{t('Discount code')}</label>
                <input id="discountCode" name="discountCode" value={form.discountCode} onChange={handleChange} placeholder={t('Enter a code')} autoCapitalize="characters" />
              </div>

              <div className="checkout-field full">
                <label htmlFor="notes">{t('Order notes')}</label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="4"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder={t('Delivery instructions or notes')}
                />
              </div>
            </div>

            {error && <p className="checkout-error">{error}</p>}
          </section>

          <aside className="checkout-summary-card">
            <div className="checkout-card-heading">
              <span>{t('Order summary')}</span>
              <h2>{t('Your order')}</h2>
            </div>

            <div className="checkout-items-list">
              {cart.map((item) => (
                <div className="checkout-item" key={item.productId}>
                  <div>
                    <strong>{item.name}</strong>
                    {item.variantName && <small>{item.variantName}</small>}
                    <span>
                      {item.quantity} × {currency}{" "}
                      {Number(item.price).toFixed(2)}
                    </span>
                  </div>

                  <strong>
                    {currency}{" "}
                    {(
                      Number(item.price) * Number(item.quantity)
                    ).toFixed(2)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="checkout-summary-row">
              <span>{t('Subtotal')}</span>
              <strong>{currency} {subtotal.toFixed(2)}</strong>
            </div>

            <div className="checkout-summary-row">
              <span>{t('Shipping')}</span>
              <strong>
                {!hasDeliveryZone ? t("Unavailable") : shipping === 0 ? t("Free") : `${currency} ${shipping.toFixed(2)}`}
              </strong>
            </div>

            {discount > 0 && <div className="checkout-summary-row"><span>{t('Discount')}</span><strong>− {currency} {discount.toFixed(2)}</strong></div>}
            {tax > 0 && <div className="checkout-summary-row"><span>{commerceSettings.taxLabel||'Tax'}</span><strong>{currency} {tax.toFixed(2)}</strong></div>}

            <div className="checkout-summary-total">
              <span>{t('Total')}</span>
              <strong>{currency} {total.toFixed(2)}</strong>
            </div>

            <button
              type="submit"
              className="checkout-submit-button"
              disabled={loading}
            >
              {loading ? t("Preparing payment...") : t("Continue to payment")}
            </button>

            <p>{t('Your order will not be completed until payment is confirmed.')}</p>
          </aside>
        </form>
      </main>
    </div>
  );
}

export default Checkout;
