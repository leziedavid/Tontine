"use client";

import { useState, useEffect } from "react";

// Extrait pour être réutilisable hors composant.
export function isPWAStandalone(): boolean {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(display-mode: standalone)").matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true;
}

export function usePWA() {
    const [deferredPrompt, setDeferredPrompt] = useState<Event & { prompt: () => void; userChoice: Promise<{ outcome: string }> } | null>(null);
    const [isInstalled, setIsInstalled] = useState(() => isPWAStandalone());
    const [platform, setPlatform] = useState<"ios" | "android" | "desktop">("desktop");

    useEffect(() => {
        const userAgent = window.navigator.userAgent.toLowerCase();
        if (/iphone|ipad|ipod/.test(userAgent)) {
            setPlatform("ios");
        } else if (/android/.test(userAgent)) {
            setPlatform("android");
        } else {
            setPlatform("desktop");
        }

        const handler = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e as Event & { prompt: () => void; userChoice: Promise<{ outcome: string }> });
        };
        const handleInstalled = () => {
            setIsInstalled(true);
            setDeferredPrompt(null);
        };

        window.addEventListener("beforeinstallprompt", handler);
        window.addEventListener("appinstalled", handleInstalled);

        return () => {
            window.removeEventListener("beforeinstallprompt", handler);
            window.removeEventListener("appinstalled", handleInstalled);
        };
    }, []);

    const installApp = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
            setDeferredPrompt(null);
        }
    };

    return { deferredPrompt, isInstalled, platform, installApp };
}
