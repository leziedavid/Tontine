import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getMessaging, isSupported, Messaging } from "firebase/messaging";

// Ces valeurs sont publiques par nature côté Firebase Web (la sécurité vient des règles
// serveur, pas du secret de la config) — c'est pourquoi on peut les faire transiter dans
// l'URL du service worker (voir buildServiceWorkerUrl) sans risque.
const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export const isFirebaseConfigured = Boolean(
    firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId && firebaseConfig.messagingSenderId,
);

let app: FirebaseApp | null = null;

function getFirebaseApp(): FirebaseApp | null {
    if (!isFirebaseConfigured) return null;
    if (!app) {
        app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    }
    return app;
}

export async function getFirebaseMessaging(): Promise<Messaging | null> {
    if (typeof window === "undefined") return null;
    const firebaseApp = getFirebaseApp();
    if (!firebaseApp) return null;
    const supported = await isSupported().catch(() => false);
    if (!supported) return null;
    return getMessaging(firebaseApp);
}

/**
 * Un service worker (fichier statique dans /public) ne peut pas lire process.env au runtime —
 * la config Firebase lui est donc passée en query string à l'enregistrement, et
 * firebase-messaging-sw.js la relit depuis self.location.search.
 */
export function buildServiceWorkerUrl(): string {
    const params = new URLSearchParams(firebaseConfig);
    return `/firebase-messaging-sw.js?${params.toString()}`;
}
