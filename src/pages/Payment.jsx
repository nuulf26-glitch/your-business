import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/payment.css";
import { translateStore, storeLanguage, storeDirection, storeError } from "../services/storefrontLocale";
import { customBackendRequest } from "../services/customBackendSession";

function readPendingOrder() {
  try { const savedOrder = localStorage.getItem("pendingOrder"); return savedOrder ? JSON.parse(savedOrder) : null; }
  catch (error) { console.error("Could not load pending order:", error); return null; }
}

function Payment() {
  const navigate = useNavigate();

  const [order] = useState(readPendingOrder);
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [methods, setMethods] = useState([{ id: "cash_on_delivery", label: "Cash on delivery", enabled: true }]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [manualPayment, setManualPayment] = useState(null);
  const language = storeLanguage(order?.storeLanguage || order?.items?.[0]?.storeLanguage);
  const t = text => translateStore(language, text);
  const returnParams = new URLSearchParams(window.location.search);
  const returnOrder = returnParams.get("tap_order");
  const disabledReturn = returnParams.has("stripe_order") || returnParams.has("payment_intent");
  const returnMismatch = Boolean(returnOrder && returnOrder !== order?.backendId);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    if (returnMismatch || disabledReturn) return () => { active = false; };
    if (order?.backendId && order?.cashOnDeliveryToken) {
      customBackendRequest(`/public/orders/${encodeURIComponent(order.backendId)}/payment-methods?token=${encodeURIComponent(order.cashOnDeliveryToken)}`)
        .then((result) => { if (active && Array.isArray(result?.methods)) {
          // Ignore stale or unsupported providers even if an older API still advertises them.
          const enabled = result.methods.filter(method => method.enabled && ["cash_on_delivery", "tap", "bank_transfer", "external_payment_link"].includes(method.id));
          setMethods(enabled);
          setPaymentMethod(current => enabled.some(method => method.id === current) ? current : enabled[0]?.id || "");
        } })
        .catch(() => {});
    }
    const tapId = params.get("tap_id");
    if (params.get("tap_order") && tapId && order?.backendId && order?.cashOnDeliveryToken) {
      customBackendRequest(`/public/orders/${encodeURIComponent(order.backendId)}/payment/tap/verify`, { method: "POST", body: JSON.stringify({ token: order.cashOnDeliveryToken, chargeId: tapId }) })
        .then((result) => {
          if (!active) return;
          if (!result.verified) { setError("Tap has not confirmed this payment yet. You can retry checking the payment status."); return; }
          const completedOrder = { ...order, paymentMethod: "tap", paymentStatus: "Paid", status: "New", completedAt: new Date().toISOString() };
          localStorage.setItem("completedOrder", JSON.stringify(completedOrder));
          localStorage.removeItem("pendingOrder"); localStorage.removeItem("businessCart");
          navigate("/order-success", { replace: true });
        })
        .catch((paymentError) => { if (active) setError(paymentError.message || "Tap could not verify the payment yet."); });
    }
    return () => { active = false; };
  }, [order, navigate, returnMismatch, disabledReturn]);

  const itemCount = useMemo(() => {
    if (!Array.isArray(order?.items)) {
      return 0;
    }

    return order.items.reduce(
      (total, item) => total + Number(item.quantity || 0),
      0
    );
  }, [order]);
  const currency = String(order?.currency || order?.items?.[0]?.currency || "USD").toUpperCase();



async function completeOrder(paymentStatus, orderStatus) {
      const completedOrder = {
      ...order,
      paymentMethod,
      paymentStatus,
      status: orderStatus,
      completedAt: new Date().toISOString(),
    };
if (order.backendId) {
      if (paymentMethod === 'cash_on_delivery') await customBackendRequest(`/public/orders/${encodeURIComponent(order.backendId)}/cash-on-delivery`, { method: 'POST', body: JSON.stringify({ token: order.cashOnDeliveryToken }) });
} else {
  throw new Error('This order is not connected to the custom backend.');
}

    localStorage.setItem(
      "completedOrder",
      JSON.stringify(completedOrder)
    );

    localStorage.removeItem("pendingOrder");
    localStorage.removeItem("businessCart");
    try { sessionStorage.removeItem("cyb_storefront_checkout_attempt"); } catch { /* Storage can be disabled by browser privacy settings. */ }

    navigate("/order-success");
  }

  async function handlePayment() {
    setError("");

    if (!paymentMethod || returnMismatch || disabledReturn) return;
    if (!order) {
      setError("Order information could not be found.");
      return;
    }

    try {
      setLoading(true);

      if (paymentMethod === "tap") {
        let idempotencyKey = localStorage.getItem(`cyb_tap_checkout:${order.backendId}`);
        if (!idempotencyKey) { idempotencyKey = crypto.randomUUID().replaceAll("-", ""); localStorage.setItem(`cyb_tap_checkout:${order.backendId}`, idempotencyKey); }
        const result = await customBackendRequest(`/public/orders/${encodeURIComponent(order.backendId)}/payment/tap`, { method: "POST", body: JSON.stringify({ token: order.cashOnDeliveryToken, idempotencyKey }) });
        if (!result?.url || !result.url.startsWith("https://")) throw new Error("Tap did not provide a secure hosted checkout link.");
        window.location.assign(result.url);
        return;
      }
      if (paymentMethod === "bank_transfer" || paymentMethod === "external_payment_link") {
        const result = await customBackendRequest(`/public/orders/${encodeURIComponent(order.backendId)}/payment/manual`, { method: "POST", body: JSON.stringify({ token: order.cashOnDeliveryToken, method: paymentMethod }) });
        setManualPayment(result);
        return;
      }
      await completeOrder("Cash on delivery", "New");

    } catch (paymentError) {
      console.error("Payment failed:", paymentError);
      setError(storeError(language, null, "Payment could not be completed. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  if (disabledReturn) {
    return <main className="payment-empty-page" lang={language} dir={storeDirection(language)}>
      <h1>{t('Payment status unavailable')}</h1>
      <p>{t('Contact the merchant to check this order before attempting another payment.')}</p>
    </main>;
  }

  if (!order) {
    return (
      <div className="payment-empty-page" lang={language} dir={storeDirection(language)}>
        <h1>{t('No pending order')}</h1>

        <p>{t('Return to your cart and complete checkout first.')}</p>

        <button
          type="button"
          onClick={() => navigate("/cart")}
        >{t('Return to cart')}</button>
      </div>
    );
  }

  return (
    <div className="payment-page" lang={language} dir={storeDirection(language)}>
      <header className="payment-header">
        <button
          type="button"
          className="payment-logo"
          onClick={() => navigate("/")}
        >
          CYB
        </button>

        <button
          type="button"
          className="payment-back-button"
          onClick={() => navigate("/checkout")}
        >{t('Back to checkout')}</button>
      </header>

      <main className="payment-main">
        <div className="payment-heading">
          <span>{t('Final step')}</span>

          <h1>{t('Complete your payment')}</h1>

          <p>{t('Select a payment method offered by this store.')}</p>
        </div>

        <div className="payment-layout">
          <section className="payment-method-card">
            <div className="payment-card-heading">
              <span>{t('Payment method')}</span>

              <h2>{t('Payment method')}</h2>
            </div>

            <div className="payment-options">
              {methods.map((method) => <button type="button" className={`payment-option ${paymentMethod === method.id ? "selected" : ""}`} key={method.id} onClick={() => setPaymentMethod(method.id)}>
                <span className="payment-option-icon">{method.id === "tap" ? "T" : "C"}</span>
                <span><strong>{t(method.label)}</strong><small>{method.id === "tap" ? t("Secure hosted checkout · Test mode") : method.id === "bank_transfer" ? t("Transfer directly to the merchant") : method.id === "external_payment_link" ? t("Pay through the merchant’s external link") : t("Pay when your order arrives.")}</small></span>
                <span className="payment-radio">{paymentMethod === method.id ? "✓" : ""}</span>
              </button>)}
            </div>

            {manualPayment && <div className="payment-manual-instructions" role="status">
              <h3>{t('Payment is awaiting merchant confirmation')}</h3>
              <p>{t('Order')} <bdi>{manualPayment.reference}</bdi> · {language==='ar'?'ادفع المبلغ المحدد. يبقى الطلب غير مدفوع حتى يؤكد التاجر الاستلام.':'Pay exactly the amount shown. The order will remain unpaid until the merchant confirms receipt.'} <bdi>{manualPayment.currency} {(manualPayment.amountCents / 100).toFixed(2)}</bdi></p>
              {manualPayment.bankTransfer && <dl><dt>{t('Bank')}</dt><dd>{manualPayment.bankTransfer.bankName}</dd><dt>{t('Account holder')}</dt><dd>{manualPayment.bankTransfer.accountName}</dd><dt>IBAN</dt><dd>{manualPayment.bankTransfer.iban}</dd>{manualPayment.bankTransfer.swift && <><dt>SWIFT / BIC</dt><dd>{manualPayment.bankTransfer.swift}</dd></>}</dl>}
              {manualPayment.url && <a href={manualPayment.url} target="_blank" rel="noopener noreferrer">{t('Open merchant payment link')}</a>}
            </div>}

            {(returnMismatch || error) && (
              <p className="payment-error">
                {returnMismatch ? "This payment return does not match the order on this device." : error}
              </p>
            )}

            <button
              type="button"
              className="payment-submit-button"
              onClick={handlePayment}
              disabled={loading || !paymentMethod || returnMismatch || disabledReturn}
            >
              {!paymentMethod ? t("No payment method available") : loading ? t("Processing...") : paymentMethod === "tap" ? t("Continue to Tap checkout") : paymentMethod === "bank_transfer" ? t("Show bank transfer details") : paymentMethod === "external_payment_link" ? t("Continue to payment link") : t("Confirm cash on delivery")}
            </button>
          </section>

          <aside className="payment-summary-card">
            <div className="payment-card-heading">
              <span>{t('Order summary')}</span>

              <h2>{t('Review your order')}</h2>
            </div>

            <div className="payment-order-number">
              <span>{t('Order number')}</span>
              <strong>{order.id}</strong>
            </div>

            <div className="payment-customer-details">
              <div>
                <span>{t('Customer')}</span>
                <strong>{order.customerName}</strong>
              </div>

              <div>
                <span>{t('Email')}</span>
                <strong>{order.email}</strong>
              </div>

              <div>
                <span>{t('Delivery city')}</span>
                <strong>{order.city}</strong>
              </div>
            </div>

            <div className="payment-items-list">
              {order.items?.map((item) => (
                <div
                  className="payment-item"
                  key={item.productId}
                >
                  <div>
                    <strong>{item.name}</strong>

                    <span>
                      {item.quantity} × {currency}{" "}
                      {Number(item.price || 0).toFixed(2)}
                    </span>
                  </div>

                  <strong>
                    {currency}{" "}
                    {(
                      Number(item.price || 0) *
                      Number(item.quantity || 0)
                    ).toFixed(2)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="payment-summary-row">
              <span>{t('Items')}</span>
              <strong>{itemCount}</strong>
            </div>

            <div className="payment-summary-row">
              <span>{t('Subtotal')}</span>

              <strong>
                {currency} {Number(order.subtotal || 0).toFixed(2)}
              </strong>
            </div>

            <div className="payment-summary-row">
              <span>{t('Shipping')}</span>

              <strong>
                {Number(order.shipping || 0) === 0
                  ? t("Free")
                  : `${currency} ${Number(order.shipping).toFixed(2)}`}
              </strong>
            </div>

            <div className="payment-summary-total">
              <span>{t('Total')}</span>

              <strong>
                {currency} {Number(order.total || 0).toFixed(2)}
              </strong>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default Payment;
