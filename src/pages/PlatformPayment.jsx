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
          <span>One-time payment</span>

          <h1>Open your business platform.</h1>

          <p>
            Pay once and activate access to CYB.
          </p>

          <div className="platform-payment-price">
            <strong>$246</strong>
            <span>One-time payment</span>
          </div>

          <div className="platform-payment-features">
            <div>
              <strong>Website builder</strong>
              <p>Create and design your business website.</p>
            </div>

            <div>
              <strong>Online store</strong>
              <p>Add products and receive customer orders.</p>
            </div>

            <div>
              <strong>Business dashboard</strong>
              <p>Manage products, customers, and orders.</p>
            </div>
          </div>
        </section>

        <section className="platform-payment-card">
          <span>Account activation</span>
          <h2>Online checkout is unavailable</h2>
          <p>Contact CYB support about activation or an existing payment. Do not send card details by email.</p>
          <p className="platform-payment-guarantee">
            Cancel within 30 days for a full refund.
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
