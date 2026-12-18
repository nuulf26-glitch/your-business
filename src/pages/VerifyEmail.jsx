import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { customBackendRequest } from '../services/customBackendSession';
import '../styles/auth.css';

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const { state } = useLocation();
  const token = params.get('token');
  return <Confirmation key={token || 'pending'} token={token} pending={state} />;
}

function Confirmation({ token, pending }) {
  const [email, setEmail] = useState(pending?.email || '');
  const [status, setStatus] = useState(token ? 'checking' : 'pending');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(pending?.verificationSent === false
    ? 'Your account was created, but we could not send the email. Please try again.' : '');

  useEffect(() => {
    if (!token) return;
    let active = true;
    customBackendRequest('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) })
      .then(result => { if (active) setStatus(result.verified === true && result.emailVerified === true ? 'verified' : 'unconfirmed'); })
      .catch(error => { if (active) setStatus(error.status === 400 ? 'invalid' : 'unconfirmed'); });
    return () => { active = false; };
  }, [token]);

  async function resend(event) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setMessage('');
    setError('');
    try {
      await customBackendRequest('/auth/resend-verification', {
        method: 'POST', body: JSON.stringify({ email: email.trim() }),
      });
      setMessage('If this account needs confirmation, look for a new link in your inbox or spam folder.');
    } catch (err) {
      setError(err.status === 429 ? 'Please wait a minute before requesting another link.' : 'We could not request a new link. Please try again.');
    } finally {
      setSending(false);
    }
  }

  const [heading, detail] = {
    pending: ['Check your email', 'Open the confirmation link in your email, then log in to access your dashboard.'],
    checking: ['Checking your link…', 'Please wait while we verify your email.'],
    verified: ['Email verified', 'Log in to continue to your account.'],
    unconfirmed: ['Verification could not be confirmed', 'Try logging in with the address that received this link. If needed, request a new link below.'],
    invalid: ['This link is unavailable', 'Your link may have expired or already been used. Log in if you confirmed earlier, or request a new link.'],
  }[status];

  return <main className="auth-page auth-page--single">
    <section className="auth-form-panel">
      <div className="auth-form-wrapper">
        <Link className="auth-brand-logo" to="/">CYB</Link>
        <div className="auth-heading" aria-live="polite">
          <h1>{heading}</h1>
          <p>{detail}</p>
        </div>
        {(status === 'pending' || status === 'invalid' || status === 'unconfirmed') && (
          <form onSubmit={resend} className="auth-form">
            <div className="auth-field">
              <label htmlFor="verificationEmail">Email address</label>
              <input id="verificationEmail" type="email" autoComplete="email" required value={email}
                disabled={sending} onChange={event => { setEmail(event.target.value); setMessage(''); setError(''); }} />
            </div>
            {error && <p className="auth-error" role="alert">{error}</p>}
            {message && <p role="status">{message}</p>}
            <button type="submit" className="auth-submit-button" disabled={sending}>
              {sending ? 'Requesting link…' : 'Resend verification email'}
            </button>
          </form>
        )}
        {status !== 'checking' && <p className="auth-switch-text">
          <Link to={pending?.activate ? '/login?activate=1' : '/login'} replace>Go to log in</Link>
        </p>}
      </div>
    </section>
  </main>;
}
