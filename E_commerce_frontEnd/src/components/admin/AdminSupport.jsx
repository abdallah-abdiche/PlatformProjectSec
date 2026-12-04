import { useState, useEffect } from 'react';
import { fetchAdminSupportTickets, updateAdminSupportTicket } from '../../api/support';

const STATUS_BADGE = {
  open: 'badge-pending',
  in_progress: 'badge-processing',
  resolved: 'badge-delivered',
};

function AdminSupport() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [nextStatus, setNextStatus] = useState('in_progress');
  const [saving, setSaving] = useState(false);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminSupportTickets();
      setTickets(res.data || res || []);
    } catch (err) {
      console.error('Error fetching support tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const openTicketModal = (ticket) => {
    setSelectedTicket(ticket);
    setReplyText(ticket.admin_reply || '');
    setNextStatus(ticket.status || 'in_progress');
  };

  const handleSaveReply = async (e) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setSaving(true);
    try {
      const res = await updateAdminSupportTicket(selectedTicket.id, {
        status: nextStatus,
        admin_reply: replyText,
      });
      const updated = res.data || res;
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelectedTicket(null);
    } catch (err) {
      console.error('Error updating ticket:', err);
    } finally {
      setSaving(false);
    }
  };

  const filtered = statusFilter === 'all'
    ? tickets
    : tickets.filter((t) => t.status === statusFilter);

  const openCount = tickets.filter((t) => t.status === 'open').length;
  const inProgressCount = tickets.filter((t) => t.status === 'in_progress').length;
  const resolvedCount = tickets.filter((t) => t.status === 'resolved').length;

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-tertiary)' }}>
        <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '2rem', marginBottom: '12px' }}></i>
        <p>Loading support tickets...</p>
      </div>
    );
  }

  return (
    <div>
      {/* KPI Summary Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Total Tickets</span>
            <span className="stat-value">{tickets.length}</span>
          </div>
          <div className="stat-icon">
            <i className="fa-solid fa-headset"></i>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Open</span>
            <span className="stat-value">{openCount}</span>
          </div>
          <div className="stat-icon">
            <i className="fa-solid fa-envelope-open"></i>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">In Progress</span>
            <span className="stat-value">{inProgressCount}</span>
          </div>
          <div className="stat-icon">
            <i className="fa-solid fa-spinner"></i>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Resolved</span>
            <span className="stat-value">{resolvedCount}</span>
          </div>
          <div className="stat-icon">
            <i className="fa-solid fa-circle-check"></i>
          </div>
        </div>
      </div>

      {/* Support Queue Table */}
      <div className="admin-card">
        <div className="admin-card-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <h2 className="admin-card-title">Support Queue ({filtered.length})</h2>
          <div className="admin-nav-tabs">
            {['all', 'open', 'in_progress', 'resolved'].map((st) => (
              <button
                key={st}
                className={`admin-tab-btn ${statusFilter === st ? 'active' : ''}`}
                onClick={() => setStatusFilter(st)}
                style={{ textTransform: 'capitalize' }}
              >
                {st === 'all' ? 'All' : st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Customer</th>
                <th>Subject</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ticket) => (
                <tr key={ticket.id}>
                  <td style={{ fontWeight: '600' }}>{ticket.ticket_number}</td>
                  <td>
                    <div style={{ fontWeight: '500' }}>{ticket.user_name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>{ticket.email}</div>
                  </td>
                  <td>{ticket.subject}</td>
                  <td>{ticket.category}</td>
                  <td style={{ textTransform: 'capitalize' }}>{ticket.priority}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[ticket.status] || 'badge-pending'}`}>
                      {ticket.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td>
                    <button
                      className="admin-btn-outline"
                      onClick={() => openTicketModal(ticket)}
                    >
                      <i className="fa-solid fa-reply"></i> Respond
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '24px', color: 'var(--text-tertiary)' }}>
                    No support tickets match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reply Modal */}
      {selectedTicket && (
        <div className="modal-backdrop" onClick={() => setSelectedTicket(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '560px' }}>
            <button className="modal-close-btn" onClick={() => setSelectedTicket(null)}>
              <i className="fa-solid fa-xmark"></i>
            </button>

            <div className="modal-header">
              <h2 className="modal-title">{selectedTicket.ticket_number} — {selectedTicket.subject}</h2>
            </div>

            <div style={{ padding: '14px 16px', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-sm)', marginBottom: '20px', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              <div style={{ marginBottom: '6px' }}>
                <strong style={{ color: 'var(--text-primary)' }}>From:</strong> {selectedTicket.user_name} ({selectedTicket.email})
              </div>
              <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{selectedTicket.message}</p>
            </div>

            <form onSubmit={handleSaveReply} className="modal-form">
              <div className="form-group">
                <label>Status</label>
                <select
                  className="status-select"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  style={{ width: '100%' }}
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              <div className="form-group">
                <label>Admin Reply</label>
                <textarea
                  rows="4"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a helpful response to the customer..."
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', fontFamily: 'inherit' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" className="admin-btn-outline" onClick={() => setSelectedTicket(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Reply'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminSupport;
