import { withPythonApi } from './client';
import { getStoreDb } from '../data/storeService';

export async function fetchCategories() {
  return await withPythonApi('/categories', { method: 'GET' }, async () => {
    const db = await getStoreDb();
    const active = db.categories
      .filter((c) => c.is_active !== false)
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    return { data: active };
  });
}
