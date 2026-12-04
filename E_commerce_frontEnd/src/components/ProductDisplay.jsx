import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import Product from "./Product";
import { useProducts } from "../context/ProductContext";
import { useAuth } from "../context/AuthContext";
import "../css/ProductDisplay.css";

function ProductDisplay() {
  const { products, loading, removeFromCatalogue } = useProducts();
  const { isAdmin } = useAuth();
  const [catSelected, setCatSelected] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState("default");

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ["All", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Filter by Category
    if (catSelected !== "All") {
      result = result.filter((p) => p.category === catSelected);
    }

    // Filter by Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
      );
    }

    // Sort Products
    if (sortOption === "price-low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortOption === "price-high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortOption === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [products, catSelected, searchQuery, sortOption]);

  return (
    <section id="collection" className="collection-section animate-slide-up">
      <div className="collection-header">
        <span className="collection-tag">OUR CATALOGUE</span>
        <h2 className="collection-title">Featured Pieces</h2>
        <div className="title-divider"></div>
        <p className="collection-subtitle">
          Explore our edit of simple, high-quality craftwork. Built to serve and look beautiful.
        </p>
        {isAdmin && (
          <Link to="/addProduct" className="btn-primary" style={{ marginTop: "24px" }}>
            <i className="fa-solid fa-plus" />
            Add Product
          </Link>
        )}
      </div>

      <div className="collection-controls">
        <div className="search-and-sort">
          <div className="search-box">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            className="sort-select"
          >
            <option value="default">Sort by: Default</option>
            <option value="price-low">Price: Low to High</option>
            <option value="price-high">Price: High to Low</option>
            <option value="name">Name: A-Z</option>
          </select>
        </div>

        <div className="filter-container">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`filter-btn ${catSelected === cat ? "active" : ""}`}
              onClick={() => setCatSelected(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="no-products-msg">
          <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: "2rem", marginBottom: "12px" }}></i>
          <p>Loading catalogue...</p>
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="products-grid">
          {filteredProducts.map((p) => (
            <Product key={p.id} product={p} deletProduct={isAdmin ? removeFromCatalogue : null} />
          ))}
        </div>
      ) : (
        <div className="no-products-msg">
          <p>No products found matching your search.</p>
        </div>
      )}
    </section>
  );
}

export default ProductDisplay;
