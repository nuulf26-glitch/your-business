import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/auth.css";
import { register } from "../services/authService";
import GoogleSignInButton from "../components/GoogleSignInButton";
function Signup() {
  const navigate = useNavigate();

  const [businessName, setBusinessName] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

async function handleSignup(event) {   
   event.preventDefault();
    setError("");

    if (!businessName.trim() || !fullName.trim() || !email.trim() || !password) {
      setError("Please complete all fields.");
      return;
    }

    if (password.length < 12) {
      setError("Password must be at least 12 characters.");
      return;
    }
    if (!acceptedTerms) {
      setError("Please accept the Terms of Service and Privacy Policy to continue.");
      return;
    }

    try {
      setLoading(true);

      const account = await register(email.trim(), password, { fullName: fullName.trim(), businessName: businessName.trim(), acceptedTerms });
      const activate = new URLSearchParams(window.location.search).get("activate") === "1";
      if (account.emailVerified !== true) {
        navigate("/verify-email", { replace: true, state: { email: account.email, verificationSent: account.verificationSent, activate } });
        return;
      }
      navigate(activate ? "/platform-payment" : "/dashboard", { replace: true });
    } catch (signupError) {
      if (signupError.status === 409 || signupError.code === "auth/email-already-in-use") {
        setError("An account already exists with this email.");
      } else if (signupError.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else if (signupError.code === "auth/weak-password") {
        setError("Please choose a stronger password.");
      } else {
        setError("We could not create your account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-brand-panel">
        <Link className="auth-brand-logo" to="/">
          CYB
        </Link>

        <div className="auth-brand-content">
          <span className="auth-eyebrow">Build without coding</span>

          <h1>
            Turn your business idea
            <br />
            into a real website.
          </h1>

          <p>
            Create your website, customize its design, showcase your services
            or products, and manage customer inquiries or orders in one place.
          </p>

          <div className="auth-benefits">
            <div>
              <span>01</span>
              <p>Private website preview</p>
            </div>

            <div>
              <span>02</span>
              <p>No coding required</p>
            </div>

            <div>
              <span>03</span>
              <p>Mobile-ready website</p>
            </div>
          </div>
        </div>

        <p className="auth-brand-footer">
          Built for modern business owners.
        </p>
      </section>

      <section className="auth-form-panel">
        <div className="auth-form-wrapper">
          <div className="auth-mobile-header">
            <Link to="/">CYB</Link>
          </div>

          <div className="auth-heading">
            <span className="auth-eyebrow">Create your account</span>

            <h2>Start building your website</h2>

              <p>
              Creating an account saves your website and unlocks publishing after activation. Lifetime access is a one-time $246 USD payment. You will review the checkout before confirming any payment.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSignup}>
            <div className="auth-field">
              <label htmlFor="businessName">Business name</label>

              <input
                id="businessName"
                type="text"
                value={businessName}
                onChange={(event) => setBusinessName(event.target.value)}
                placeholder="Your business name"
                autoComplete="organization"
                required
                maxLength={120}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="fullName">Full name</label>

              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Your full name"
                autoComplete="name"
                required
                maxLength={120}
              />
            </div>

            <div className="auth-field">
              <label htmlFor="signupEmail">Email address</label>

              <input
                id="signupEmail"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="signupPassword">Password</label>

              <div className="auth-password-field">
                <input
                  id="signupPassword"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 12 characters"
                  autoComplete="new-password"
                  required
                  minLength={12}
                  maxLength={200}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <label className="auth-checkbox">
              <input type="checkbox" required checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} />

              <span>
                I agree to the{" "}
                <Link to="/terms">Terms of Service</Link> and{" "}
                <Link to="/privacy">Privacy Policy</Link>.
              </span>
            </label>

            {error && <p className="auth-error">{error}</p>}

            <GoogleSignInButton acceptedTerms={acceptedTerms} />

            <button
              type="submit"
              className="auth-submit-button"
              disabled={loading}
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="auth-switch-text">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

export default Signup;
