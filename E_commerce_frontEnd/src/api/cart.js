import {
  getStoreDb,
  hydrateProduct,
  getCartKey,
  readRawCart,
  writeRawCart,
  getUserIdFromToken,
} from '../data/storeService';
import { getAuthToken, getSessionToken, withPythonApi } from './client';

function resolveCurrentCartKey() {
  return getCartKey(getAuthToken(), getSessionToken());
}

function hydrateCartItems(rawItems, db) {
  return rawItems
    .map((ci) => {
      const prod = db.products.find((p) => Number(p.id) === Number(ci.product_id));
      if (!prod) return null;
      const hydratedProd = hydrateProduct(prod, db.categories);
      const variants = hydratedProd.variants || [];
      const variant =
        variants.find((v) => Number(v.id) === Number(ci.product_variant_id)) ||
        variants[0] ||
        null;
      const unitPrice = variant?.price ?? hydratedProd.base_price ?? 0;

      return {
        id: ci.id,
        product_id: hydratedProd.id,
        product_variant_id: variant?.id || ci.product_variant_id,
        quantity: ci.quantity,
        unit_price: unitPrice,
        product: hydratedProd,
        variant: variant ? { ...variant, product: hydratedProd } : null,
      };
    })
    .filter(Boolean);
}

async function localFetchCart() {
  const db = await getStoreDb();
  const key = resolveCurrentCartKey();
  const rawItems = readRawCart(key);
  return {
    cart: {
      items: hydrateCartItems(rawItems, db),
    },
  };
}

export async function fetchCart() {
  return await withPythonApi('/cart', { method: 'GET' }, localFetchCart);
}

export async function addToCartApi(productVariantId, quantity = 1, productId = null) {
  return await withPythonApi(
    '/cart/items',
    {
      method: 'POST',
      body: JSON.stringify({
        product_variant_id: productVariantId,
        product_id: productId,
        quantity,
      }),
    },
    async () => {
      const db = await getStoreDb();
      let matchedProd = null;
      let matchedVariant = null;

      for (const prod of db.products) {
        if (productId && Number(prod.id) === Number(productId)) {
          matchedProd = prod;
          matchedVariant =
            (prod.variants || []).find((v) => Number(v.id) === Number(productVariantId)) ||
            (prod.variants && prod.variants[0]) ||
            null;
          break;
        }
        const foundVar = (prod.variants || []).find(
          (v) => Number(v.id) === Number(productVariantId)
        );
        if (foundVar) {
          matchedProd = prod;
          matchedVariant = foundVar;
          break;
        }
      }

      if (!matchedProd) {
        throw new Error('Product not found in catalogue.');
      }

      const key = resolveCurrentCartKey();
      const rawItems = readRawCart(key);
      const variantId = matchedVariant?.id || productVariantId || 1;
      const existing = rawItems.find(
        (item) =>
          Number(item.product_id) === Number(matchedProd.id) &&
          Number(item.product_variant_id) === Number(variantId)
      );

      if (existing) {
        existing.quantity += Number(quantity);
      } else {
        rawItems.push({
          id: Date.now() + Math.floor(Math.random() * 1000),
          product_id: matchedProd.id,
          product_variant_id: variantId,
          quantity: Number(quantity),
        });
      }

      writeRawCart(key, rawItems);
      return await localFetchCart();
    }
  );
}

export async function updateCartItemApi(cartItemId, quantity) {
  return await withPythonApi(
    `/cart/items/${cartItemId}`,
    { method: 'PATCH', body: JSON.stringify({ quantity }) },
    async () => {
      const key = resolveCurrentCartKey();
      let rawItems = readRawCart(key);
      if (quantity <= 0) {
        rawItems = rawItems.filter((item) => Number(item.id) !== Number(cartItemId));
      } else {
        rawItems = rawItems.map((item) =>
          Number(item.id) === Number(cartItemId) ? { ...item, quantity: Number(quantity) } : item
        );
      }
      writeRawCart(key, rawItems);
      return { success: true };
    }
  );
}

export async function removeCartItemApi(cartItemId) {
  return await withPythonApi(
    `/cart/items/${cartItemId}`,
    { method: 'DELETE' },
    async () => {
      const key = resolveCurrentCartKey();
      const rawItems = readRawCart(key).filter(
        (item) => Number(item.id) !== Number(cartItemId)
      );
      writeRawCart(key, rawItems);
      return { success: true };
    }
  );
}

export async function clearCartApi() {
  return await withPythonApi('/cart', { method: 'DELETE' }, async () => {
    const key = resolveCurrentCartKey();
    writeRawCart(key, []);
    return { success: true };
  });
}

export async function mergeCartApi(sessionToken) {
  return await withPythonApi(
    '/cart/merge',
    { method: 'POST', body: JSON.stringify({ session_token: sessionToken }) },
    async () => {
      const userId = getUserIdFromToken(getAuthToken());
      if (!userId || !sessionToken) return { success: true };

      const guestKey = `guest_${sessionToken}`;
      const userKey = `user_${userId}`;
      const guestItems = readRawCart(guestKey);
      if (guestItems.length === 0) return { success: true };

      const userItems = readRawCart(userKey);
      for (const gItem of guestItems) {
        const existing = userItems.find(
          (u) =>
            Number(u.product_id) === Number(gItem.product_id) &&
            Number(u.product_variant_id) === Number(gItem.product_variant_id)
        );
        if (existing) {
          existing.quantity += gItem.quantity;
        } else {
          userItems.push(gItem);
        }
      }

      writeRawCart(userKey, userItems);
      writeRawCart(guestKey, []);
      return { success: true };
    }
  );
}
