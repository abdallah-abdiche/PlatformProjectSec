import { withPythonApi } from './client';
import { getStoreDb, saveStoreDb, hydrateProduct, slugify } from '../data/storeService';

export async function fetchProducts(params = {}) {
  const query = new URLSearchParams();
  if (params.category_id) query.append('filter[category_id]', params.category_id);
  if (params.search) query.append('filter[search]', params.search);
  if (params.sort) query.append('sort', params.sort);
  if (params.per_page) query.append('per_page', params.per_page);
  const qs = query.toString();
  const endpoint = qs ? `/products?${qs}` : '/products';

  return await withPythonApi(endpoint, { method: 'GET' }, async () => {
    const db = await getStoreDb();
    let list = db.products
      .filter((p) => p.is_active !== false)
      .map((p) => hydrateProduct(p, db.categories));

    if (params.category_id) {
      list = list.filter((p) => Number(p.category_id) === Number(params.category_id));
    }

    if (params.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
      );
    }

    if (params.sort === 'price_asc') {
      list.sort((a, b) => a.base_price - b.base_price);
    } else if (params.sort === 'price_desc') {
      list.sort((a, b) => b.base_price - a.base_price);
    } else if (params.sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    if (params.per_page) {
      list = list.slice(0, Number(params.per_page));
    }

    return { data: list };
  });
}

export async function fetchProductBySlug(slug) {
  return await withPythonApi(`/products/${slug}`, { method: 'GET' }, async () => {
    const db = await getStoreDb();
    const found = db.products.find(
      (p) => p.slug === slug || String(p.id) === String(slug)
    );
    if (!found) {
      throw new Error('Product not found');
    }
    return { data: hydrateProduct(found, db.categories) };
  });
}

export async function createProductApi(productData) {
  return await withPythonApi(
    '/admin/products',
    { method: 'POST', body: JSON.stringify(productData) },
    async () => {
      const db = await getStoreDb();
      const nextProdId =
        db.products.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0) + 1;

      let categoryId = productData.category_id ? Number(productData.category_id) : null;
      if (!categoryId && productData.category) {
        const catName = String(productData.category).trim();
        const existingCat = db.categories.find(
          (c) => c.name.toLowerCase() === catName.toLowerCase()
        );
        if (existingCat) {
          categoryId = existingCat.id;
        } else if (catName) {
          const nextCatId =
            db.categories.reduce((max, c) => Math.max(max, Number(c.id) || 0), 0) + 1;
          db.categories.push({
            id: nextCatId,
            name: catName,
            slug: slugify(catName),
            description: `${catName} collection`,
            sort_order: db.categories.length + 1,
            is_active: true,
          });
          categoryId = nextCatId;
        }
      }

      const price = parseFloat(productData.base_price ?? productData.price ?? 0);
      const stock = parseInt(productData.stock ?? productData.quantity ?? 10, 10);
      const imgUrl = productData.img || productData.primary_image || '/product.jpg';
      const baseSlug = slugify(productData.name) || `product-${nextProdId}`;

      const newProduct = {
        id: nextProdId,
        name: productData.name,
        slug: `${baseSlug}-${nextProdId}`,
        base_price: price,
        compare_price: productData.compare_price ? parseFloat(productData.compare_price) : null,
        category_id: categoryId,
        short_description: productData.short_description || productData.description || '',
        description: productData.description || '',
        primary_image: imgUrl,
        is_active: productData.is_active !== false,
        variants:
          Array.isArray(productData.variants) && productData.variants.length > 0
            ? productData.variants
            : [
                {
                  id: nextProdId * 100 + 1,
                  sku: `SKU-${Date.now()}`,
                  price,
                  stock,
                  attributes: { Edition: 'Standard' },
                },
              ],
        images: [{ url: imgUrl, is_primary: true }],
      };

      db.products = [newProduct, ...db.products];
      await saveStoreDb(db);
      return { data: hydrateProduct(newProduct, db.categories) };
    }
  );
}

export async function deleteProductApi(id) {
  return await withPythonApi(
    `/admin/products/${id}`,
    { method: 'DELETE' },
    async () => {
      const db = await getStoreDb();
      db.products = db.products.filter((p) => Number(p.id) !== Number(id));
      await saveStoreDb(db);
      return { success: true };
    }
  );
}
