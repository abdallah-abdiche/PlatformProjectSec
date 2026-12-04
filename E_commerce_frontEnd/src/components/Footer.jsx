import { Link } from "react-router-dom";
import "../css/Footer.css";

function Footer() {
  const currentYear = new Date().getFullYear();
  
  return (
    <footer className="footer animate-fade-in">
      <div className="footer-container">
        <div className="footer-brand">
          <Link to="/" className="footer-logo" style={{ display: 'inline-flex', alignItems: 'center' }}>
            <img
              src="/logo.png"
              alt="7 Store"
              style={{ height: '64px', width: 'auto', objectFit: 'contain', display: 'block', mixBlendMode: 'multiply' }}
            />
          </Link>
          <p className="footer-tagline">Crafting essential everyday pieces with a focus on simplicity, quality, and conscious materials.</p>
        </div>
        
        <div className="footer-nav">
          <div className="footer-links-group">
            <span className="footer-group-title">Shop</span>
            <ul>
              <li><Link to="/">New Arrivals</Link></li>
              <li><a href="#collection">Featured Collection</a></li>
              <li><a href="#about">Sustainability</a></li>
            </ul>
          </div>
          
          <div className="footer-links-group">
            <span className="footer-group-title">Support</span>
            <ul>
              <li><a href="#contact">Contact Us</a></li>
              <li><a href="#faq">Shipping & Returns</a></li>
              <li><Link to="/admin">Admin Dashboard</Link></li>
            </ul>
          </div>
        </div>
      </div>
      
      <div className="footer-bottom">
        <div className="footer-bottom-container">
          <span className="copyright">&copy; {currentYear} 7 STORE. All rights reserved.</span>
          <div className="social-links">
            <a href="#" target="_blank" rel="noreferrer" aria-label="Instagram">
              <i className="fa-brands fa-instagram"></i>
            </a>
            <a href="#" target="_blank" rel="noreferrer" aria-label="Pinterest">
              <i className="fa-brands fa-pinterest"></i>
            </a>
            <a href="#" target="_blank" rel="noreferrer" aria-label="Twitter">
              <i className="fa-brands fa-x-twitter"></i>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
