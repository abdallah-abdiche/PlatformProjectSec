import { getAuthToken, withPythonApi } from './client';
import {
  getStoreDb,
  saveStoreDb,
  createAuthTokenForUser,
  getUserIdFromToken,
  revokeAuthToken,
  sanitizeUser,
} from '../data/storeService';

export async function loginApi(email, password) {
  return await withPythonApi(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    async () => {
      const db = await getStoreDb();
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const user = db.users.find(
        (u) => String(u.email || '').toLowerCase() === normalizedEmail && u.password === password
      );
      if (!user) {
        const err = new Error('Invalid email or password.');
        err.status = 401;
        throw err;
      }
      if (user.is_active === false) {
        const err = new Error('This account has been deactivated.');
        err.status = 403;
        throw err;
      }
      const token = createAuthTokenForUser(user.id);
      return { token, user: sanitizeUser(user) };
    }
  );
}

export async function registerApi(name, email, password, password_confirmation) {
  return await withPythonApi(
    '/auth/register',
    {
      method: 'POST',
      body: JSON.stringify({ name, email, password, password_confirmation }),
    },
    async () => {
      if (password_confirmation !== undefined && password !== password_confirmation) {
        const err = new Error('Password confirmation does not match.');
        err.status = 422;
        throw err;
      }
      const db = await getStoreDb();
      const normalizedEmail = String(email || '').trim().toLowerCase();
      if (db.users.some((u) => String(u.email || '').toLowerCase() === normalizedEmail)) {
        const err = new Error('An account with this email already exists.');
        err.status = 422;
        throw err;
      }
      const maxId = db.users.reduce((m, u) => Math.max(m, Number(u.id) || 0), 0);
      const newUser = {
        id: maxId + 1,
        name: String(name || '').trim() || 'Customer',
        email: normalizedEmail,
        password,
        phone: '',
        roles: ['customer'],
        is_active: true,
        created_at: new Date().toISOString(),
        addresses: [],
      };
      db.users.push(newUser);
      await saveStoreDb(db);
      const token = createAuthTokenForUser(newUser.id);
      return { token, user: sanitizeUser(newUser) };
    }
  );
}

export async function fetchMeApi() {
  return await withPythonApi('/auth/me', { method: 'GET' }, async () => {
    const token = getAuthToken();
    const userId = getUserIdFromToken(token);
    if (!userId) {
      const err = new Error('Unauthenticated');
      err.status = 401;
      throw err;
    }
    const db = await getStoreDb();
    const user = db.users.find((u) => Number(u.id) === Number(userId));
    if (!user) {
      const err = new Error('User not found');
      err.status = 401;
      throw err;
    }
    return { user: sanitizeUser(user) };
  });
}

export async function logoutApi() {
  return await withPythonApi('/auth/logout', { method: 'POST' }, async () => {
    revokeAuthToken(getAuthToken());
    return { success: true };
  });
}
