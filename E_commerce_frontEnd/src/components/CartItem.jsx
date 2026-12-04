import "../css/CartItem.css";

function CartItem({ item, updateQuantity, deletProduct }) {
  const price = typeof item.price === 'number' ? item.price : parseFloat(item.price || 0);
  const totalItemPrice = (price * item.quantity).toFixed(2);

  return (
    <div className="cartItem animate-fade-in">
      <div className="product_img">
        <img
          src={item.img || "/product.jpg"}
          alt={item.name}
          onError={(e) => {
            e.target.src = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80";
          }}
        />
      </div>
      <div className="product_name">
        <h2>{item.name}</h2>
        {item.variantName && <span className="variant-info">{item.variantName}</span>}
      </div>
      <div className="product_price">
        <h3>${totalItemPrice}</h3>
      </div>
      <div className="product_quantity">
        <button
          className="qty-control-btn"
          onClick={() => updateQuantity(item.cart_item_id || item.id, item.quantity - 1)}
          aria-label="Decrease quantity"
        >
          -
        </button>
        <h3>{item.quantity}</h3>
        <button
          className="qty-control-btn"
          onClick={() => updateQuantity(item.cart_item_id || item.id, item.quantity + 1)}
          aria-label="Increase quantity"
        >
          +
        </button>
      </div>
      <div>
        <button
          className="delete-btn"
          onClick={() => deletProduct(item.cart_item_id || item.id)}
          aria-label="Remove item"
          title="Remove item"
        >
          <i className="fa-solid fa-xmark"></i>
        </button>
      </div>
    </div>
  );
}

export default CartItem;
