import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { fetchProducts, createProductApi, deleteProductApi } from "../api/products";
import { fetchCategories } from "../api/categories";
import { fetchCart, addToCartApi, updateCartItemApi, removeCartItemApi, clearCartApi } from "../api/cart";
import { useAuth } from "./AuthContext";

// eslint-disable-next-line react-refresh/only-export-components
export const ProductContext = createContext({
  products: [],
  categories: [],
  cart: [],
  loading: true,
  addProduct: async () => {},
  addToCart: async () => {},
  updateCartQuantity: async () => {},
  removeFromCart: async () => {},
  removeFromCatalogue: async () => {},
  refreshProducts: async () => {},
  refreshCart: async () => {},
});

export function ProductProvider({ children }) {
  const { user, token } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState([]); // format: [{ id, product_id, variant_id, quantity, product, variant, price, img, name }]
  const [loading, setLoading] = useState(true);

  // Normalize product object so components receive consistent fields (id, name, price, img, category, description, slug)
  const normalizeProduct = (p) => {
    let imgUrl = p.primary_image || (p.images && p.images[0]?.url) || '/product.jpg';
    let categoryName = typeof p.category === 'object' ? p.category?.name : (p.category || 'General');
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.base_price ?? p.price ?? 0,
      compare_price: p.compare_price || null,
      category: categoryName || 'Collection',
      category_id: p.category_id,
      description: p.description || p.short_description || '',
      img: imgUrl,
      raw: p,
    };
  };

  const loadProductsAndCategories = useCallback(async () => {
    try {
      const [prodRes, catRes] = await Promise.allSettled([
        fetchProducts(),
        fetchCategories(),
      ]);

      if (prodRes.status === 'fulfilled') {
        const rawProducts = prodRes.value.data || prodRes.value || [];
        setProducts(rawProducts.map(normalizeProduct));
      }

      if (catRes.status === 'fulfilled') {
        const rawCats = catRes.value.data || catRes.value || [];
        setCategories(rawCats);
      }
    } catch (err) {
      console.error("Error loading products/categories:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCart = useCallback(async () => {
    try {
      const cartRes = await fetchCart();
      const cartData = cartRes.cart || cartRes.data || cartRes;
      const items = cartData.items || [];
      
      const normalizedCart = items.map((ci) => {
        const prod = ci.variant?.product || ci.product || {};
        const variant = ci.variant || {};
        const imgUrl = (ci.variant?.images && ci.variant.images[0]?.url) || 
                       prod.primary_image || 
                       (prod.images && prod.images[0]?.url) || 
                       '/product.jpg';
        return {
          cart_item_id: ci.id,
          id: prod.id || ci.product_id,
          variant_id: ci.product_variant_id || variant.id,
          name: prod.name || 'Product',
          price: ci.unit_price || variant.price || prod.base_price || 0,
          quantity: ci.quantity,
          img: imgUrl,
          variantName: variant.sku || (variant.attributes ? Object.values(variant.attributes).join(' / ') : ''),
        };
      });

      setCart(normalizedCart);
    } catch (err) {
      console.error("Error loading cart:", err);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([fetchProducts(), fetchCategories()])
      .then(([prodRes, catRes]) => {
        if (cancelled) return;
        if (prodRes.status === 'fulfilled') {
          const rawProducts = prodRes.value.data || prodRes.value || [];
          setProducts(rawProducts.map(normalizeProduct));
        }
        if (catRes.status === 'fulfilled') {
          const rawCats = catRes.value.data || catRes.value || [];
          setCategories(rawCats);
        }
      })
      .catch((err) => console.error("Error loading products/categories:", err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchCart()
      .then((cartRes) => {
        if (cancelled) return;
        const cartData = cartRes.cart || cartRes.data || cartRes;
        const items = cartData.items || [];
        const normalizedCart = items.map((ci) => {
          const prod = ci.variant?.product || ci.product || {};
          const variant = ci.variant || {};
          const imgUrl =
            (ci.variant?.images && ci.variant.images[0]?.url) ||
            prod.primary_image ||
            (prod.images && prod.images[0]?.url) ||
            '/product.jpg';
          return {
            cart_item_id: ci.id,
            id: prod.id || ci.product_id,
            variant_id: ci.product_variant_id || variant.id,
            name: prod.name || 'Product',
            price: ci.unit_price || variant.price || prod.base_price || 0,
            quantity: ci.quantity,
            img: imgUrl,
            variantName:
              variant.sku ||
              (variant.attributes ? Object.values(variant.attributes).join(' / ') : ''),
          };
        });
        setCart(normalizedCart);
      })
      .catch((err) => console.error("Error loading cart:", err));
    return () => {
      cancelled = true;
    };
  }, [user?.id, token]);

  const addProduct = async (newProductData) => {
    try {
      const res = await createProductApi(newProductData);
      const created = res.product || res.data || res;
      const normalized = normalizeProduct(created);
      setProducts((prev) => [normalized, ...prev]);
      return normalized;
    } catch (err) {
      console.warn("Backend add product failed, adding to local state:", err);
      // Fallback local add if backend fails (e.g. guest mode)
      const mock = {
        id: Date.now(),
        name: newProductData.name,
        slug: newProductData.name.toLowerCase().replace(/\s+/g, '-'),
        price: parseFloat(newProductData.price),
        category: newProductData.category || 'Collection',
        description: newProductData.description || '',
        img: newProductData.img || '/product.jpg',
      };
      setProducts((prev) => [mock, ...prev]);
      return mock;
    }
  };

  const removeFromCatalogue = async (id) => {
    try {
      await deleteProductApi(id);
    } catch (err) {
      console.warn("Backend delete product notice:", err);
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const addToCart = async (productOrId, quantity = 1, variantId = null) => {
    let prod = null;
    if (typeof productOrId === 'object') {
      prod = productOrId;
    } else {
      prod = products.find((p) => p.id === Number(productOrId));
    }

    if (!prod) return;

    // Find variant ID if not specified
    const targetVariantId = variantId || (prod.raw?.variants && prod.raw.variants[0]?.id) || 1;

    try {
      await addToCartApi(targetVariantId, quantity, prod.id);
      await loadCart();
    } catch (err) {
      console.warn("Backend add to cart fallback to local cart:", err);
      setCart((prev) => {
        const existing = prev.find((item) => item.id === prod.id);
        if (existing) {
          return prev.map((item) =>
            item.id === prod.id ? { ...item, quantity: item.quantity + quantity } : item
          );
        } else {
          return [
            ...prev,
            {
              cart_item_id: Date.now(),
              id: prod.id,
              variant_id: targetVariantId,
              name: prod.name,
              price: prod.price,
              quantity,
              img: prod.img,
            },
          ];
        }
      });
    }
  };

  const updateCartQuantity = async (cartItemIdOrProdId, newQuantity) => {
    if (newQuantity <= 0) {
      return removeFromCart(cartItemIdOrProdId);
    }

    const item = cart.find((c) => c.cart_item_id === cartItemIdOrProdId || c.id === cartItemIdOrProdId);
    if (!item) return;

    if (item.cart_item_id) {
      try {
        await updateCartItemApi(item.cart_item_id, newQuantity);
        await loadCart();
        return;
      } catch (err) {
        console.warn("Cart update fallback:", err);
      }
    }

    setCart((prev) =>
      prev.map((c) =>
        (c.cart_item_id === cartItemIdOrProdId || c.id === cartItemIdOrProdId)
          ? { ...c, quantity: newQuantity }
          : c
      )
    );
  };

  const removeFromCart = async (cartItemIdOrProdId) => {
    const item = cart.find((c) => c.cart_item_id === cartItemIdOrProdId || c.id === cartItemIdOrProdId);
    if (!item) return;

    if (item.cart_item_id) {
      try {
        await removeCartItemApi(item.cart_item_id);
        await loadCart();
        return;
      } catch (err) {
        console.warn("Cart remove fallback:", err);
      }
    }

    setCart((prev) => prev.filter((c) => c.cart_item_id !== cartItemIdOrProdId && c.id !== cartItemIdOrProdId));
  };

  const clearCart = async () => {
    try {
      await clearCartApi();
    } catch (err) {
      console.warn("Clear cart notice:", err);
    }
    setCart([]);
  };

  return (
    <ProductContext.Provider
      value={{
        products,
        categories,
        cart,
        setCart,
        loading,
        addProduct,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        removeFromCatalogue,
        refreshProducts: loadProductsAndCategories,
        refreshCart: loadCart,
        clearCart,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useProducts = () => useContext(ProductContext);
