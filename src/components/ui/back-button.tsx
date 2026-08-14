"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * Même gabarit que NotificationBell/ThemeToggle (`bg-card border border-border rounded-full`)
 * pour rester cohérent dans les en-têtes de page. `router.back()` restaure aussi l'URL
 * précédente (page/recherche via usePaginationParams), pas seulement l'écran.
 */
export default function BackButton({ className }: { className?: string }) {
    const router = useRouter();

    return (
        <button
            onClick={() => router.back()}
            aria-label="Retour"
            className={`shrink-0 bg-card border border-border p-2 rounded-full transition hover:scale-105 active:scale-95 flex items-center justify-center ${className ?? ""}`}
        >
            <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
    );
}
