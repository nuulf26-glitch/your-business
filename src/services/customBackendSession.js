const baseUrl = (import.meta.env?.VITE_CUSTOM_BACKEND_URL || '').replace(/\/$/, '');
const apiBase = `${baseUrl}/api/v1`;
const cachedUserKey = 'getcyb_session_user';
const activeBusinessKey = 'cyb_active_business_id';
export function getActiveBusinessId() { try { return localStorage.getItem(activeBusinessKey) || ''; } catch { return ''; } }
export function setActiveBusinessId(id) { try { if (id) localStorage.setItem(activeBusinessKey, String(id)); else localStorage.removeItem(activeBusinessKey); } catch { /* Storage can be disabled by the browser or privacy settings. */ } }
const authSyncKey = 'getcyb_auth_sync';
let authChannel = null;
try {
  if (typeof BroadcastChannel !== 'undefined') authChannel = new BroadcastChannel('getcyb-auth');
} catch {
  // The storage event below remains the cross-tab fallback.
}

function readCachedUser() {
  try {
    const cached = JSON.parse(sessionStorage.getItem(cachedUserKey) || 'null');
    const activeAccountId = localStorage.getItem('getcyb_account_id') || '';
    if (!cached) return null;
    if (cached.emailVerified !== true || !activeAccountId || cached.id !== activeAccountId) {
      sessionStorage.removeItem(cachedUserKey);
      return null;
    }
    return cached;
  }
  catch { sessionStorage.removeItem(cachedUserKey); return null; }
}

function cacheUser(user) {
  if (!user?.id || user.emailVerified !== true) return;
  const { id, uid, email, emailVerified, role, paid, trialActive, trialEndsAt } = user;
  sessionStorage.setItem(cachedUserKey, JSON.stringify({ id, uid: uid || id, email, emailVerified, role, paid, trialActive, trialEndsAt }));
}
export const cacheAppUser = cacheUser;

export async function customBackendRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${apiBase}${path}`, {
      ...options,
      credentials: 'include',
      // Keep the browser open long enough for the API's 50s provider deadline,
      // with a small buffer for server response handling.
      signal: options.signal || AbortSignal.timeout(path.includes('/ai/') ? 55000 : 45000),
      headers: { 'Content-Type': 'application/json', ...(getActiveBusinessId() ? { 'x-cyb-business-id': getActiveBusinessId() } : {}), ...(options.headers || {}) },
    });
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') throw new Error('The custom backend took too long to respond. Check your connection and try again.', { cause: error });
    throw new Error(error instanceof Error ? error.message : 'The custom backend could not be reached.', { cause: error });
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) { const message = response.status === 401 ? (path.includes('/ai/') ? 'Your session expired. Sign in again, then retry the prompt shown here.' : 'Your session expired. Sign in again to continue editing.') : result.message || (response.status === 403 ? 'You do not have permission to complete this action.' : 'The request could not be completed.'); const error = new Error(message); error.status = response.status; error.retryAfterSeconds = Number(result.retryAfterSeconds || response.headers.get("retry-after")) || undefined; throw error; }
  return result;
}

export async function clearCustomBackendSession() {
  // The cookie is shared across tabs, but the per-tab sessionStorage cache is not.
  // Always ask the server to revoke the cookie-backed session.
  await customBackendRequest('/auth/logout', { method: 'POST' }).catch(() => {});
  sessionStorage.removeItem('getcyb_session_token');
  sessionStorage.removeItem(cachedUserKey);
}
export async function getAppUser({ allowCache = false } = {}) {
  try {
    const account = await customBackendRequest('/auth/me', { cache: 'no-store' });
    if (!account?.id || account.emailVerified !== true) {
      sessionStorage.removeItem(cachedUserKey);
      // Let the protected route show verification without storing a session.
      return account?.id && account.emailVerified === false
        ? { id: account.id, email: account.email, emailVerified: false } : null;
    }
    account.uid = account.id;
    cacheUser(account);
    return account;
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      const legacyToken = sessionStorage.getItem('getcyb_session_token');
      if (legacyToken) {
        try {
          const account = await customBackendRequest('/auth/migrate-session', { method: 'POST', body: JSON.stringify({ sessionToken: legacyToken }) });
          sessionStorage.removeItem('getcyb_session_token');
          if (!account?.id || account.emailVerified !== true) {
            sessionStorage.removeItem(cachedUserKey);
            return null;
          }
          account.uid = account.id;
          cacheUser(account);
          return account;
        } catch {
          sessionStorage.removeItem('getcyb_session_token');
        }
      }
      sessionStorage.removeItem(cachedUserKey);
      return null;
    }
    return allowCache ? readCachedUser() : null;
  }
}

export function subscribeAppUser(callback, { allowCache = false } = {}) {
  let active = true;
  let revision = 0;
  const refresh = () => {
    const request = ++revision;
    return getAppUser({ allowCache }).then(user => {
      if (active && request === revision) callback(user);
    });
  };
  const refreshAfterAccountChange = () => {
    if (active) callback(undefined);
    refresh();
  };
  const handleStorage = (event) => {
    if (event.key === authSyncKey) refreshAfterAccountChange();
  };
  const handleBroadcast = () => refreshAfterAccountChange();

  window.addEventListener('getcyb-auth-changed', refreshAfterAccountChange);
  window.addEventListener('storage', handleStorage);
  authChannel?.addEventListener('message', handleBroadcast);

  const cachedUser = allowCache && readCachedUser();
  if (cachedUser) callback(cachedUser);
  refresh();

  return () => {
    active = false;
    window.removeEventListener('getcyb-auth-changed', refreshAfterAccountChange);
    window.removeEventListener('storage', handleStorage);
    authChannel?.removeEventListener('message', handleBroadcast);
  };
}

export function notifyAppUserChanged() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('getcyb-auth-changed'));
  try {
    localStorage.setItem(authSyncKey, `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  } catch {
    // BroadcastChannel still synchronizes tabs when storage is unavailable.
  }
  authChannel?.postMessage({ type: 'auth-changed' });
}
