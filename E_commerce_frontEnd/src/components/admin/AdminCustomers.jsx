import { useState, useEffect } from 'react';
import { fetchAdminCustomers, toggleAdminCustomerStatus } from '../../api/admin';
import { useAuth } from '../../context/AuthContext';

function AdminCustomers() {
  const { user: currentUser } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchAdminCustomers()
      .then((res) => {
        if (!cancelled) setCustomers(res.data || res || []);
      })
      .catch((err) => console.error('Error fetching admin customers:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleStatus = async (userId) => {
    try {
      const res = await toggleAdminCustomerStatus(userId);
      const updated = res.user || res.data || res;
      setCustomers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, is_active: updated.is_active } : u))
      );
    } catch (err) {
      alert(err.message || 'Failed to update user status.');
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.name?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="admin-card">
        <div className="admin-card-header">
          <h2 className="admin-card-title">Registered Accounts ({filteredCustomers.length})</h2>
          <div className="search-box" style={{ maxWidth: '280px' }}>
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="Search user or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
              style={{ padding: '8px 12px 8px 36px', fontSize: '0.85rem' }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)' }}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '1.5rem', marginBottom: '8px' }}></i>
            <p>Loading customer directory...</p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Orders</th>
                  <th>Total Spent</th>
                  <th>Registered</th>
                  <th>Account Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.length > 0 ? (
                  filteredCustomers.map((cust) => {
                    const rolesList = Array.isArray(cust.roles)
                      ? cust.roles.map((r) => (typeof r === 'string' ? r : r.name)).join(', ')
                      : 'customer';
                    const isSelf = Number(currentUser?.id) === Number(cust.id);

                    return (
                      <tr key={cust.id}>
                        <td style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div className="admin-avatar" style={{ width: '30px', height: '30px', fontSize: '0.8rem' }}>
                            {cust.name ? cust.name.charAt(0).toUpperCase() : 'U'}
                          </div>
                          <span>
                            {cust.name}
                            {isSelf && (
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-tertiary)', marginLeft: '6px' }}>
                                (You)
                              </span>
                            )}
                          </span>
                        </td>
                        <td>{cust.email}</td>
                        <td>
                          <span style={{ textTransform: 'capitalize', fontSize: '0.82rem', fontWeight: '500' }}>
                            {rolesList || 'customer'}
                          </span>
                        </td>
                        <td>{cust.orders_count ?? 0}</td>
                        <td style={{ fontWeight: '600' }}>${(cust.total_spent ?? 0).toFixed(2)}</td>
                        <td style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>
                          {new Date(cust.created_at).toLocaleDateString()}
                        </td>
                        <td>
                          <span className={`badge ${cust.is_active ? 'badge-active' : 'badge-inactive'}`}>
                            {cust.is_active ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => handleToggleStatus(cust.id)}
                            disabled={isSelf}
                            title={isSelf ? 'Cannot disable your own active admin account' : ''}
                            style={{
                              background: 'none',
                              border: '1px solid var(--border-color)',
                              borderRadius: 'var(--border-radius-sm)',
                              padding: '4px 10px',
                              fontSize: '0.78rem',
                              cursor: isSelf ? 'not-allowed' : 'pointer',
                              opacity: isSelf ? 0.5 : 1,
                              color: cust.is_active ? '#ef4444' : '#10b981',
                            }}
                          >
                            {cust.is_active ? 'Disable' : 'Enable'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '24px' }}>
                      No customers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminCustomers;
