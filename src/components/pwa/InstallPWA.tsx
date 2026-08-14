"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePWA } from "@/hooks/usePWA";
import { IOSInstallGuide } from "@/components/pwa/IOSInstallGuide";

const STORAGE_KEY = "pwa-prompt-last-shown";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Bannière flottante d'installation — portée depuis in-seach/InstallPWA.tsx.
 * Rappel espacé de 7 jours (localStorage) pour ne pas harceler l'utilisateur.
 */
export function InstallPWA() {
    const { deferredPrompt, isInstalled, platform, installApp } = usePWA();
    const [show, setShow] = useState(false);
    const [showIOSGuide, setShowIOSGuide] = useState(false);

    useEffect(() => {
        const lastPrompt = localStorage.getItem(STORAGE_KEY);
        const now = Date.now();
        const shouldShowForPlatform = platform === "ios" || !!deferredPrompt;

        if (!isInstalled && shouldShowForPlatform) {
            if (!lastPrompt || now - parseInt(lastPrompt, 10) > SEVEN_DAYS_MS) {
                const timer = setTimeout(() => setShow(true), 1000);
                return () => clearTimeout(timer);
            }
        }
    }, [deferredPrompt, isInstalled, platform]);

    const handleLater = () => {
        localStorage.setItem(STORAGE_KEY, Date.now().toString());
        setShow(false);
    };

    const handleInstall = () => {
        if (platform === "ios") {
            setShowIOSGuide(true);
            return;
        }
        installApp();
        setShow(false);
    };

    return (
        <>
            <AnimatePresence>
                {show && (
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 40 }}
                        transition={{ type: "spring", damping: 26, stiffness: 300 }}
                        className="fixed inset-x-4 z-[70] bottom-[calc(5.5rem+env(safe-area-inset-bottom))] md:bottom-6 md:right-6 md:left-auto md:w-[360px]"
                    >
                        <div className="rounded-2xl border border-border bg-card shadow-2xl p-4 flex items-start gap-3">
                            <div className="h-11 w-11 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                <Download className="h-5 w-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-bold text-sm text-foreground">Installer l&apos;application</p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Installez Tontine pour un accès rapide à vos cotisations et rester connecté à tout moment.
                                </p>
                                <div className="flex gap-2 mt-3">
                                    <Button size="sm" variant="outline" className="flex-1" onClick={handleLater}>
                                        Plus tard
                                    </Button>
                                    <Button size="sm" className="flex-1" onClick={handleInstall}>
                                        Installer
                                    </Button>
                                </div>
                            </div>
                            <button onClick={handleLater} aria-label="Fermer" className="p-1 rounded-full hover:bg-muted transition-colors shrink-0">
                                <X className="h-4 w-4 text-muted-foreground" />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <IOSInstallGuide open={showIOSGuide} onClose={() => setShowIOSGuide(false)} startAt="confirm" />
        </>
    );
}
