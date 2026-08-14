"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

const THEME_COLOR = { light: "#ae8661", dark: "#1a1410" } as const;

/**
 * `viewport.themeColor` (layout.tsx) ne suit que `prefers-color-scheme` — il ignore le choix
 * explicite de l'utilisateur via le ThemeToggle (stratégie `class` de next-themes). Ce composant
 * garde le <meta name="theme-color"> synchronisé avec le thème réellement appliqué.
 */
export function ThemeColorSync() {
    const { resolvedTheme } = useTheme();

    useEffect(() => {
        if (!resolvedTheme) return;
        const color = resolvedTheme === "dark" ? THEME_COLOR.dark : THEME_COLOR.light;
        let meta = document.querySelector('meta[name="theme-color"]');
        if (!meta) {
            meta = document.createElement("meta");
            meta.setAttribute("name", "theme-color");
            document.head.appendChild(meta);
        }
        meta.setAttribute("content", color);
    }, [resolvedTheme]);

    return null;
}
