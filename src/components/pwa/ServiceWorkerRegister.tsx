'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    if (process.env.NODE_ENV === 'production') {
      // En producción: registrar el Service Worker PWA
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((registration) => {
            console.log('Teodos PWA ServiceWorker registrado:', registration.scope);
          })
          .catch((err) => {
            console.warn('Error registrando ServiceWorker:', err);
          });
      });
    } else {
      // En desarrollo (next dev): desregistrar service workers previos y purgar cachés
      // para evitar que el navegador solicite chunks hash 404 de compilaciones anteriores
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister().then((success) => {
            if (success) console.log('ServiceWorker previo desregistrado para modo desarrollo');
          });
        }
      });

      if ('caches' in window) {
        caches.keys().then((keys) => {
          keys.forEach((key) => caches.delete(key));
        });
      }
    }
  }, []);

  return null;
}
