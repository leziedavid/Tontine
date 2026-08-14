"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import { Sun, Moon } from "lucide-react";

/**
 * Même gabarit de bouton que NotificationBell (`bg-card border border-border rounded-full`)
 * pour rester visuellement cohérent dans le header. `mounted` évite un mismatch d'hydratation
 * next-themes classique (le thème résolu n'existe que côté client).
 */
export default function ThemeToggle({ className }: { className?: string }) {
    const { resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    const isDark = mounted && resolvedTheme === "dark";

    return (
        <button
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? "Activer le mode clair" : "Activer le mode sombre"}
            className={`relative bg-card border border-border p-2 rounded-full transition hover:scale-105 active:scale-95 flex items-center justify-center overflow-hidden ${className ?? ""}`}
        >
            <div className="relative h-5 w-5">
                <AnimatePresence initial={false} mode="wait">
                    {mounted && (
                        <motion.span
                            key={isDark ? "moon" : "sun"}
                            initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                            animate={{ opacity: 1, rotate: 0, scale: 1 }}
                            exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                            transition={{ type: "spring", damping: 20, stiffness: 300 }}
                            className="absolute inset-0 flex items-center justify-center"
                        >
                            {isDark ? <Moon className="h-5 w-5 text-foreground" /> : <Sun className="h-5 w-5 text-foreground" />}
                        </motion.span>
                    )}
                </AnimatePresence>
            </div>
        </button>
    );
}
