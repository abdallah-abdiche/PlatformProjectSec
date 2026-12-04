import {
  getStoreDb,
  saveStoreDb,
  getUserIdFromToken,
  sanitizeUser,
} from '../data/storeService';
import { getAuthToken, withPythonApi } from './client';

async function requireCurrentUser(db) {
  const userId = getUserIdFromToken(getAuthToken());
  if (!userId) throw new Error('Authentication required.');
  const user = db.users.find((u) => Number(u.id) === Number(userId));
  if (!user) throw new Error('User not found.');
  return user;
}

export async function updateProfileApi(profileData) {
  return await withPythonApi(
    '/auth/me',
    { method: 'PATCH', body: JSON.stringify(profileData) },
    async () => {
      const db = await getStoreDb();
      const user = await requireCurrentUser(db);

      if (profileData.name !== undefined) user.name = profileData.name;
      if (profileData.email !== undefined) user.email = profileData.email;
      if (profileData.phone !== undefined) user.phone = profileData.phone;

      await saveStoreDb(db);
      return { user: sanitizeUser(user) };
    }
  );
}

export async function changePasswordApi(passwordData) {
  return await withPythonApi(
    '/auth/me/change-password',
    { method: 'POST', body: JSON.stringify(passwordData) },
    async () => {
      const db = await getStoreDb();
      const user = await requireCurrentUser(db);

      if (user.password !== passwordData.current_password) {
        throw new Error('Current password is incorrect.');
      }

      user.password = passwordData.password;
      await saveStoreDb(db);
      return { success: true };
    }
  );
}

export async function fetchUserOrders() {
  return await withPythonApi('/orders', { method: 'GET' }, async () => {
    const db = await getStoreDb();
    const user = await requireCurrentUser(db);

    const orders = db.orders
      .filter(
        (o) =>
          Number(o.user_id) === Number(user.id) ||
          (o.email && o.email.toLowerCase() === user.email.toLowerCase())
      )
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    return { data: orders };
  });
}

export async function cancelUserOrderApi(orderNumber) {
  return await withPythonApi(
    `/orders/${orderNumber}/cancel`,
    { method: 'POST' },
    async () => {
      const db = await getStoreDb();
      const user = await requireCurrentUser(db);

      const order = db.orders.find(
        (o) =>
          o.order_number === orderNumber &&
          (Number(o.user_id) === Number(user.id) ||
            (o.email && o.email.toLowerCase() === user.email.toLowerCase()))
      );

      if (!order) throw new Error('Order not found.');
      if (order.status !== 'pending' && order.status !== 'processing') {
        throw new Error('Only pending or processing orders can be cancelled.');
      }

      order.status = 'cancelled';
      await saveStoreDb(db);
      return { order };
    }
  );
}

export async function fetchUserAddresses() {
  return await withPythonApi('/addresses', { method: 'GET' }, async () => {
    const db = await getStoreDb();
    const user = await requireCurrentUser(db);
    return { data: user.addresses || [] };
  });
}

export async function createUserAddressApi(addressData) {
  return await withPythonApi(
    '/addresses',
    { method: 'POST', body: JSON.stringify(addressData) },
    async () => {
      const db = await getStoreDb();
      const user = await requireCurrentUser(db);
      if (!Array.isArray(user.addresses)) user.addresses = [];

      const nextId =
        user.addresses.reduce((max, a) => Math.max(max, Number(a.id) || 0), 0) + 1;
      const newAddr = {
        id: nextId,
        ...addressData,
        is_default: user.addresses.length === 0,
      };
      user.addresses.push(newAddr);
      await saveStoreDb(db);
      return { data: newAddr };
    }
  );
}

export async function updateUserAddressApi(id, addressData) {
  return await withPythonApi(
    `/addresses/${id}`,
    { method: 'PATCH', body: JSON.stringify(addressData) },
    async () => {
      const db = await getStoreDb();
      const user = await requireCurrentUser(db);
      user.addresses = (user.addresses || []).map((a) =>
        Number(a.id) === Number(id) ? { ...a, ...addressData } : a
      );
      await saveStoreDb(db);
      return { success: true };
    }
  );
}

export async function deleteUserAddressApi(id) {
  return await withPythonApi(
    `/addresses/${id}`,
    { method: 'DELETE' },
    async () => {
      const db = await getStoreDb();
      const user = await requireCurrentUser(db);
      user.addresses = (user.addresses || []).filter((a) => Number(a.id) !== Number(id));
      await saveStoreDb(db);
      return { success: true };
    }
  );
}
