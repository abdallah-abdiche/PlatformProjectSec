import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AdminDashboard from './AdminDashboard';
import AdminProducts from './AdminProducts';
import AdminCategories from './AdminCategories';
import AdminOrders from './AdminOrders';
import AdminCustomers from './AdminCustomers';
import AdminSupport from './AdminSupport';
import AdminThemes from './AdminThemes';
import Footer from '../Footer';
import '../../css/Admin.css';

function AdminLayout() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="admin-page-wrapper">
      {/* Store-style Sticky Header */}
      <header className="admin-header animate-fade-in">
        <div className="admin-header-container">
          <Link to="/" className="admin-brand">
            <img
              src="/logo.png"
              alt="7 Store"
              style={{ height: '44px', width: 'auto', objectFit: 'contain', display: 'block', mixBlendMode: 'multiply' }}
            />
            <span className="admin-badge-pill">ADMIN</span>
          </Link>

          {/* Navigation Pills */}
          <nav>
            <div className="admin-nav-tabs">
              <button
                className={`admin-tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
                onClick={() => setActiveTab('dashboard')}
              >
                <i className="fa-solid fa-chart-pie"></i> Dashboard
              </button>

              <button
                className={`admin-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
                onClick={() => setActiveTab('products')}
              >
                <i className="fa-solid fa-box"></i> Products
              </button>

              <button
                className={`admin-tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
                onClick={() => setActiveTab('categories')}
              >
                <i className="fa-solid fa-layer-group"></i> Categories
              </button>

              <button
                className={`admin-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
                onClick={() => setActiveTab('orders')}
              >
                <i className="fa-solid fa-receipt"></i> Orders
              </button>

              <button
                className={`admin-tab-btn ${activeTab === 'customers' ? 'active' : ''}`}
                onClick={() => setActiveTab('customers')}
              >
                <i className="fa-solid fa-users"></i> Customers
              </button>

              <button
                className={`admin-tab-btn ${activeTab === 'support' ? 'active' : ''}`}
                onClick={() => setActiveTab('support')}
              >
                <i className="fa-solid fa-headset"></i> Support
              </button>

              <button
                className={`admin-tab-btn ${activeTab === 'themes' ? 'active' : ''}`}
                onClick={() => setActiveTab('themes')}
              >
                <i className="fa-solid fa-palette"></i> Themes
              </button>
            </div>
          </nav>

          {/* Topbar Actions */}
          <div className="admin-header-actions">
            {user?.name && (
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
                <i className="fa-solid fa-circle" style={{ color: '#10b981', fontSize: '0.5rem', verticalAlign: 'middle', marginRight: '6px' }}></i>
                {user.name}
              </span>
            )}

            <Link to="/" className="user-btn">
              <i className="fa-solid fa-arrow-left"></i> Exit Dashboard
            </Link>

            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="user-btn"
              title="Log Out"
            >
              <i className="fa-solid fa-right-from-bracket"></i>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="admin-main-container animate-slide-up">
        {/* Section Header */}
        <div className="admin-section-header">
          <span className="admin-tag">ADMINISTRATION CONTROL</span>
          <h1 className="admin-title">
            {activeTab === 'dashboard' && 'Dashboard Overview'}
            {activeTab === 'products' && 'Product Catalogue'}
            {activeTab === 'categories' && 'Category Management'}
            {activeTab === 'orders' && 'Customer Orders'}
            {activeTab === 'customers' && 'Registered Customers'}
            {activeTab === 'support' && 'Support Dashboard'}
            {activeTab === 'themes' && 'Theme Review'}
          </h1>
          <div className="admin-divider"></div>
        </div>

        {/* Tab Content Views */}
        {activeTab === 'dashboard' && <AdminDashboard setActiveTab={setActiveTab} />}
        {activeTab === 'products' && <AdminProducts />}
        {activeTab === 'categories' && <AdminCategories />}
        {activeTab === 'orders' && <AdminOrders />}
        {activeTab === 'customers' && <AdminCustomers />}
        {activeTab === 'support' && <AdminSupport />}
        {activeTab === 'themes' && <AdminThemes />}
      </main>

      <Footer />
    </div>
  );
}

export default AdminLayout;
