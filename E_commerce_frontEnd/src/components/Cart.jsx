import { useState } from "react";
import { Link } from "react-router-dom";
import { useProducts } from "../context/ProductContext";
import CartItem from "./CartItem";
import Footer from "./Footer";
import CheckoutModal from "./CheckoutModal";
import "../css/Cart.css";

function Cart() {
  const { cart, updateCartQuantity, removeFromCart, clearCart } = useProducts();
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  const subtotal = cart.reduce((acc, item) => {
    const price = typeof item.price === 'number' ? item.price : parseFloat(item.price || 0);
    return acc + price * item.quantity;
  }, 0);

  const shippingCost = subtotal > 100 || subtotal === 0 ? 0 : 15.0;
  const tax = subtotal * 0.05; // 5% estimated tax
  const total = subtotal + shippingCost + tax;

  return (
    <div className="cart-wrapper">
      <div className="cart-container animate-slide-up">
        <h1 className="cart-heading">Your Shopping Bag</h1>
        <p className="cart-subheading">
          {cart.length > 0
            ? `You have ${cart.reduce((s, i) => s + i.quantity, 0)} item(s) in your bag.`
            : "Your bag is currently empty."}
        </p>

        <div className="cart-divider"></div>

        {cart.length > 0 ? (
          <div className="cart-layout">
            <div className="cart-items-list">
              {cart.map((item) => (
                <CartItem
                  key={item.cart_item_id || item.id}
                  item={item}
                  updateQuantity={updateCartQuantity}
                  deletProduct={removeFromCart}
                />
              ))}
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                <button
                  onClick={clearCart}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-tertiary)',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                >
                  Clear Cart
                </button>
              </div>
            </div>

            <div className="cart-summary">
              <h2 className="summary-title">Order Summary</h2>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>

              <div className="summary-row">
                <span>Shipping</span>
                <span>{shippingCost === 0 ? "FREE" : `$${shippingCost.toFixed(2)}`}</span>
              </div>

              <div className="summary-row">
                <span>Estimated Tax (5%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>

              <div className="summary-row total">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>

              <button
                className="checkout-btn"
                onClick={() => setIsCheckoutOpen(true)}
              >
                Proceed to Checkout <i className="fa-solid fa-arrow-right"></i>
              </button>
            </div>
          </div>
        ) : (
          <div className="cart-empty">
            <i className="fa-solid fa-bag-shopping"></i>
            <p>Your shopping bag is empty.</p>
            <Link to="/" className="cart-empty-link">
              Explore Collection <i className="fa-solid fa-arrow-right"></i>
            </Link>
          </div>
        )}
      </div>

      <Footer />

      {isCheckoutOpen && (
        <CheckoutModal
          cart={cart}
          total={total}
          onClose={() => setIsCheckoutOpen(false)}
        />
      )}
    </div>
  );
}

export default Cart;
