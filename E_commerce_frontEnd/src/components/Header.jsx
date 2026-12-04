import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useProducts } from "../context/ProductContext";
import { useAuth } from "../context/AuthContext";
import "../css/Header.css";

function Header() {
  const { cart } = useProducts();
  const { user, logout, openAuthModal, isAdmin } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (location.pathname.startsWith('/admin')) {
    return null; // AdminLayout renders its own admin topbar
  }

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const handleHomeClick = () => {
    closeMobileMenu();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMobileLogout = () => {
    logout();
    closeMobileMenu();
  };

  const handleMobileLogin = () => {
    openAuthModal('login');
    closeMobileMenu();
  };

  return (
    <header className="animate-fade-in">
      <div className="header-container">
        <Link to="/" className="logo" onClick={handleHomeClick} style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
          <img
            src="/logo.png"
            alt="7 Store"
            style={{ height: '54px', width: 'auto', objectFit: 'contain', display: 'block', mixBlendMode: 'multiply' }}
          />
        </Link>
        
        <nav className="desktop-nav">
          <ul>
            <li><Link to="/" onClick={handleHomeClick}>Home</Link></li>
            <li>
              {location.pathname === '/' ? (
                <a href="#collection">Collection</a>
              ) : (
                <Link to="/#collection">Collection</Link>
              )}
            </li>
            <li>
              {location.pathname === '/' ? (
                <a href="#about">About</a>
              ) : (
                <Link to="/#about">About</Link>
              )}
            </li>
            <li>
              {location.pathname === '/' ? (
                <a href="#contact">Contact</a>
              ) : (
                <Link to="/#contact">Contact</Link>
              )}
            </li>
          </ul>
        </nav>
        
        <div className="header-actions">
          {/* Desktop Actions */}
          <div className="desktop-actions">
            {isAdmin && (
              <Link to="/admin" className="user-btn admin-btn" style={{ backgroundColor: 'var(--accent)', color: 'var(--bg-primary)', borderColor: 'var(--accent)' }}>
                <i className="fa-solid fa-crown"></i> Admin Panel
              </Link>
            )}

            {user ? (
              <div className="user-menu" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Link to="/account" className="user-btn" style={{ fontWeight: '600' }}>
                  <i className="fa-solid fa-user-gear"></i>
                  Account ({user.name})
                </Link>
                <button onClick={logout} className="user-btn" title="Log Out">
                  <i className="fa-solid fa-right-from-bracket"></i>
                </button>
              </div>
            ) : (
              <button onClick={() => openAuthModal('login')} className="user-btn">
                <i className="fa-regular fa-user"></i> Login
              </button>
            )}
          </div>

          <Link to={'/cart'} className="cart-icon-btn" aria-label="Shopping Cart" onClick={closeMobileMenu}>
            <i className="fa-solid fa-cart-shopping"></i>
            {totalCartCount > 0 && (
              <span className="cart-badge">{totalCartCount}</span>
            )}
          </Link>

          {/* Hamburger toggle for mobile */}
          <button className="hamburger-btn" onClick={toggleMobileMenu} aria-label="Toggle menu">
            {isMobileMenuOpen ? (
              <i className="fa-solid fa-xmark"></i>
            ) : (
              <i className="fa-solid fa-bars"></i>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      <div className={`mobile-nav-drawer ${isMobileMenuOpen ? 'open' : ''}`}>
        <nav className="mobile-nav">
          <ul>
            <li><Link to="/" onClick={handleHomeClick}>Home</Link></li>
            <li>
              {location.pathname === '/' ? (
                <a href="#collection" onClick={closeMobileMenu}>Collection</a>
              ) : (
                <Link to="/#collection" onClick={closeMobileMenu}>Collection</Link>
              )}
            </li>
            <li>
              {location.pathname === '/' ? (
                <a href="#about" onClick={closeMobileMenu}>About</a>
              ) : (
                <Link to="/#about" onClick={closeMobileMenu}>About</Link>
              )}
            </li>
            <li>
              {location.pathname === '/' ? (
                <a href="#contact" onClick={closeMobileMenu}>Contact</a>
              ) : (
                <Link to="/#contact" onClick={closeMobileMenu}>Contact</Link>
              )}
            </li>
          </ul>

          <div className="mobile-actions">
            {isAdmin && (
              <Link to="/admin" className="mobile-action-btn admin-btn" onClick={closeMobileMenu}>
                <i className="fa-solid fa-crown"></i> Admin Panel
              </Link>
            )}

            {user ? (
              <>
                <Link to="/account" className="mobile-action-btn" onClick={closeMobileMenu}>
                  <i className="fa-solid fa-user-gear"></i> Account ({user.name})
                </Link>
                <button onClick={handleMobileLogout} className="mobile-action-btn logout-btn">
                  <i className="fa-solid fa-right-from-bracket"></i> Log Out
                </button>
              </>
            ) : (
              <button onClick={handleMobileLogin} className="mobile-action-btn login-btn">
                <i className="fa-regular fa-user"></i> Login / Register
              </button>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}

export default Header;
