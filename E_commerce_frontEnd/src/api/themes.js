import { apiFetch } from './client';

export async function createThemeApi(name, css) {
  return await apiFetch('/themes', {
    method: 'POST',
    body: JSON.stringify({ name, css }),
  });
}

export async function fetchMyThemesApi() {
  return await apiFetch('/themes/mine');
}

export async function fetchAdminThemesApi() {
  return await apiFetch('/admin/themes');
}

export async function importAdminThemeBundleApi(bundle) {
  return await apiFetch('/admin/themes/import', {
    method: 'POST',
    body: JSON.stringify({ bundle }),
  });
}
