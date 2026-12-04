import { getAuthToken, withPythonApi } from './client';
import { getStoreDb, saveStoreDb, getUserIdFromToken } from '../data/storeService';

export async function fetchUserSupportTickets() {
  return await withPythonApi('/support', { method: 'GET' }, async () => {
    const db = await getStoreDb();
    const userId = getUserIdFromToken(getAuthToken());
    const user = db.users.find((u) => Number(u.id) === Number(userId));
    if (!user) throw new Error('Authentication required.');
    const list = (db.support_tickets || []).filter(
      (t) =>
        Number(t.user_id) === Number(user.id) ||
        (t.email && t.email.toLowerCase() === user.email.toLowerCase())
    );
    return { data: list };
  });
}

export async function createSupportTicketApi(ticketData) {
  return await withPythonApi(
    '/support',
    { method: 'POST', body: JSON.stringify(ticketData) },
    async () => {
      const db = await getStoreDb();
      const userId = getUserIdFromToken(getAuthToken());
      const user = db.users.find((u) => Number(u.id) === Number(userId));
      if (!user) throw new Error('Authentication required.');
      const tickets = db.support_tickets || [];
      const nextId = tickets.reduce((m, t) => Math.max(m, Number(t.id) || 0), 5000) + 1;
      const now = new Date().toISOString();
      const newTicket = {
        id: nextId,
        ticket_number: `SUP-${Math.floor(1000 + Math.random() * 9000)}`,
        user_id: user.id,
        user_name: user.name,
        email: user.email,
        subject: ticketData.subject,
        category: ticketData.category || 'General',
        priority: ticketData.priority || 'medium',
        status: 'open',
        message: ticketData.message,
        admin_reply: '',
        created_at: now,
        updated_at: now,
      };
      db.support_tickets = [newTicket, ...tickets];
      await saveStoreDb(db);
      return { data: newTicket };
    }
  );
}

export async function fetchAdminSupportTickets() {
  return await withPythonApi('/admin/support', { method: 'GET' }, async () => {
    const db = await getStoreDb();
    return { data: db.support_tickets || [] };
  });
}

export async function updateAdminSupportTicket(id, updates) {
  return await withPythonApi(
    `/admin/support/${id}`,
    { method: 'PATCH', body: JSON.stringify(updates) },
    async () => {
      const db = await getStoreDb();
      const tickets = db.support_tickets || [];
      const target = tickets.find((t) => Number(t.id) === Number(id));
      if (!target) throw new Error('Ticket not found.');
      if (updates.status !== undefined) target.status = updates.status;
      if (updates.admin_reply !== undefined) target.admin_reply = updates.admin_reply;
      target.updated_at = new Date().toISOString();
      await saveStoreDb(db);
      return { data: target };
    }
  );
}
