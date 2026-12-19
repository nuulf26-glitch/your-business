import { useEffect, useState } from "react";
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
    [choice, choose] = useState(""),
    [now, tick] = useState(Date.now);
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
    if (!window.confirm("End Monthly access on " + date(data.endsAt) + "?"))
      return;
    try {
      save(await api("/auth/subscription/cancel", { method: "POST" }));
    } catch (e) {
      setError(e.message);
    }
  }
  async function download() {
    try {
      const blob = new Blob(
        [JSON.stringify(await api("/businesses/mine/export"), null, 2)],
        { type: "application/json" },
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "cyb-business.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) {
      setError(e.message);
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
                {data.plan === "Monthly" && !data.cancelled && (
                  <button onClick={cancel}>Cancel renewal</button>
                )}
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
                    disabled={data.plan === name || data.plan === "Lifetime"}
                    aria-pressed={choice === name}
                    onClick={() => choose(name)}
                  >
                    {data.plan === name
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
              {choice ? choice + " selected for review. " : ""}Checkout is
              disabled. No payment will be taken.{" "}
              <Link to="/contact">Contact CYB support</Link>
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
              <button onClick={download}>Export business data ↓</button>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
