import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { createThemeApi, fetchMyThemesApi } from '../api/themes';
import '../css/ThemeCustomizer.css';

function ThemeCustomizer() {
  const { user, openAuthModal } = useAuth();
  const [name, setName] = useState('');
  const [css, setCss] = useState('');
  const [mine, setMine] = useState([]);
  const [notice, setNotice] = useState(null);

  const loadMine = async () => {
    try {
      const res = await fetchMyThemesApi();
      setMine(res.data || []);
    } catch (err) {
      console.error('Error loading themes:', err);
    }
  };

  useEffect(() => {
    if (user) loadMine();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setNotice(null);
    try {
      await createThemeApi(name, css);
      setNotice({ type: 'success', text: 'Theme submitted for review.' });
      setName('');
      setCss('');
      loadMine();
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  };

  if (!user) {
    return (
      <div className="theme-page">
        <h1 className="theme-title">Theme Customizer</h1>
        <p className="theme-subtitle">Sign in to design and submit a storefront theme.</p>
        <button className="theme-btn" onClick={() => openAuthModal('login')}>Sign in</button>
      </div>
    );
  }

  return (
    <div className="theme-page">
      {/* Live preview: the CSS being typed applies to the page as you write it. */}
      <style>{css}</style>
      <h1 className="theme-title">Theme Customizer</h1>
      <p className="theme-subtitle">
        Write custom CSS to restyle the storefront. Submitted themes are reviewed by the store team.
      </p>

      <form className="theme-form" onSubmit={handleSubmit}>
        <input
          className="theme-input"
          type="text"
          placeholder="Theme name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <textarea
          className="theme-textarea"
          rows={14}
          placeholder={'.hero-title {\n  color: #c9a227;\n}'}
          value={css}
          onChange={(e) => setCss(e.target.value)}
        />
        <button className="theme-btn" type="submit" disabled={!css.trim()}>
          Submit theme
        </button>
      </form>

      {notice && (
        <p className={`theme-notice theme-notice-${notice.type}`}>{notice.text}</p>
      )}

      <h2 className="theme-section-title">My submissions</h2>
      {mine.length === 0 ? (
        <p className="theme-subtitle">You have not submitted any themes yet.</p>
      ) : (
        <ul className="theme-list">
          {mine.map((t) => (
            <li key={t.id}>
              <strong>{t.name}</strong> — {t.status} — {new Date(t.created_at).toLocaleString()}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ThemeCustomizer;
