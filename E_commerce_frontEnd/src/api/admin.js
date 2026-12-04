import { apiFetch } from './client';
export {
  exportStoreJson,
  importStoreJson,
  resetStoreFromJson,
} from '../data/storeService';

export async function uploadImageApi(fileOrBase64) {
  if (fileOrBase64 instanceof File) {
    const formData = new FormData();
    formData.append('image', fileOrBase64);

    const token = localStorage.getItem('auth_token');
    const response = await fetch('http://localhost:8000/api/upload', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Image upload failed');
    }
    return data;
  } else {
    return await apiFetch('/upload', {
      method: 'POST',
      body: JSON.stringify({ image_base64: fileOrBase64 }),
    });
  }
}

export async function fetchAdminAnalytics() {
  return await apiFetch('/admin/analytics/overview');
}

export async function fetchAdminProducts(params = {}) {
  const query = new URLSearchParams(params).toString();
  return await apiFetch(`/admin/products${query ? '?' + query : ''}`);
}

export async function createAdminProduct(productData) {
  return await apiFetch('/admin/products', {
    method: 'POST',
    body: JSON.stringify(productData),
  });
}

export async function updateAdminProduct(id, productData) {
  return await apiFetch(`/admin/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(productData),
  });
}

export async function deleteAdminProduct(id) {
  return await apiFetch(`/admin/products/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminCategories() {
  return await apiFetch('/admin/categories');
}

export async function createAdminCategory(categoryData) {
  return await apiFetch('/admin/categories', {
    method: 'POST',
    body: JSON.stringify(categoryData),
  });
}

export async function updateAdminCategory(id, categoryData) {
  return await apiFetch(`/admin/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(categoryData),
  });
}

export async function deleteAdminCategory(id) {
  return await apiFetch(`/admin/categories/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminOrders(params = {}) {
  const query = new URLSearchParams(params).toString();
  return await apiFetch(`/admin/orders${query ? '?' + query : ''}`);
}

export async function fetchAdminOrderDetails(id) {
  return await apiFetch(`/admin/orders/${id}`);
}

export async function updateAdminOrderStatus(id, statusData) {
  return await apiFetch(`/admin/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(statusData),
  });
}

export async function fetchAdminCustomers(params = {}) {
  const query = new URLSearchParams(params).toString();
  return await apiFetch(`/admin/customers${query ? '?' + query : ''}`);
}

export async function toggleAdminCustomerStatus(id) {
  return await apiFetch(`/admin/customers/${id}/status`, {
    method: 'PATCH',
  });
}
