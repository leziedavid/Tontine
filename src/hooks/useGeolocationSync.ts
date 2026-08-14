"use client";

import { useEffect } from "react";
import { updateMyLocation } from "@/lib/api";

const LAST_SENT_KEY = "tontine-last-location-sync";
const MIN_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6h — évite d'envoyer une requête à chaque navigation.

function dueForSync(): boolean {
    const last = localStorage.getItem(LAST_SENT_KEY);
    if (!last) return true;
    return Date.now() - Number(last) > MIN_INTERVAL_MS;
}

/**
 * Capture et envoie la position au backend au démarrage de session, au plus une fois toutes
 * les MIN_INTERVAL_MS — jamais de prompt répété, jamais d'erreur visible si l'utilisateur
 * refuse ou si le navigateur ne supporte pas la géolocalisation (dégradation silencieuse).
 */
export function useGeolocationSync(enabled: boolean): void {
    useEffect(() => {
        if (!enabled) return;
        if (typeof window === "undefined" || !("geolocation" in navigator)) return;
        if (!dueForSync()) return;

        let cancelled = false;

        const capture = () => {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    if (cancelled) return;
                    localStorage.setItem(LAST_SENT_KEY, String(Date.now()));
                    updateMyLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude }).catch(() => {
                        // Échec réseau silencieux — retenté à la prochaine session (le timestamp
                        // n'est mis à jour qu'ici, avant l'appel, pour ne pas re-spammer en boucle
                        // en cas d'erreur serveur persistante ; un nouvel essai aura lieu dans 6h.
                    });
                },
                () => {
                    // Permission refusée ou position indisponible : aucune action, pas de retry
                    // agressif — le navigateur ne re-demandera pas tant que l'utilisateur ne
                    // change pas lui-même la permission dans ses réglages.
                },
                { enableHighAccuracy: false, timeout: 10000, maximumAge: MIN_INTERVAL_MS },
            );
        };

        // navigator.permissions n'est pas supporté partout (Safari iOS) — on retombe alors
        // directement sur getCurrentPosition, qui gère lui-même le prompt/refus.
        if ("permissions" in navigator) {
            navigator.permissions
                .query({ name: "geolocation" as PermissionName })
                .then((status) => {
                    if (cancelled) return;
                    if (status.state === "denied") return;
                    capture();
                })
                .catch(capture);
        } else {
            capture();
        }

        return () => {
            cancelled = true;
        };
    }, [enabled]);
}
