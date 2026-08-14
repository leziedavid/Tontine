"use client";

import { useCallback, useEffect, useState } from "react";
import { getToken } from "firebase/messaging";
import { getFirebaseMessaging, buildServiceWorkerUrl, isFirebaseConfigured } from "@/lib/firebase";
import { subscribePush, togglePushSubscription, getMyPushSubscriptions } from "@/lib/api";

type PushPermission = "default" | "granted" | "denied" | "unsupported";

/** Reproduit le workflow push d'in-search (permission -> subscribe -> toggle) sur FCM. */
export function usePushNotifications() {
    const [permission, setPermission] = useState<PushPermission>("default");
    const [loading, setLoading] = useState(false);
    const [isEnabled, setIsEnabled] = useState(false);
    const [lastError, setLastError] = useState<string | null>(null);
    const [currentToken, setCurrentToken] = useState<string | null>(null);

    const isSupported =
        typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;

    useEffect(() => {
        setPermission(isSupported ? (Notification.permission as PushPermission) : "unsupported");
    }, [isSupported]);

    // L'état affiché vient du backend (au moins un abonnement isActive), pas seulement de
    // Notification.permission — un utilisateur peut avoir autorisé le navigateur mais
    // désactivé côté app, ou avoir changé d'appareil.
    const refreshStatus = useCallback(async () => {
        if (!isSupported) return;
        try {
            const res = await getMyPushSubscriptions();
            setIsEnabled((res.data ?? []).some((s) => s.isActive));
        } catch {
            // silencieux : ne bloque pas l'affichage de la page Paramètres
        }
    }, [isSupported]);

    useEffect(() => {
        refreshStatus();
    }, [refreshStatus]);

    const subscribe = useCallback(async () => {
        if (!isSupported) {
            setLastError("Les notifications ne sont pas supportées par ce navigateur.");
            return;
        }
        if (!isFirebaseConfigured) {
            setLastError("Notifications push non configurées côté serveur pour le moment.");
            return;
        }
        setLoading(true);
        setLastError(null);
        try {
            const perm = await Notification.requestPermission();
            setPermission(perm as PushPermission);
            if (perm !== "granted") {
                setLastError(perm === "denied" ? "Notifications bloquées dans les réglages du navigateur." : "Permission non accordée.");
                return;
            }

            const registration = await navigator.serviceWorker.register(buildServiceWorkerUrl(), { updateViaCache: "none" });
            await navigator.serviceWorker.ready;

            const messaging = await getFirebaseMessaging();
            if (!messaging) {
                setLastError("Notifications push indisponibles sur cet appareil.");
                return;
            }

            const token = await getToken(messaging, {
                vapidKey: process.env.NEXT_PUBLIC_VAPID_KEY,
                serviceWorkerRegistration: registration,
            });
            if (!token) {
                setLastError("Impossible d'obtenir un identifiant de notification.");
                return;
            }

            setCurrentToken(token);
            await subscribePush({ token, device: navigator.userAgent });
            setIsEnabled(true);
        } catch {
            setLastError("Impossible d'activer les notifications.");
        } finally {
            setLoading(false);
        }
    }, [isSupported]);

    const unsubscribe = useCallback(async () => {
        setLoading(true);
        setLastError(null);
        try {
            if (currentToken) {
                await togglePushSubscription(currentToken, false);
            } else {
                const res = await getMyPushSubscriptions();
                await Promise.all((res.data ?? []).filter((s) => s.isActive).map((s) => togglePushSubscription(s.token, false)));
            }
            setIsEnabled(false);
        } catch {
            setLastError("Impossible de désactiver les notifications.");
        } finally {
            setLoading(false);
        }
    }, [currentToken]);

    return { permission, isSupported, isEnabled, loading, lastError, subscribe, unsubscribe };
}
