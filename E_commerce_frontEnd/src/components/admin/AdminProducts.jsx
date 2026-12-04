import { useState, useEffect } from 'react';
import {
  fetchAdminProducts,
  fetchAdminCategories,
  deleteAdminProduct,
  createAdminProduct,
  updateAdminProduct,
  uploadImageApi,
} from '../../api/admin';
import { useProducts } from '../../context/ProductContext';
import '../../css/AjouterProduct1.css';

const PRESET_IMAGES = [
  '/product.jpg',
  '/product1.jpg',
  '/product2.jpg',
  '/product3.jpg',
  '/product4.jpg',
  '/product5.jpg',
  '/product6.jpg',
];

function AdminProducts() {
  const { refreshProducts } = useProducts();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    base_price: '',
    compare_price: '',
    description: '',
    category_id: '',
    img: '/product.jpg',
    stock: 10,
    is_active: true,
  });

  const loadData = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetchAdminProducts(),
        fetchAdminCategories(),
      ]);
      setProducts(prodRes.data || prodRes || []);
      setCategories(catRes.data || catRes || []);
    } catch (err) {
      console.error('Error fetching admin products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchAdminProducts(), fetchAdminCategories()])
      .then(([prodRes, catRes]) => {
        if (!cancelled) {
          setProducts(prodRes.data || prodRes || []);
          setCategories(catRes.data || catRes || []);
        }
      })
      .catch((err) => console.error('Error fetching admin products:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await deleteAdminProduct(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      await refreshProducts();
    } catch (err) {
      alert(err.message || 'Failed to delete product.');
    }
  };

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      base_price: '',
      compare_price: '',
      description: '',
      category_id: categories[0]?.id || '',
      img: '/product.jpg',
      stock: 10,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (prod) => {
    setEditingProduct(prod);
    const totalStock = Array.isArray(prod.variants) && prod.variants.length > 0
      ? prod.variants[0].stock
      : 10;
    setFormData({
      name: prod.name,
      base_price: prod.base_price,
      compare_price: prod.compare_price || '',
      description: prod.description || '',
      category_id: prod.category_id || '',
      img: prod.primary_image || (prod.images && prod.images[0]?.url) || '/product.jpg',
      stock: totalStock,
      is_active: prod.is_active !== false,
    });
    setIsModalOpen(true);
  };

  const handleLocalImageSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);
    try {
      const res = await uploadImageApi(file);
      if (res.url) {
        setFormData((prev) => ({ ...prev, img: res.url }));
      }
    } catch (err) {
      console.error('Failed to read local image:', err);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: formData.name,
        base_price: parseFloat(formData.base_price),
        compare_price: formData.compare_price ? parseFloat(formData.compare_price) : null,
        description: formData.description,
        category_id: formData.category_id ? Number(formData.category_id) : null,
        stock: parseInt(formData.stock || 0, 10),
        is_active: formData.is_active,
        primary_image: formData.img || '/product.jpg',
        images: formData.img ? [{ url: formData.img, is_primary: true }] : [],
      };

      if (editingProduct) {
        await updateAdminProduct(editingProduct.id, payload);
      } else {
        await createAdminProduct({
          ...payload,
          variants: [
            {
              sku: 'SKU-' + Date.now(),
              price: payload.base_price,
              stock: payload.stock,
              attributes: { Edition: 'Standard' },
            },
          ],
        });
      }
      setIsModalOpen(false);
      await loadData();
      await refreshProducts();
    } catch (err) {
      alert(err.message || 'Error saving product.');
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.category?.name || '').toLowerCase().includes(search.toLowerCase());
    const matchesCat =
      !categoryFilter || Number(p.category_id) === Number(categoryFilter);
    return matchesSearch && matchesCat;
  });

  return (
    <div>
      <div className="admin-card">
        <div className="admin-card-header">
          <h2 className="admin-card-title">Catalogue Products ({filteredProducts.length})</h2>
          <div className="admin-toolbar">
            <div className="search-box" style={{ maxWidth: '220px' }}>
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="search-input"
                style={{ padding: '8px 12px 8px 34px', fontSize: '0.84rem' }}
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="status-select"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <button
              className="btn-primary"
              onClick={handleOpenAdd}
              style={{ padding: '10px 20px', fontSize: '0.85rem' }}
            >
              <i className="fa-solid fa-plus"></i> Add Product
            </button>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-tertiary)' }}>
            <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '1.5rem', marginBottom: '8px' }}></i>
            <p>Loading products...</p>
          </div>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Base Price</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.length > 0 ? (
                  filteredProducts.map((p) => {
                    const imgUrl = p.primary_image || (p.images && p.images[0]?.url) || '/product.jpg';
                    const totalStock = p.variants
                      ? p.variants.reduce((acc, v) => acc + (Number(v.stock) || 0), 0)
                      : 0;
                    return (
                      <tr key={p.id}>
                        <td style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <img
                            src={imgUrl}
                            alt={p.name}
                            style={{ width: '42px', height: '42px', borderRadius: '6px', objectFit: 'cover' }}
                            onError={(e) => {
                              e.target.src = '/product.jpg';
                            }}
                          />
                          <div>
                            <div style={{ fontWeight: '600' }}>{p.name}</div>
                            {p.compare_price && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textDecoration: 'line-through' }}>
                                ${parseFloat(p.compare_price).toFixed(2)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>{p.category?.name || 'General'}</td>
                        <td style={{ fontWeight: '600' }}>${parseFloat(p.base_price).toFixed(2)}</td>
                        <td>
                          <span style={{ color: totalStock <= 5 ? '#dc2626' : 'inherit', fontWeight: totalStock <= 5 ? '600' : '400' }}>
                            {totalStock} pcs
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${p.is_active !== false ? 'badge-active' : 'badge-inactive'}`}>
                            {p.is_active !== false ? 'Active' : 'Draft'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                              onClick={() => handleOpenEdit(p)}
                              style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
                              title="Edit Product"
                            >
                              <i className="fa-solid fa-pen-to-square"></i>
                            </button>
                            <button
                              onClick={() => handleDelete(p.id)}
                              style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                              title="Delete Product"
                            >
                              <i className="fa-solid fa-trash"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '24px' }}>
                      No products match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Product Edit / Create Modal */}
      {isModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto' }}>
            <button className="modal-close-btn" onClick={() => setIsModalOpen(false)}>
              <i className="fa-solid fa-xmark"></i>
            </button>
            <div className="modal-header">
              <h2 className="modal-title">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label>Product Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Wireless Headphones"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="status-select"
                    style={{ width: '100%', padding: '10px 12px' }}
                  >
                    <option value="">General</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Visibility Status</label>
                  <select
                    value={formData.is_active ? 'active' : 'draft'}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.value === 'active' })}
                    className="status-select"
                    style={{ width: '100%', padding: '10px 12px' }}
                  >
                    <option value="active">Active (Visible in Store)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Base Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.base_price}
                    onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                    placeholder="299.99"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Compare Price ($ optional)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.compare_price}
                    onChange={(e) => setFormData({ ...formData, compare_price: e.target.value })}
                    placeholder="349.99"
                  />
                </div>
                <div className="form-group">
                  <label>Stock</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    placeholder="10"
                    required
                  />
                </div>
              </div>

              {/* Preset local asset thumbnails */}
              <div className="form-group">
                <label>Quick Select Local Asset</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {PRESET_IMAGES.map((src) => (
                    <button
                      type="button"
                      key={src}
                      onClick={() => setFormData((prev) => ({ ...prev, img: src }))}
                      style={{
                        padding: '2px',
                        borderRadius: '6px',
                        border: formData.img === src ? '2px solid var(--accent)' : '1px solid var(--border-color)',
                        background: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <img
                        src={src}
                        alt={src}
                        style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px', display: 'block' }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Local File Upload Selector */}
              <div className="form-group">
                <label>Or Upload Local File</label>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLocalImageSelect}
                    style={{ fontSize: '0.85rem' }}
                  />
                  {uploadingImage && <i className="fa-solid fa-circle-notch fa-spin"></i>}
                </div>
              </div>

              <div className="form-group">
                <label>Image Path / URL</label>
                <input
                  type="text"
                  value={formData.img}
                  onChange={(e) => setFormData({ ...formData, img: e.target.value })}
                  placeholder="/product1.jpg or https://..."
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Product description..."
                ></textarea>
              </div>

              <button type="submit" className="add-product-submit" disabled={uploadingImage}>
                {editingProduct ? 'Save Changes' : 'Create Product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminProducts;
