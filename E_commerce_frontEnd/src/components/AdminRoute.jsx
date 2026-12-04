import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';

function AdminRoute({ children }) {
  const { user, loading, isAdmin, openAuthModal } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '12px' }}>
        <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '2rem', color: 'var(--text-primary)' }}></i>
        <p style={{ color: 'var(--text-secondary)' }}>Verifying admin authorization...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="notfound-wrapper">
        <div className="notfound-content animate-slide-up">
          <span className="notfound-tag">Access Restricted</span>
          <h1 className="notfound-code" style={{ fontSize: '4rem' }}>
            <i className="fa-solid fa-lock"></i>
          </h1>
          <div className="notfound-divider"></div>
          <h2 className="notfound-title">Admin Authentication Required</h2>
          <p className="notfound-subtitle">
            You must be logged in as an Administrator to access the backend admin panel.
          </p>
          <div className="notfound-actions">
            <button
              onClick={() => openAuthModal('login')}
              className="notfound-btn-primary"
            >
              Sign In as Admin <i className="fa-solid fa-right-to-bracket"></i>
            </button>
            <a href="/" className="notfound-btn-secondary">
              Return to Store
            </a>
          </div>
        </div>
      </div>
    );
  }

  return children;
}

export default AdminRoute;
