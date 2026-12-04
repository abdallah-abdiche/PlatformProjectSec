import { useState, useEffect } from 'react';
import {
  fetchAdminOrders,
  updateAdminOrderStatus,
  fetchAdminOrderDetails,
} from '../../api/admin';

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const params = statusFilter ? { status: statusFilter } : {};
    fetchAdminOrders(params)
      .then((res) => {
        if (!cancelled) setOrders(res.data || res || []);
      })
      .catch((err) => console.error('Error fetching admin orders:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [statusFilter]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateAdminOrderStatus(orderId, { status: newStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder((prev) => ({ ...prev, status: newStatus }));
      }
    } catch (err) {
      alert(err.message || 'Failed to update order status.');
    }
  };

  const handlePaymentStatusChange = async (orderId, newPaymentStatus) => {
    try {
      await updateAdminOrderStatus(orderId, { payment_status: newPaymentStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, payment_status: newPaymentStatus } : o))
      );
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder((prev) => ({ ...prev, payment_status: newPaymentStatus }));
      }
    } catch (err) {
      alert(err.message || 'Failed to update payment status.');
    }
  };

  const handleViewOrder = async (orderId) => {
    try {
      const res = await fetchAdminOrderDetails(orderId);
      setSelectedOrder(res.data || res);
    } catch {
      alert('Could not fetch order details.');
    }
  };

  const filteredOrders = orders.filter((ord) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const customerName = `${ord.user?.name || ''} ${ord.shipping_first_name || ''} ${ord.shipping_last_name || ''}`.toLowerCase();
    return (
      String(ord.order_number || '').toLowerCase().includes(q) ||
      customerName.includes(q) ||
      String(ord.email || ord.user?.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="admin-card">
        <div className="admin-card-header">
          <h2 className="admin-card-title">Customer Orders ({filteredOrders.length})</h2>
          <div className="admin-toolbar">
            <div className="search-box" style={{ maxWidth: '220px' }}>
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                placeholder="Search order # or customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="search-input"
                style={{ padding: '8px 12px 8px 34px', fontSize: '0.84rem' }}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="status-select"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)' }}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '1.5rem', marginBottom: '8px' }}></i>
            <p>Loading orders...</p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total Amount</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length > 0 ? (
                  filteredOrders.map((ord) => (
                    <tr key={ord.id}>
                      <td style={{ fontWeight: '600' }}>#{ord.order_number}</td>
                      <td>
                        <div style={{ fontWeight: '600' }}>
                          {ord.user?.name ||
                            `${ord.shipping_first_name || ''} ${ord.shipping_last_name || ''}`.trim() ||
                            'Guest Customer'}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                          {ord.user?.email || ord.email || 'N/A'}
                        </div>
                      </td>
                      <td style={{ fontWeight: '700' }}>${parseFloat(ord.grand_total).toFixed(2)}</td>
                      <td>
                        <select
                          value={ord.payment_status || 'pending'}
                          onChange={(e) => handlePaymentStatusChange(ord.id, e.target.value)}
                          className="status-select"
                          style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                        >
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="failed">Failed</option>
                        </select>
                      </td>
                      <td>
                        <select
                          value={ord.status}
                          onChange={(e) => handleStatusChange(ord.id, e.target.value)}
                          className="status-select"
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>
                        {new Date(ord.created_at).toLocaleDateString()}
                      </td>
                      <td>
                        <button
                          onClick={() => handleViewOrder(ord.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                            fontWeight: '600',
                            fontSize: '0.85rem',
                          }}
                        >
                          Details <i className="fa-solid fa-chevron-right"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '24px' }}>
                      No orders found matching status criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
            <button className="modal-close-btn" onClick={() => setSelectedOrder(null)}>
              <i className="fa-solid fa-xmark"></i>
            </button>
            <div className="modal-header">
              <h2 className="modal-title">Order Details #{selectedOrder.order_number}</h2>
              <p className="modal-subtitle">Placed on {new Date(selectedOrder.created_at).toLocaleString()}</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontSize: '0.9rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  padding: '12px',
                  backgroundColor: 'var(--bg-tertiary)',
                  borderRadius: 'var(--border-radius-sm)',
                }}
              >
                <div>
                  <strong>Customer:</strong>{' '}
                  {selectedOrder.user?.name ||
                    `${selectedOrder.shipping_first_name || ''} ${selectedOrder.shipping_last_name || ''}`.trim() ||
                    'Guest'}{' '}
                  ({selectedOrder.email})
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className={`badge badge-${selectedOrder.status}`}>{selectedOrder.status}</span>
                  <span className={`badge badge-${selectedOrder.payment_status || 'pending'}`}>
                    {selectedOrder.payment_status || 'pending'}
                  </span>
                </div>
              </div>

              {selectedOrder.shippingAddress && (
                <div>
                  <strong>Shipping Address:</strong>
                  <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {selectedOrder.shippingAddress.address_line1}, {selectedOrder.shippingAddress.city},{' '}
                    {selectedOrder.shippingAddress.postal_code} ({selectedOrder.shippingAddress.country || 'US'})
                  </p>
                </div>
              )}

              <div>
                <strong>Ordered Items:</strong>
                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {selectedOrder.items &&
                    selectedOrder.items.map((it, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          borderBottom: '1px solid var(--border-color)',
                          paddingBottom: '6px',
                        }}
                      >
                        <span>
                          {it.quantity}x {it.product_name_snapshot}
                        </span>
                        <span style={{ fontWeight: '600' }}>${parseFloat(it.line_total).toFixed(2)}</span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="summary-row total" style={{ marginTop: '12px' }}>
                <span>Grand Total</span>
                <span>${parseFloat(selectedOrder.grand_total).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
