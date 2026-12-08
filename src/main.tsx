import '@vitejs/plugin-react/preamble';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
  });
} else if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  (async () => {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations
          .filter((reg) => {
            const url = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || '';
            return !url.endsWith('/dev-pwa-sw.js');
          })
          .map((reg) => reg.unregister()),
      );
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(
          keys.filter((key) => key.startsWith('workbox-')).map((key) => caches.delete(key)),
        );
      }
      await navigator.serviceWorker.register('/dev-pwa-sw.js', { scope: '/' });
    } catch {
      // Ignore SW registration errors in dev
    }
  })();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
