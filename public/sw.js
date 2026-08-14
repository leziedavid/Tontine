// Service worker minimal — fiabilise l'événement beforeinstallprompt sur Chrome/Edge
// (un SW enregistré fait partie des critères d'installabilité). Aucune stratégie de
// cache/offline : ni in-seach ni ce projet n'en ont besoin pour l'instant.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
