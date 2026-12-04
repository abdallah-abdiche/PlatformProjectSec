import { useEffect, useRef } from 'react';

const DEFAULT_SETTINGS = {
  position: 'top',
};

const DEFAULT_MESSAGE = 'Free shipping on orders over $100 — use code WELCOME10';

// Display preferences can be passed as a JSON URL parameter, e.g.
//   /?prefs={"message":"Hello"}
function readPrefsFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('prefs');
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

// Store-wide announcement bar, built on the legacy jQuery bundle.
// Intentionally vulnerable: jQuery 3.3.1's deep $.extend() copies an own
// "__proto__" key onto Object.prototype (CVE-2019-11358). The merged
// `settings.message` then falls through to the polluted prototype and is
// written with .html(), which is a DOM XSS sink.
function AnnouncementBar() {
  const barRef = useRef(null);

  useEffect(() => {
    const settings = window.$.extend(true, {}, DEFAULT_SETTINGS, readPrefsFromUrl());
    const message = settings.message || DEFAULT_MESSAGE;
    window.$(barRef.current).html(message);
  }, []);

  return <div ref={barRef} className="announcement-bar" />;
}

export default AnnouncementBar;
