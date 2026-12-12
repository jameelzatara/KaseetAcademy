import { createRoot } from 'react-dom/client';
import { useEffect } from 'react';

import App from './App';
import { reloadForNewVersion } from './components/RouteLoadState';

import './index.css';
import './theme.css';
import './brand.css';
import { installSpotlight } from './lib/spotlight';

installSpotlight();

performance.mark('kaseet:js-ready');
// Vite fires this when a page's files from an older deploy are gone: load the new version.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});
function Boot() {
  useEffect(() => {
    document.documentElement.setAttribute('data-app-mounted', '');
    requestAnimationFrame(() => document.documentElement.setAttribute('data-theme-ready', ''));
    performance.mark('kaseet:mounted');
    if (performance.getEntriesByName('kaseet:html').length)
      performance.measure('kaseet:html-to-mount', 'kaseet:html', 'kaseet:mounted');
  }, []);
  return <App />;
}
createRoot(document.getElementById('root')!).render(<Boot />);
