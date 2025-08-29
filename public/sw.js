// Empty service worker to prevent errors
// This file exists to satisfy any cached service worker registrations

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', () => {
  self.clients.claim();
});

// Handle fetch events with proper Response objects
self.addEventListener('fetch', (event) => {
  // Let the browser handle all fetch requests normally
  return;
});