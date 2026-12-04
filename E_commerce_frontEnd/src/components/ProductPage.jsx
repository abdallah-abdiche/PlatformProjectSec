import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useProducts } from "../context/ProductContext";
import Footer from "./Footer";
import "../css/ProductPage.css";

function ProductPage() {
  const { id } = useParams();
  const { products, addToCart } = useProducts();
  const [isAdded, setIsAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState(null);

  const product = products.find((p) => String(p.id) === String(id) || p.slug === id);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!product) {
    return (
      <div className="product-page-wrapper">
        <main className="product-page-container product-not-found">
          <div className="back-nav">
            <Link to="/" className="back-link">
              <i className="fa-solid fa-arrow-left"></i> Back to Collection
            </Link>
          </div>
          <div className="error-content">
            <h2>Product Not Found</h2>
            <p>The product you are looking for does not exist or has been removed.</p>
            <Link to="/" className="add-to-cart-btn" style={{ maxWidth: '240px' }}>
              Return to Shop
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const variants = product.raw?.variants || [];
  const effectiveVariantId =
    selectedVariantId && variants.some((v) => v.id === selectedVariantId)
      ? selectedVariantId
      : variants[0]?.id ?? null;

  const handleAddToCart = () => {
    addToCart(product, quantity, effectiveVariantId);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const activeVariant = variants.find((v) => v.id === effectiveVariantId) || variants[0] || null;
  const displayPrice = activeVariant?.price ?? product.price;
  const availableStock = activeVariant?.stock ?? 10;

  return (
    <div className="product-page-wrapper">
      <main className="product-page-container animate-slide-up">
        <div className="back-nav">
          <Link to="/" className="back-link">
            <i className="fa-solid fa-arrow-left"></i> Back to Collection
          </Link>
        </div>

        <div className="product-detail-layout">
          <div className="product-gallery">
            <div className="detail-img-container">
              <img
                src={product.img || "/product.jpg"}
                alt={product.name}
                className="detail-image"
                onError={(e) => {
                  e.target.src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80";
                }}
              />
            </div>
          </div>

          <div className="product-info-details">
            <span className="detail-category">{product.category}</span>
            <h1 className="detail-title">{product.name}</h1>

            <div className="detail-price">
              ${typeof displayPrice === 'number' ? displayPrice.toFixed(2) : displayPrice}
            </div>

            <div style={{ fontSize: '0.82rem', marginBottom: '12px', color: availableStock > 0 ? (availableStock <= 5 ? '#d97706' : '#059669') : '#dc2626', fontWeight: '500' }}>
              {availableStock > 5
                ? `In Stock (${availableStock} available)`
                : availableStock > 0
                ? `Low Stock — Only ${availableStock} left`
                : 'Out of Stock'}
            </div>

            <p className="detail-description">
              {product.description ||
                "Crafted with immaculate detail, this premium piece merges outstanding function with a simple, modern look. Designed to look stunning in any setting."}
            </p>

            <div className="divider"></div>

            {/* Variants selection if available */}
            {variants.length > 1 && (
              <div className="option-group">
                <span className="option-label">Select Variant:</span>
                <div className="variant-selectors">
                  {variants.map((v) => {
                    const label = v.sku || (v.attributes ? Object.values(v.attributes).join(' / ') : `Option ${v.id}`);
                    return (
                      <button
                        key={v.id}
                        className={`variant-btn ${effectiveVariantId === v.id ? 'active' : ''}`}
                        onClick={() => setSelectedVariantId(v.id)}
                      >
                        {label} - ${v.price}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="purchase-container">
              <div className="quantity-selector">
                <button
                  className="qty-btn"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="qty-value">{quantity}</span>
                <button
                  className="qty-btn"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                className={`add-to-cart-btn ${isAdded ? "success" : ""}`}
                onClick={handleAddToCart}
                disabled={isAdded || availableStock <= 0}
              >
                {availableStock <= 0 ? (
                  "Out of Stock"
                ) : isAdded ? (
                  <>
                    <i className="fa-solid fa-check"></i> Added to Cart
                  </>
                ) : (
                  <>
                    <i className="fa-solid fa-bag-shopping"></i> Add to Cart
                  </>
                )}
              </button>
            </div>

            <div className="divider"></div>

            <div className="trust-badges">
              <div className="badge-item">
                <i className="fa-solid fa-truck-fast"></i>
                <span>Free complimentary Express Shipping on all orders over $100</span>
              </div>
              <div className="badge-item">
                <i className="fa-solid fa-rotate-left"></i>
                <span>30-day hassle-free return policy & lifetime craft guarantee</span>
              </div>
              <div className="badge-item">
                <i className="fa-solid fa-shield-halved"></i>
                <span>Encrypted 256-bit SSL secure checkout</span>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default ProductPage;
