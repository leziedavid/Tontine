// Service worker dédié à Firebase Cloud Messaging — séparé de sw.js (installabilité PWA) car
// FCM a besoin de son propre cycle de vie/scope pour getToken()/onBackgroundMessage. La config
// Firebase ne peut pas être lue depuis process.env ici (fichier statique) : elle est passée en
// query string à l'enregistrement, voir src/lib/firebase.ts#buildServiceWorkerUrl.
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.0/firebase-messaging-compat.js");

const params = new URL(self.location.href).searchParams;
const firebaseConfig = {
    apiKey: params.get("apiKey"),
    authDomain: params.get("authDomain"),
    projectId: params.get("projectId"),
    storageBucket: params.get("storageBucket"),
    messagingSenderId: params.get("messagingSenderId"),
    appId: params.get("appId"),
};

if (firebaseConfig.apiKey) {
    firebase.initializeApp(firebaseConfig);
    const messaging = firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
        const title = payload.notification?.title || payload.data?.title || "Tontine";
        const body = payload.notification?.body || payload.data?.body || "";
        self.registration.showNotification(title, {
            body,
            icon: "/icons/icon-192.png",
            data: payload.data || {},
        });
    });
}

self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const url = event.notification.data?.url || "/dashboard";
    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsArr) => {
            const existing = clientsArr.find((c) => c.url.includes(url));
            if (existing) return existing.focus();
            return self.clients.openWindow(url);
        }),
    );
});
