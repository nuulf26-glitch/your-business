import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { customBackendRequest } from '../services/customBackendSession';
import '../styles/auth.css';

const staging = window.location.origin === 'https://getcyb-staging-web.onrender.com';

async function confirmEmail(token) {
  if (!staging) {
    return customBackendRequest('/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) });
  }
  // First prove that the login proxy sees the pending record. Only the pinned
  // staging API can consume it. Never forward a secret on a redirect.
  async function post(url, body) {
    const response = await fetch(url, {
      method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store',
      referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(45000),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!response.ok) throw Object.assign(new Error('Confirmation failed'), { status: response.status });
    return response.json();
  }
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  const digest = Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  const { binding } = await post('/api/v1/auth/verification-target', { digest });
  if (typeof binding !== 'string' || !/^[a-f0-9]{64}$/.test(binding)) throw new Error('Unknown destination');
  const result = await post('https://getcyb-staging-api.onrender.com/api/v1/auth/verify-email', { token, binding });
  if (result.binding !== binding) throw new Error('Confirmation mismatch');
  return result;
}

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const { state, hash } = useLocation();
  const fragment = staging ? new URLSearchParams(hash.slice(1)).get('token') : null;
  const token = fragment || params.get('token');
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
    if (staging) window.history.replaceState(window.history.state, '', window.location.pathname);
    let active = true;
    confirmEmail(token)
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
    verified: [staging ? 'Staging email confirmed' : 'Email verified', 'Log in to continue to your account.'],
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
