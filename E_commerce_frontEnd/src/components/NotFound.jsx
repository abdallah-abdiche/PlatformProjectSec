import { Link } from "react-router-dom";
import "../css/NotFound.css";

function NotFound() {
  return (
    <div className="notfound-wrapper">
      <div className="notfound-content animate-slide-up">
        <span className="notfound-tag">404 Error</span>
        <h1 className="notfound-code">404</h1>
        <div className="notfound-divider"></div>
        <h2 className="notfound-title">Page Not Found</h2>
        <p className="notfound-subtitle">
          The page you are looking for doesn't exist, has been removed, or is temporarily unavailable.
        </p>
        <div className="notfound-actions">
          <Link to="/" className="notfound-btn-primary">
            Back to Home <i className="fa-solid fa-arrow-right"></i>
          </Link>
          <a href="/#collection" className="notfound-btn-secondary">
            View Collection
          </a>
        </div>
      </div>
    </div>
  );
}

export default NotFound;
