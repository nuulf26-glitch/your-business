import { cacheAppUser, clearCustomBackendSession, customBackendRequest, notifyAppUserChanged } from './customBackendSession';

function acceptSession(user) {
  if (!user?.id) throw new Error('Missing account details');
  if (user.emailVerified !== true) return user;
  localStorage.setItem('getcyb_account_id', user.id);
  cacheAppUser(user);
  notifyAppUserChanged();
  return user;
}

export async function register(email, password, profile = {}) {
  return acceptSession(await customBackendRequest('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, ...profile }),
  }));
}

export async function login(email, password) {
  const account = await customBackendRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  });
  if (account.emailVerified !== true) return acceptSession(account);
  // Only cache the identity proven by the browser's HttpOnly session cookie.
  const session = await customBackendRequest('/auth/me', { cache: 'no-store' });
  if (session.id !== account.id || session.emailVerified !== true) {
    throw new Error('Could not confirm this account session.');
  }
  return acceptSession(session);
}

export async function googleSignIn(idToken, acceptedTerms = false) {
  return acceptSession(await customBackendRequest('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ idToken, acceptedTerms }),
  }));
}

export async function logout() {
  await clearCustomBackendSession();
  localStorage.removeItem('getcyb_account_id');
  notifyAppUserChanged();
}
