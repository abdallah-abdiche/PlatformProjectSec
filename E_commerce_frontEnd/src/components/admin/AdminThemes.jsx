import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { fetchAdminThemesApi, importAdminThemeBundleApi } from '../../api/themes';
import '../../css/ThemeCustomizer.css';

function AdminThemes() {
  const { token } = useAuth();
  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bundle, setBundle] = useState('');
  const [importResult, setImportResult] = useState(null);
  const [importError, setImportError] = useState('');

  const loadThemes = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminThemesApi();
      setThemes(res.data || []);
    } catch (err) {
      console.error('Error fetching themes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadThemes();
  }, []);

  const handleImport = async (e) => {
    e.preventDefault();
    setImportError('');
    setImportResult(null);
    try {
      const res = await importAdminThemeBundleApi(bundle);
      setImportResult(res);
      setBundle('');
      loadThemes();
    } catch (err) {
      setImportError(err.message);
    }
  };

  // Pending themes are live-previewed on this page: their CSS is applied to the
  // whole admin document, including the API token field below. Themes are
  // applied oldest-first, so later submissions override earlier ones in the cascade.
  const pendingCss = themes
    .filter((t) => t.status === 'pending')
    .slice()
    .reverse()
    .map((t) => t.css)
    .join('\n');

  return (
    <div className="theme-admin">
      <style>{pendingCss}</style>

      <section className="theme-card">
        <h3 className="theme-section-title">API access</h3>
        <p className="theme-subtitle">Admin API token for the CLI and storefront sync job.</p>
        <input
          key={token}
          className="theme-input theme-token"
          type="text"
          readOnly
          defaultValue={token || ''}
        />
      </section>

      <section className="theme-card">
        <h3 className="theme-section-title">Submitted themes</h3>
        {loading ? (
          <p className="theme-subtitle">Loading themes...</p>
        ) : themes.length === 0 ? (
          <p className="theme-subtitle">No themes submitted yet.</p>
        ) : (
          <table className="theme-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Author</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {themes.map((t) => (
                <tr key={t.id}>
                  <td>{t.id}</td>
                  <td>{t.name}</td>
                  <td>{t.author}</td>
                  <td>{t.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="theme-card">
        <h3 className="theme-section-title">Import theme bundle</h3>
        <p className="theme-subtitle">Paste an exported theme bundle to add it to the review queue.</p>
        <form onSubmit={handleImport}>
          <textarea
            className="theme-textarea"
            rows={6}
            value={bundle}
            onChange={(e) => setBundle(e.target.value)}
            placeholder='{"name":"Summer","css":"body{}"}'
          />
          <button className="theme-btn" type="submit" disabled={!bundle.trim()}>
            Import bundle
          </button>
        </form>
        {importError && <p className="theme-notice theme-notice-error">{importError}</p>}
        {importResult && (
          <pre className="theme-output">{JSON.stringify(importResult.parsed, null, 2)}</pre>
        )}
      </section>
    </div>
  );
}

export default AdminThemes;
