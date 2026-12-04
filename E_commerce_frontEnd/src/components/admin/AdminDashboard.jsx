import { useState, useEffect, useRef } from 'react';
import {
  fetchAdminAnalytics,
  exportStoreJson,
  importStoreJson,
  resetStoreFromJson,
} from '../../api/admin';
import { useProducts } from '../../context/ProductContext';

function AdminDashboard({ setActiveTab }) {
  const { refreshProducts } = useProducts();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState(null);
  const fileInputRef = useRef(null);

  const loadData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const res = await fetchAdminAnalytics();
      setData(res);
    } catch (err) {
      console.error('Error fetching admin analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetchAdminAnalytics()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => console.error('Error fetching admin analytics:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = (text, type = 'success') => {
    setStatusMessage({ text, type });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const handleExportJson = async () => {
    try {
      const jsonStr = await exportStoreJson();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'store.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported store.json successfully.');
    } catch (err) {
      showToast(err.message || 'Failed to export JSON.', 'error');
    }
  };

  const handleImportJson = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await importStoreJson(parsed);
      await Promise.all([loadData(), refreshProducts()]);
      showToast(`Imported ${file.name} and refreshed store catalogue.`);
    } catch (err) {
      showToast(err.message || 'Invalid JSON file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetJson = async () => {
    if (!window.confirm('Reset all local edits back to the original /data/store.json file?')) {
      return;
    }
    try {
      await resetStoreFromJson();
      await Promise.all([loadData(), refreshProducts()]);
      showToast('Store data reset to default /data/store.json.');
    } catch (err) {
      showToast(err.message || 'Failed to reset JSON store.', 'error');
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-tertiary)' }}>
        <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '2rem', marginBottom: '12px' }}></i>
        <p>Loading overview analytics...</p>
      </div>
    );
  }

  const summary = data?.summary || {
    total_revenue: 0,
    total_orders: 0,
    total_customers: 0,
    total_products: 0,
    pending_orders: 0,
    average_order_value: 0,
    low_stock_count: 0,
  };

  const recentOrders = data?.recent_orders || [];
  const topProducts = data?.top_products || [];
  const categoryStats = data?.category_stats || [];
  const lowStockProducts = data?.low_stock_products || [];
  const statusCounts = data?.status_counts || {};
  const maxCategoryRevenue = Math.max(1, ...categoryStats.map((c) => c.revenue || 0));

  return (
    <div>
      {/* JSON Data Source Bar */}
      <div className="admin-data-bar">
        <div className="admin-data-info">
          <i className="fa-solid fa-database" style={{ color: 'var(--text-primary)' }}></i>
          <div>
            <strong style={{ color: 'var(--text-primary)' }}>JSON Store Active</strong>{' '}
            <span>— Seeded from <code>/data/store.json</code> with live local persistence</span>
          </div>
        </div>

        <div className="admin-data-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            className="admin-btn-outline"
            onClick={() => fileInputRef.current?.click()}
          >
            <i className="fa-solid fa-file-import"></i> Import JSON
          </button>
          <button type="button" className="admin-btn-outline" onClick={handleExportJson}>
            <i className="fa-solid fa-file-export"></i> Export store.json
          </button>
          <button type="button" className="admin-btn-danger-outline" onClick={handleResetJson}>
            <i className="fa-solid fa-rotate-left"></i> Reset Default
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          style={{
            padding: '12px 18px',
            marginBottom: '24px',
            borderRadius: 'var(--border-radius-sm)',
            backgroundColor: statusMessage.type === 'error' ? '#fee2e2' : '#d1fae5',
            color: statusMessage.type === 'error' ? '#dc2626' : '#059669',
            fontSize: '0.88rem',
            fontWeight: '500',
          }}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Stat Metric Cards */}
      <div className="stats-grid">
        <div className="stat-card" onClick={() => setActiveTab('orders')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">Total Revenue</span>
            <span className="stat-value">
              ${summary.total_revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="stat-sub">
              Avg. order ${summary.average_order_value.toFixed(2)}
            </span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>
            <i className="fa-solid fa-dollar-sign"></i>
          </div>
        </div>

        <div className="stat-card" onClick={() => setActiveTab('orders')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">Total Orders</span>
            <span className="stat-value">{summary.total_orders}</span>
            <span className="stat-sub">{summary.pending_orders} awaiting fulfillment</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6' }}>
            <i className="fa-solid fa-cart-shopping"></i>
          </div>
        </div>

        <div className="stat-card" onClick={() => setActiveTab('customers')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">Customers</span>
            <span className="stat-value">{summary.total_customers}</span>
            <span className="stat-sub">Registered shoppers</span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6' }}>
            <i className="fa-solid fa-users"></i>
          </div>
        </div>

        <div className="stat-card" onClick={() => setActiveTab('products')} style={{ cursor: 'pointer' }}>
          <div className="stat-info">
            <span className="stat-label">Products</span>
            <span className="stat-value">{summary.total_products}</span>
            <span className="stat-sub">
              {summary.low_stock_count > 0
                ? `${summary.low_stock_count} low-stock item(s)`
                : 'All stock healthy'}
            </span>
          </div>
          <div className="stat-icon" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
            <i className="fa-solid fa-box"></i>
          </div>
        </div>
      </div>

      {/* Grid: Recent Orders & Top Products */}
      <div className="admin-dashboard-grid">
        {/* Recent Orders */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h2 className="admin-card-title">Recent Orders</h2>
            <button
              onClick={() => setActiveTab('orders')}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.85rem' }}
            >
              View All <i className="fa-solid fa-arrow-right"></i>
            </button>
          </div>

          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.length > 0 ? (
                  recentOrders.map((ord) => (
                    <tr key={ord.id}>
                      <td style={{ fontWeight: '600' }}>#{ord.order_number}</td>
                      <td>
                        {ord.user?.name ||
                          `${ord.shipping_first_name || ''} ${ord.shipping_last_name || ''}`.trim() ||
                          'Guest User'}
                      </td>
                      <td>${parseFloat(ord.grand_total).toFixed(2)}</td>
                      <td>
                        <span className={`badge badge-${ord.status}`}>
                          {ord.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-tertiary)', fontSize: '0.8rem' }}>
                        {new Date(ord.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '24px' }}>
                      No orders recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h2 className="admin-card-title">Top Sellers</h2>
            <button
              onClick={() => setActiveTab('products')}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.85rem' }}
            >
              Manage <i className="fa-solid fa-arrow-right"></i>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {topProducts.length > 0 ? (
              topProducts.map((tp, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px solid var(--border-color)',
                    paddingBottom: '10px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                      {tp.product_name_snapshot}
                    </div>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-tertiary)' }}>
                      {tp.total_sold} units sold
                    </span>
                  </div>
                  <span style={{ fontWeight: '600', fontSize: '0.9rem' }}>
                    ${parseFloat(tp.total_revenue).toFixed(2)}
                  </span>
                </div>
              ))
            ) : (
              <p style={{ color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
                Top sales items will display after initial order completions.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Second Row: Category Breakdown & Low Stock / Order Pipeline */}
      <div className="admin-split-grid">
        {/* Category Performance */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h2 className="admin-card-title">Revenue by Category</h2>
            <button
              onClick={() => setActiveTab('categories')}
              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.85rem' }}
            >
              Categories <i className="fa-solid fa-arrow-right"></i>
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {categoryStats.map((cat) => (
              <div key={cat.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                  <span style={{ fontWeight: '600' }}>
                    {cat.name}{' '}
                    <span style={{ fontWeight: '400', color: 'var(--text-tertiary)', fontSize: '0.78rem' }}>
                      ({cat.products_count} products)
                    </span>
                  </span>
                  <span style={{ fontWeight: '600' }}>${cat.revenue.toFixed(2)}</span>
                </div>
                <div className="admin-progress-track">
                  <div
                    className="admin-progress-fill"
                    style={{ width: `${Math.max(4, (cat.revenue / maxCategoryRevenue) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order Pipeline & Low Stock Alerts */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h2 className="admin-card-title">Order Pipeline & Stock Alerts</h2>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '24px' }}>
            {['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => (
              <div
                key={status}
                style={{
                  padding: '8px 14px',
                  borderRadius: 'var(--border-radius-sm)',
                  backgroundColor: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <span className={`badge badge-${status}`}>{status}</span>
                <strong>{statusCounts[status] || 0}</strong>
              </div>
            ))}
          </div>

          <h3 style={{ fontSize: '0.9rem', fontWeight: '600', marginBottom: '12px', color: 'var(--text-secondary)' }}>
            Low Stock Products (≤ 10 units)
          </h3>

          {lowStockProducts.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {lowStockProducts.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    backgroundColor: 'var(--bg-primary)',
                    borderRadius: 'var(--border-radius-sm)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <span style={{ fontSize: '0.86rem', fontWeight: '500' }}>{item.name}</span>
                  <span
                    className={`badge ${item.total_stock <= 5 ? 'badge-cancelled' : 'badge-pending'}`}
                  >
                    {item.total_stock} left
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>
              All products have healthy inventory levels.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
