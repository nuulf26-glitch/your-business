import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { customBackendRequest as api } from "../services/customBackendSession";
import "../styles/platformPayment.css";

const date = (value) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dubai",
  }).format(new Date(value)) + " Dubai";
const plans = [
  [
    "Monthly",
    "$20",
    "per month",
    "One month at a time. Cancel renewal before the next billing date.",
  ],
  [
    "Lifetime",
    "$246",
    "once",
    "Permanent access with a single payment. No renewals.",
  ],
];
function countdown(ms) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return (
    Math.floor(seconds / 86400) +
    "d " +
    [3600, 60, 1]
      .map((unit, i) =>
        String(Math.floor(seconds / unit) % (i ? 60 : 24)).padStart(2, "0"),
      )
      .join(":")
  );
}
export default function PlatformPayment() {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [confirming, setConfirming] = useState(false),
    [busy, setBusy] = useState(false),
    [choice, choose] = useState(""),
    [billing, setBilling] = useState({ enabled: false, managed: false }),
    [consent, setConsent] = useState(false),
    [now, tick] = useState(Date.now);
  const checkoutRequest = useRef(null);
  const save = (result) => {
    setData({ ...result, offset: Date.parse(result.serverTime) - Date.now() });
    tick(Date.now());
    setError("");
  };
  useEffect(() => {
    let active = true;
    api("/auth/subscription")
      .then((result) => {
        if (active) save(result);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    api("/platform-billing/status").then(result => { if (active) setBilling(result); }).catch(() => {});
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  const remaining = Date.parse(data?.endsAt) - now - (data?.offset || 0);
  const untilLaunch =
    Date.parse(data?.launch?.begins) - now - (data?.offset || 0);
  const refreshDue =
    remaining <= 0 ||
    (data?.plan === "None" && !data.expired && untilLaunch <= 0);
  useEffect(() => {
    if (!refreshDue) return;
    const timer = setTimeout(() => window.location.reload(), 1200);
    return () => clearTimeout(timer);
  }, [refreshDue]);
  async function cancel() {
    setBusy(true);
    try {
      if (billing.managed) {
        await api("/platform-billing/cancel", { method: "POST" });
        save(await api("/auth/subscription"));
      } else {
        save(await api("/auth/subscription/cancel", { method: "POST" }));
      }
      setConfirming(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function checkout() {
    if (!choice || !consent || busy) return;
    setBusy(true); setError("");
    try {
      if (!checkoutRequest.current) checkoutRequest.current = crypto.randomUUID();
      const result = await api("/platform-billing/checkout", {
        method: "POST", body: JSON.stringify({
          plan: choice === "Monthly" ? "MONTHLY" : "ONE_TIME",
          consent: true, requestId: checkoutRequest.current
        })
      });
      const url = new URL(result.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com") throw new Error("Invalid checkout link.");
      window.location.assign(url.href);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function download() {
    setBusy(true);
    try {
      const blob = new Blob(
        [JSON.stringify(await api("/businesses/mine/export"))],
        { type: "application/json" },
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "cyb-business.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="cyb-plans">
      <nav>
        <Link to="/">CYB</Link>
        <Link to="/dashboard">← Dashboard</Link>
      </nav>
      <main>
        <small>Account / Subscription</small>
        <h1>Your access</h1>
        {error && (
          <p role="alert">
            {error} {!data && <Link to="/login">Sign in</Link>}
          </p>
        )}
        {!data && !error && <p>Checking access…</p>}
        {data && (
          <>
            <section className="plan-status">
              <div>
                <small>Current plan</small>
                <h2>
                  {data.expired
                    ? "Subscription required"
                    : data.plan === "None"
                      ? "Choose a plan"
                      : data.plan + " · Active"}
                </h2>
                {data.expired && (
                  <p>
                    Your site stays online. Publishing, new orders and bookings
                    are paused. Manage existing commitments or export your data
                    anytime.
                  </p>
                )}
                {data.plan === "None" && !data.expired && (
                  <p>
                    Publishing, new orders and bookings require active access.
                    You can still edit drafts and manage existing commitments.
                  </p>
                )}
                {data.plan === "Free launch" && (
                  <p>All verified accounts share this deadline.</p>
                )}
                {data.plan === "Lifetime" && (
                  <p>Permanent access · No renewal</p>
                )}
                {data.endsAt && (
                  <p>
                    {data.plan === "Monthly" && !data.cancelled
                      ? "Renewal date"
                      : "Access ends"}{" "}
                    · {date(data.endsAt)}
                  </p>
                )}
                {data.cancelled && <p>Renewal cancelled</p>}
                {data.plan === "Monthly" &&
                  !data.cancelled &&
                  (confirming ? (
                    <div className="plan-confirm">
                      <p>
                        You keep access until {date(data.endsAt)}. Then
                        publishing, new orders and bookings pause unless another
                        entitlement applies.
                      </p>
                      <button
                        disabled={busy}
                        onClick={() => setConfirming(false)}
                      >
                        Keep Monthly
                      </button>
                      <button disabled={busy} onClick={cancel}>
                        Confirm cancellation
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => setConfirming(true)}>
                      Cancel renewal
                    </button>
                  ))}
                {data.plan === "None" && untilLaunch > 0 && (
                  <p>Free launch month starts {date(data.launch.begins)}</p>
                )}
              </div>
              {data.plan === "Free launch" && (
                <div>
                  <small>Launch offer ends in</small>
                  <h2>{countdown(remaining)}</h2>
                  <p>No automatic charge</p>
                </div>
              )}
            </section>
            <h2 className="plan-heading">
              {data.expired
                ? "Restore access"
                : data.plan === "Free launch"
                  ? "After the free month"
                  : "Your plan options"}
            </h2>
            <p>
              Both plans include publishing, stores, bookings and CRM. CYB takes
              0% sales commission.
            </p>
            <div className="plan-grid">
              {plans.map(([name, price, unit, detail]) => (
                <article key={name}>
                  <h2>{name}</h2>
                  <p>
                    <strong>{price}</strong> USD {unit}
                  </p>
                  <p>{detail}</p>
                  <button
                    disabled={data.plan === name || data.plan === "Lifetime" || (data.plan === "Free launch" && name === "Monthly")}
                    aria-pressed={choice === name}
                    onClick={() => { choose(name); setConsent(false); checkoutRequest.current = null; }}
                  >
                    {data.plan === "Free launch" && name === "Monthly"
                      ? "Available after free access"
                      : data.plan === name
                      ? "Current plan"
                      : data.plan === "Lifetime"
                        ? "Included"
                        : choice === name
                          ? "Selected"
                          : "Choose " + name}
                  </button>
                </article>
              ))}
            </div>
            <p role="status">
              {choice ? choice + " selected for review. " : ""}
              {choice === "Monthly"
                ? "$20 USD per month. Renews automatically until you cancel. "
                : choice === "Lifetime"
                  ? "$246 USD once. No renewal. "
                  : ""}
              {!billing.enabled && <>Checkout is disabled. No payment will be taken.{" "}<Link to="/contact">Contact CYB support</Link></>}
              {billing.enabled && choice && <><label><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> {choice === "Monthly" ? "I authorize $20 USD today and every month until I cancel." : "I authorize one payment of $246 USD."}</label>
                <button type="button" disabled={!consent || busy} onClick={checkout}>Continue to secure checkout</button></>}
            </p>
            <section className="plan-history">
              <h2>Payment history</h2>
              {data.history.length === 0 ? (
                <p>No payments yet.</p>
              ) : (
                data.history.map((row) => (
                  <p key={row.id}>
                    {date(row.createdAt)} · {row.currency}{" "}
                    {row.amountCents == null
                      ? "—"
                      : (row.amountCents / 100).toFixed(2)}{" "}
                    · {row.status}
                  </p>
                ))
              )}
              <h2 className="plan-heading">Business data</h2>
              <p>
                Download a JSON summary of your selected business. Includes
                website content, products, customers, orders and bookings.
                Private payment fields are excluded. Maximum 2,000 records or 4
                MiB.
              </p>
              <button disabled={busy} onClick={download}>
                Export business data ↓
              </button>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
