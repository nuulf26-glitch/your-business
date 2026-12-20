import { useNavigate } from "react-router-dom";
import "../styles/platformPayment.css";

function PlatformPayment() {
  const navigate = useNavigate();

  return (
    <div className="platform-payment-page">
      <header className="platform-payment-header">
        <button
          type="button"
          onClick={() => navigate("/")}
        >
          CYB
        </button>

        <button
          type="button"
          className="platform-payment-back"
          onClick={() => navigate(-1)}
        >
          Go back
        </button>
      </header>

      <main className="platform-payment-main">
        <section className="platform-payment-information">
          <span>Existing merchant access</span>

          <h1>Your publishing access</h1>

          <p>
            New accounts can save private drafts only. New purchases are unavailable.
          </p>

          <p>Existing merchants keep their publishing rights.</p>
        </section>

        <section className="platform-payment-card">
          <span>Account support</span>
          <h2>Online checkout is unavailable</h2>
          <p>Contact CYB support about an existing payment. Do not send card details by email.</p>
          <p className="platform-payment-guarantee">
            See the Terms of Service for refund conditions on prior purchases.
          </p>
          <button type="button" className="platform-support-button" onClick={() => navigate("/contact")}>
            Contact CYB support
          </button>
        </section>
      </main>
    </div>
  );
}

export default PlatformPayment;
