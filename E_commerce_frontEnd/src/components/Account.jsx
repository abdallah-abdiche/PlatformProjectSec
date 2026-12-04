import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  updateProfileApi,
  changePasswordApi,
  fetchUserOrders,
  cancelUserOrderApi,
  fetchUserAddresses,
  createUserAddressApi,
  deleteUserAddressApi,
} from '../api/user';
import { fetchUserSupportTickets, createSupportTicketApi } from '../api/support';
import Footer from './Footer';
import '../css/Account.css';
import '../css/AjouterProduct1.css';
import '../css/Admin.css';

function Account() {
  const { user, loading: authLoading, openAuthModal, logout, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile'); // profile | security | orders | addresses

  // Profile Form State (null = use user's current values until edited)
  const [profileEdits, setProfileEdits] = useState({});
  const profileName = profileEdits.name !== undefined ? profileEdits.name : (user?.name || '');
  const profileEmail = profileEdits.email !== undefined ? profileEdits.email : (user?.email || '');
  const profilePhone = profileEdits.phone !== undefined ? profileEdits.phone : (user?.phone || '');
  const [profileMsg, setProfileMsg] = useState({ text: '', type: '' });
  const [profileSaving, setProfileSaving] = useState(false);

  // Security Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [securityMsg, setSecurityMsg] = useState({ text: '', type: '' });
  const [securitySaving, setSecuritySaving] = useState(false);

  // Orders State
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Address State
  const [addresses, setAddresses] = useState([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    first_name: '',
    last_name: '',
    phone: '',
    line1: '',
    city: '',
    postal_code: '',
    country: 'US',
  });

  // Support Tickets State
  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    subject: '',
    category: 'General',
    priority: 'medium',
    message: '',
  });
  const [ticketMsg, setTicketMsg] = useState({ text: '', type: '' });
  const [ticketSaving, setTicketSaving] = useState(false);

  const loadOrders = async () => {
    setOrdersLoading(true);
    try {
      const res = await fetchUserOrders();
      const raw = res.data || res || [];
      setOrders(raw);
    } catch (err) {
      console.error('Error fetching user orders:', err);
    } finally {
      setOrdersLoading(false);
    }
  };

  const loadAddresses = async () => {
    setAddressLoading(true);
    try {
      const res = await fetchUserAddresses();
      const raw = res.data || res || [];
      setAddresses(raw);
    } catch (err) {
      console.error('Error fetching user addresses:', err);
    } finally {
      setAddressLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    if (user && activeTab === 'orders') {
      fetchUserOrders()
        .then((res) => {
          if (!cancelled) setOrders(res.data || res || []);
        })
        .catch((err) => console.error('Error fetching user orders:', err))
        .finally(() => {
          if (!cancelled) setOrdersLoading(false);
        });
    } else if (user && activeTab === 'addresses') {
      fetchUserAddresses()
        .then((res) => {
          if (!cancelled) setAddresses(res.data || res || []);
        })
        .catch((err) => console.error('Error fetching user addresses:', err))
        .finally(() => {
          if (!cancelled) setAddressLoading(false);
        });
    } else if (user && activeTab === 'support') {
      setTicketsLoading(true);
      fetchUserSupportTickets()
        .then((res) => {
          if (!cancelled) setTickets(res.data || res || []);
        })
        .catch((err) => console.error('Error fetching support tickets:', err))
        .finally(() => {
          if (!cancelled) setTicketsLoading(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [user, activeTab]);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    setTicketSaving(true);
    setTicketMsg({ text: '', type: '' });
    try {
      const res = await createSupportTicketApi(ticketForm);
      const created = res.data || res;
      setTickets((prev) => [created, ...prev]);
      setTicketForm({ subject: '', category: 'General', priority: 'medium', message: '' });
      setTicketMsg({ text: 'Support ticket submitted successfully!', type: 'success' });
    } catch (err) {
      setTicketMsg({ text: err.message || 'Failed to submit ticket.', type: 'error' });
    } finally {
      setTicketSaving(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg({ text: '', type: '' });

    try {
      await updateProfileApi({
        name: profileName,
        email: profileEmail,
        phone: profilePhone,
      });
      await refreshUser();
      setProfileEdits({});
      setProfileMsg({ text: 'Profile updated successfully!', type: 'success' });
    } catch (err) {
      setProfileMsg({ text: err.message || 'Failed to update profile.', type: 'error' });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSecurityMsg({ text: '', type: '' });

    if (newPassword !== confirmPassword) {
      setSecurityMsg({ text: 'New passwords do not match.', type: 'error' });
      return;
    }

    setSecuritySaving(true);

    try {
      await changePasswordApi({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setSecurityMsg({ text: 'Password changed successfully! Please sign in again.', type: 'success' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        logout();
      }, 2000);
    } catch (err) {
      setSecurityMsg({ text: err.message || 'Failed to change password.', type: 'error' });
    } finally {
      setSecuritySaving(false);
    }
  };

  const handleCancelOrder = async (orderNumber) => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await cancelUserOrderApi(orderNumber);
      loadOrders();
    } catch (err) {
      alert(err.message || 'Order cancellation failed.');
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      await createUserAddressApi(newAddress);
      setShowAddressForm(false);
      setNewAddress({
        label: 'Home',
        first_name: '',
        last_name: '',
        phone: '',
        line1: '',
        city: '',
        postal_code: '',
        country: 'US',
      });
      loadAddresses();
    } catch (err) {
      alert(err.message || 'Failed to save address.');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await deleteUserAddressApi(id);
      loadAddresses();
    } catch (err) {
      alert(err.message || 'Failed to delete address.');
    }
  };

  if (authLoading) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '2rem' }}></i>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="account-wrapper">
        <div className="notfound-wrapper">
          <div className="notfound-content animate-slide-up">
            <span className="notfound-tag">Account Portal</span>
            <h1 className="notfound-code" style={{ fontSize: '3.5rem' }}>
              <i className="fa-regular fa-user"></i>
            </h1>
            <div className="notfound-divider"></div>
            <h2 className="notfound-title">Sign In Required</h2>
            <p className="notfound-subtitle">
              Please sign in to manage your profile, view order history, and update saved addresses.
            </p>
            <div className="notfound-actions">
              <button onClick={() => openAuthModal('login')} className="notfound-btn-primary">
                Sign In <i className="fa-solid fa-right-to-bracket"></i>
              </button>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="account-wrapper">
      <div className="account-container animate-slide-up">
        <div className="account-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 className="account-title">My Account</h1>
            <p className="account-subtitle">Manage your personal settings, password, orders, addresses, and support.</p>
          </div>
          <Link to="/" className="user-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
            <i className="fa-solid fa-arrow-left"></i> Exit Dashboard
          </Link>
        </div>

        <div className="account-layout">
          {/* Account Nav */}
          <div className="account-nav">
            <button
              className={`account-nav-btn ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <i className="fa-regular fa-id-card"></i> Personal Info
            </button>

            <button
              className={`account-nav-btn ${activeTab === 'security' ? 'active' : ''}`}
              onClick={() => setActiveTab('security')}
            >
              <i className="fa-solid fa-key"></i> Password & Security
            </button>

            <button
              className={`account-nav-btn ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <i className="fa-solid fa-box-archive"></i> Order History
            </button>

            <button
              className={`account-nav-btn ${activeTab === 'addresses' ? 'active' : ''}`}
              onClick={() => setActiveTab('addresses')}
            >
              <i className="fa-solid fa-location-dot"></i> Saved Addresses
            </button>

            <button
              className={`account-nav-btn ${activeTab === 'support' ? 'active' : ''}`}
              onClick={() => setActiveTab('support')}
            >
              <i className="fa-solid fa-headset"></i> Support
            </button>

            <Link
              to="/"
              className="account-nav-btn"
              style={{ textDecoration: 'none', marginTop: '8px', borderTop: '1px solid var(--border-color, #e5e7eb)', paddingTop: '14px' }}
            >
              <i className="fa-solid fa-right-from-bracket"></i> Exit Dashboard
            </Link>
          </div>

          {/* Account Content */}
          <div className="account-content-card">
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div>
                <h2 className="account-card-title">Personal Profile Information</h2>
                {profileMsg.text && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 'var(--border-radius-sm)',
                      marginBottom: '16px',
                      fontSize: '0.85rem',
                      backgroundColor: profileMsg.type === 'success' ? '#d1fae5' : '#fee2e2',
                      color: profileMsg.type === 'success' ? '#059669' : '#dc2626',
                    }}
                  >
                    {profileMsg.text}
                  </div>
                )}
                <form className="account-form" onSubmit={handleUpdateProfile}>
                  <div className="form-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileEdits((prev) => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      value={profileEmail}
                      onChange={(e) => setProfileEdits((prev) => ({ ...prev, email: e.target.value }))}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfileEdits((prev) => ({ ...prev, phone: e.target.value }))}
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>

                  <button type="submit" className="add-product-submit" disabled={profileSaving} style={{ width: 'auto', padding: '12px 28px' }}>
                    {profileSaving ? <i className="fa-solid fa-spinner fa-spin" /> : 'Save Profile Changes'}
                  </button>
                </form>
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div>
                <h2 className="account-card-title">Change Password</h2>
                {securityMsg.text && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 'var(--border-radius-sm)',
                      marginBottom: '16px',
                      fontSize: '0.85rem',
                      backgroundColor: securityMsg.type === 'success' ? '#d1fae5' : '#fee2e2',
                      color: securityMsg.type === 'success' ? '#059669' : '#dc2626',
                    }}
                  >
                    {securityMsg.text}
                  </div>
                )}
                <form className="account-form" onSubmit={handleChangePassword}>
                  <div className="form-group">
                    <label>Current Password</label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>New Password</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Confirm New Password</label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>

                  <button type="submit" className="add-product-submit" disabled={securitySaving} style={{ width: 'auto', padding: '12px 28px' }}>
                    {securitySaving ? <i className="fa-solid fa-spinner fa-spin" /> : 'Update Password'}
                  </button>
                </form>
              </div>
            )}

            {/* Orders Tab */}
            {activeTab === 'orders' && (
              <div>
                <h2 className="account-card-title">Your Order History ({orders.length})</h2>
                {ordersLoading ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)' }}>
                    <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '1.5rem', marginBottom: '8px' }}></i>
                    <p>Loading your orders...</p>
                  </div>
                ) : orders.length > 0 ? (
                  <div className="admin-table-wrapper">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Order #</th>
                          <th>Items</th>
                          <th>Grand Total</th>
                          <th>Status</th>
                          <th>Date</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((ord) => (
                          <tr key={ord.id}>
                            <td style={{ fontWeight: '600' }}>#{ord.order_number}</td>
                            <td>{ord.items ? ord.items.length : 1} item(s)</td>
                            <td style={{ fontWeight: '700' }}>${parseFloat(ord.grand_total).toFixed(2)}</td>
                            <td>
                              <span className={`badge badge-${ord.status}`}>{ord.status}</span>
                            </td>
                            <td style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>
                              {new Date(ord.created_at).toLocaleDateString()}
                            </td>
                            <td>
                              {(ord.status === 'pending' || ord.status === 'processing') && (
                                <button
                                  onClick={() => handleCancelOrder(ord.order_number)}
                                  style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.82rem', fontWeight: '500' }}
                                >
                                  Cancel Order
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)' }}>
                    <i className="fa-solid fa-box-open" style={{ fontSize: '2.5rem', opacity: 0.4, marginBottom: '12px' }}></i>
                    <p>You haven't placed any orders yet.</p>
                  </div>
                )}
              </div>
            )}

            {/* Addresses Tab */}
            {activeTab === 'addresses' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                  <h2 className="account-card-title" style={{ marginBottom: 0, border: 'none' }}>Saved Shipping Addresses</h2>
                  <button className="btn-primary" onClick={() => setShowAddressForm(!showAddressForm)} style={{ padding: '8px 16px', fontSize: '0.82rem' }}>
                    <i className="fa-solid fa-plus"></i> Add Address
                  </button>
                </div>

                {showAddressForm && (
                  <form className="account-form" onSubmit={handleAddAddress} style={{ marginBottom: '32px', padding: '20px', backgroundColor: 'var(--bg-primary)', borderRadius: 'var(--border-radius-sm)' }}>
                    <div className="form-row">
                      <div className="form-group">
                        <label>First Name</label>
                        <input
                          type="text"
                          value={newAddress.first_name}
                          onChange={(e) => setNewAddress({ ...newAddress, first_name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Last Name</label>
                        <input
                          type="text"
                          value={newAddress.last_name}
                          onChange={(e) => setNewAddress({ ...newAddress, last_name: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Address Line 1</label>
                      <input
                        type="text"
                        value={newAddress.line1}
                        onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>City</label>
                        <input
                          type="text"
                          value={newAddress.city}
                          onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Postal Code</label>
                        <input
                          type="text"
                          value={newAddress.postal_code}
                          onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <button type="submit" className="add-product-submit" style={{ width: 'auto', padding: '10px 24px' }}>
                      Save Address
                    </button>
                  </form>
                )}

                {addressLoading ? (
                  <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)' }}>
                    <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '1.5rem' }}></i>
                  </div>
                ) : addresses.length > 0 ? (
                  <div className="address-grid">
                    {addresses.map((addr) => (
                      <div key={addr.id} className={`address-card ${addr.is_default ? 'default' : ''}`}>
                        {addr.is_default && <span className="address-tag">Default</span>}
                        <strong style={{ fontSize: '0.95rem' }}>{addr.first_name} {addr.last_name}</strong>
                        <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                          {addr.line1}<br />
                          {addr.city}, {addr.postal_code}<br />
                          {addr.country}
                        </div>
                        <div className="address-actions">
                          <button
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="address-action-btn"
                            style={{ color: '#ef4444' }}
                          >
                            <i className="fa-solid fa-trash"></i> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem' }}>
                    No saved addresses found. Add a shipping address for faster checkout.
                  </p>
                )}
              </div>
            )}

            {/* Support Tab */}
            {activeTab === 'support' && (
              <div>
                <h2 className="account-card-title">Customer Support</h2>
                {ticketMsg.text && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: 'var(--border-radius-sm)',
                      marginBottom: '16px',
                      fontSize: '0.85rem',
                      backgroundColor: ticketMsg.type === 'success' ? '#d1fae5' : '#fee2e2',
                      color: ticketMsg.type === 'success' ? '#059669' : '#dc2626',
                    }}
                  >
                    {ticketMsg.text}
                  </div>
                )}

                <form className="account-form" onSubmit={handleCreateTicket} style={{ marginBottom: '32px' }}>
                  <div className="form-group">
                    <label>Subject</label>
                    <input
                      type="text"
                      placeholder="Brief summary of your issue"
                      value={ticketForm.subject}
                      onChange={(e) => setTicketForm((p) => ({ ...p, subject: e.target.value }))}
                      required
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group">
                      <label>Category</label>
                      <select
                        value={ticketForm.category}
                        onChange={(e) => setTicketForm((p) => ({ ...p, category: e.target.value }))}
                        className="status-select"
                        style={{ width: '100%' }}
                      >
                        <option value="General">General</option>
                        <option value="Order & Shipping">Order & Shipping</option>
                        <option value="Product Inquiry">Product Inquiry</option>
                        <option value="Returns & Refunds">Returns & Refunds</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Priority</label>
                      <select
                        value={ticketForm.priority}
                        onChange={(e) => setTicketForm((p) => ({ ...p, priority: e.target.value }))}
                        className="status-select"
                        style={{ width: '100%' }}
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Message</label>
                    <textarea
                      rows="3"
                      placeholder="Describe how our support team can help..."
                      value={ticketForm.message}
                      onChange={(e) => setTicketForm((p) => ({ ...p, message: e.target.value }))}
                      required
                      style={{ width: '100%', padding: '10px 12px', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', fontFamily: 'inherit' }}
                    />
                  </div>

                  <button type="submit" className="add-product-submit" disabled={ticketSaving} style={{ width: 'auto', padding: '12px 28px', alignSelf: 'flex-start' }}>
                    {ticketSaving ? <i className="fa-solid fa-spinner fa-spin" /> : 'Submit Support Ticket'}
                  </button>
                </form>

                <h3 className="account-card-title" style={{ fontSize: '1.05rem', marginBottom: '16px' }}>
                  My Support Tickets ({tickets.length})
                </h3>
                {ticketsLoading ? (
                  <div style={{ textAlign: 'center', padding: '30px 0', color: 'var(--text-tertiary)' }}>
                    <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '1.4rem' }}></i>
                  </div>
                ) : tickets.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {tickets.map((t) => {
                      const badgeCls =
                        t.status === 'resolved'
                          ? 'badge-delivered'
                          : t.status === 'in_progress'
                            ? 'badge-processing'
                            : 'badge-pending';
                      return (
                        <div key={t.id} className="address-card" style={{ gap: '10px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                            <div>
                              <strong style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                                {t.ticket_number} — {t.subject}
                              </strong>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: '4px' }}>
                                {t.category} • Priority: {t.priority} • {new Date(t.created_at).toLocaleDateString()}
                              </div>
                            </div>
                            <span className={`badge ${badgeCls}`}>
                              {t.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: 0 }}>
                            {t.message}
                          </p>
                          {t.admin_reply && (
                            <div style={{ padding: '10px 12px', backgroundColor: 'var(--bg-secondary)', borderLeft: '3px solid var(--accent)', borderRadius: 'var(--border-radius-sm)', fontSize: '0.85rem', color: 'var(--text-primary)' }}>
                              <strong>Support Reply:</strong> {t.admin_reply}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-tertiary)', fontSize: '0.9rem' }}>
                    You have not submitted any support tickets yet.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default Account;
