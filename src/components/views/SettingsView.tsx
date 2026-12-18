import { useState } from 'react';

interface SettingsViewProps {
  theme: 'light' | 'dark';
  isOnline: boolean;
  canInstall: boolean;
  onSetTheme: (theme: 'light' | 'dark') => void;
  onTriggerInstall: () => void;
  onClearHistory: () => void;
}

export function SettingsView({
  theme,
  isOnline,
  canInstall,
  onSetTheme,
  onTriggerInstall,
  onClearHistory,
}: SettingsViewProps) {
  const [cacheStatusMsg, setCacheStatusMsg] = useState<string>('');
  const [isStandalone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  });

  const handleCheckCache = async () => {
    if (!('caches' in window)) {
      setCacheStatusMsg(
        'Cache Storage is unavailable in this browser context. Serve over HTTP/HTTPS to use offline PWA caching.'
      );
      return;
    }
    try {
      const keys = await caches.keys();
      if (!keys.length) {
        setCacheStatusMsg(
          'Service worker is registering or no cache populated yet. Reload once online to precache 1BMATS101 assets.'
        );
        return;
      }
      let totalFiles = 0;
      for (const k of keys) {
        const cache = await caches.open(k);
        const reqs = await cache.keys();
        totalFiles += reqs.length;
      }
      setCacheStatusMsg(
        `Verified ${totalFiles} cached asset(s) across ${keys.join(', ')} for offline use.`
      );
    } catch {
      setCacheStatusMsg('Could not inspect Cache Storage in this context.');
    }
  };

  return (
    <section id="settingsView">
      <div className="page-header">
        <div>
          <h2>Settings &amp; App Installation</h2>
          <p>Appearance, installable PWA setup, offline cache status, and input guide</p>
        </div>
      </div>

      <div className="panel">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '10px',
          }}
        >
          <div>
            <h3 style={{ margin: 0 }}>Install Maths Mayhem 2.0 (PWA)</h3>
            <p className="fb-note" style={{ margin: '3px 0 0' }}>
              Install directly from Chrome or Edge without downloading an APK file.
            </p>
          </div>
          <span className="pill">
            {isStandalone
              ? 'Installed · Standalone App'
              : isOnline
                ? 'Online · PWA Ready'
                : 'Offline Mode Active'}
          </span>
        </div>

        <div className="actions-row" style={{ marginTop: '10px' }}>
          {canInstall ? (
            <button type="button" className="btn" onClick={onTriggerInstall}>
              Install App
            </button>
          ) : (
            <button type="button" className="btn alt" disabled>
              {isStandalone ? 'App Already Installed' : 'Use Browser Menu to Install'}
            </button>
          )}
          <button type="button" className="btn alt" onClick={handleCheckCache}>
            Verify Offline Cache
          </button>
        </div>

        {cacheStatusMsg && (
          <div className="fb-note" style={{ marginTop: '10px' }}>
            {cacheStatusMsg}
          </div>
        )}
      </div>

      <div className="panel" style={{ marginTop: '16px' }}>
        <h3>Appearance &amp; Storage</h3>
        <div className="setting-row">
          <div>
            <strong>Color Theme</strong>
            <p className="fb-note" style={{ margin: '2px 0 0' }}>
              Switch between Light Mode (Warm Cream) and Dark Mode (Deep Wine) across all
              workspaces.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className={`btn sm${theme === 'light' ? '' : ' alt'}`}
              onClick={() => onSetTheme('light')}
            >
              Light Mode
            </button>
            <button
              type="button"
              className={`btn sm${theme === 'dark' ? '' : ' alt'}`}
              onClick={() => onSetTheme('dark')}
            >
              Dark Mode
            </button>
          </div>
        </div>

        <div className="setting-row">
          <div>
            <strong>Saved History</strong>
            <p className="fb-note" style={{ margin: '2px 0 0' }}>
              Remove locally stored problem history from this browser.
            </p>
          </div>
          <button type="button" className="btn alt sm" onClick={onClearHistory}>
            Clear History
          </button>
        </div>
      </div>

      <div className="ab">
        <div className="card">
          <h3>Android Chrome Installation Guide</h3>
          <ul>
            <li>
              <b>Step 1:</b> Open Maths Mayhem 2.0 in <b>Google Chrome on Android</b> while online.
            </li>
            <li>
              <b>Step 2:</b> Tap the <b>Install App</b> button above when shown, or tap Chrome’s{' '}
              <b>⋮ Menu</b> → <b>Add to Home screen</b> / <b>Install app</b>.
            </li>
            <li>
              <b>Step 3:</b> Confirm <b>Install</b>. The app launches full-screen from your home
              screen with the Burgundy &amp; Gold icon—no APK needed.
            </li>
            <li>
              <b>Desktop / iOS:</b> Chrome/Edge address-bar install icon on Windows/Mac; Safari
              Share → <b>Add to Home Screen</b> on iPhone/iPad.
            </li>
            <li>
              <b>Offline note:</b> Once loaded and cached, all 17 solvers, Practice questions,
              Formula Sheet, and local History work offline; PDF export works locally using cached
              KaTeX fonts.
            </li>
          </ul>
        </div>
        <div className="card">
          <h3>Typing Tips for Expressions</h3>
          <ul>
            <li>
              Powers: <code>x^2</code> or <code>x**2</code>
            </li>
            <li>
              Multiply: <code>3*x*y</code> (<code>3xy</code> also works)
            </li>
            <li>
              Functions: <code>sin(x)</code>, <code>cos(y)</code>, <code>exp(x)</code>,{' '}
              <code>log(x)</code>, <code>sqrt(x)</code>
            </li>
            <li>
              Polar / Angles: type <code>theta</code>, <code>phi</code>, <code>pi/3</code>
            </li>
            <li>
              Matrices: enter one row per line, values separated by spaces or commas (fractions
              like <code>1/2</code> supported).
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
