import { createRoot } from 'react-dom/client';
import { useEffect } from 'react';

import App from './App';

import './index.css';

performance.mark('kaseet:js-ready');
function Boot() {
  useEffect(() => {
    document.documentElement.setAttribute('data-app-mounted', '');
    performance.mark('kaseet:mounted');
    if (performance.getEntriesByName('kaseet:html').length)
      performance.measure('kaseet:html-to-mount', 'kaseet:html', 'kaseet:mounted');
  }, []);
  return <App />;
}
createRoot(document.getElementById('root')!).render(<Boot />);
