import { useState } from "react";
import { Link } from "react-router-dom";
import "../css/Product.css";

function Product({ product, deletProduct }) {
  const [showConfirm, setShowConfirm] = useState(false);

  const { id, name, img, price, category } = product;

  const handleDeleteClick = () => {
    setShowConfirm(true);
  };

  const handleConfirmDelete = () => {
    if (deletProduct) {
      deletProduct(id);
    }
  };

  const handleCancelDelete = () => {
    setShowConfirm(false);
  };

  return (
    <div className="product-card animate-fade-in">
      <div className="product-image-container">
        <img
          src={img || "/product.jpg"}
          alt={name}
          className="product-image"
          loading="lazy"
          onError={(e) => {
            e.target.src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80";
          }}
        />
        <div className="product-card-overlay">
          <Link to={`/product/${id}`} className="view-details-btn">
            View Product <i className="fa-solid fa-arrow-right-long"></i>
          </Link>
        </div>
      </div>
      <div className="product-card-details">
        <span className="product-card-category">{category}</span>
        <h3 className="product-card-name">{name}</h3>
        <div className="product-card-price-row">
          <span className="product-card-price">${typeof price === 'number' ? price.toFixed(2) : price}</span>
          {product.compare_price && (
            <span className="product-card-compare-price">${product.compare_price}</span>
          )}
        </div>
      </div>
      {deletProduct && (
        <div className="product-card-actions">
          {!showConfirm ? (
            <button className="product-delete-btn" onClick={handleDeleteClick}>
              <i className="fa-solid fa-trash-can"></i> Delete
            </button>
          ) : (
            <div className="delete-confirm-container">
              <span>Are you sure?</span>
              <button className="confirm-action-btn" onClick={handleConfirmDelete}>Yes</button>
              <button className="cancel-action-btn" onClick={handleCancelDelete}>No</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Product;
