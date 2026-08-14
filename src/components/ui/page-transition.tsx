import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Applique la convention `.stagger-parent`/`.stagger-item` (globals.css) de façon uniforme :
 * chaque enfant direct portant `.stagger-item` entre en fondu-translation avec un délai
 * croissant. Volontairement en CSS pur (pas framer-motion) — voir convention établie dans
 * DashboardShell/NotificationBell qui réserve framer-motion aux panneaux/overlays.
 */
export function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
    return <div className={cn("stagger-parent", className)}>{children}</div>;
}
