import {
  getStoreDb,
  saveStoreDb,
  getUserIdFromToken,
} from '../data/storeService';
import { getAuthToken, withPythonApi } from './client';
import { fetchCart, clearCartApi } from './cart';

export async function processCheckoutApi(checkoutData) {
  return await withPythonApi(
    '/checkout',
    { method: 'POST', body: JSON.stringify(checkoutData) },
    async () => {
      const db = await getStoreDb();
      const cartRes = await fetchCart();
      const cartItems = cartRes.cart?.items || [];

      if (cartItems.length === 0) {
        throw new Error('Your cart is empty.');
      }

      const orderItems = cartItems.map((ci) => {
        const unitPrice = parseFloat(ci.unit_price || 0);
        const qty = parseInt(ci.quantity || 1, 10);
        return {
          product_id: ci.product_id,
          variant_id: ci.product_variant_id,
          product_name_snapshot: ci.product?.name || 'Product',
          quantity: qty,
          unit_price: unitPrice,
          line_total: Number((unitPrice * qty).toFixed(2)),
        };
      });

      const subtotal = orderItems.reduce((sum, it) => sum + it.line_total, 0);
      const shipping = subtotal > 100 ? 0 : 15;
      const tax = subtotal * 0.05;
      const grandTotal = Number((subtotal + shipping + tax).toFixed(2));

      for (const item of orderItems) {
        const prod = db.products.find((p) => Number(p.id) === Number(item.product_id));
        if (prod && Array.isArray(prod.variants)) {
          const variant = prod.variants.find((v) => Number(v.id) === Number(item.variant_id));
          if (variant) {
            variant.stock = Math.max(0, (variant.stock || 0) - item.quantity);
          }
        }
      }

      const userId = getUserIdFromToken(getAuthToken());
      const nextId = db.orders.reduce((max, o) => Math.max(max, Number(o.id) || 0), 1000) + 1;
      const orderNumber = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;

      const newOrder = {
        id: nextId,
        order_number: orderNumber,
        user_id: userId || null,
        email: checkoutData.email,
        shipping_first_name: checkoutData.shipping_first_name,
        shipping_last_name: checkoutData.shipping_last_name,
        shippingAddress: {
          address_line1: checkoutData.shipping_address_line1,
          city: checkoutData.shipping_city,
          postal_code: checkoutData.shipping_postal_code,
          country: checkoutData.shipping_country || 'US',
        },
        payment_method: checkoutData.payment_method || 'cod',
        payment_status: checkoutData.payment_method === 'card' ? 'paid' : 'pending',
        status: 'pending',
        grand_total: grandTotal,
        created_at: new Date().toISOString(),
        items: orderItems,
      };

      db.orders = [newOrder, ...db.orders];
      await saveStoreDb(db);
      await clearCartApi();

      return { order: newOrder };
    }
  );
}
