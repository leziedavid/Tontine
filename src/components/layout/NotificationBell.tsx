"use client";

import { useEffect, useState, useCallback } from "react";
import { Bell, BellOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Notification } from "@/types/interface";
import { getNotifications, markNotificationRead } from "@/lib/api";

/**
 * Badge + dropdown façon in-seach NotificationBell — poll simple au montage/à
 * l'ouverture (pas de websocket dans cette app, contrairement au backend de
 * référence) : suffisant pour un centre de notifications in-app basique.
 */
export default function NotificationBell({
    className,
    iconClassName,
    tone = "default",
}: {
    className?: string;
    iconClassName?: string;
    /** "onDark" : posée sur mobile-hero (fond de marque toujours sombre) — cercle translucide blanc. */
    tone?: "default" | "onDark";
}) {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [open, setOpen] = useState(false);

    const refresh = useCallback(async () => {
        try {
            const res = await getNotifications();
            if (res.statusCode === 200) setNotifications(res.data.data);
        } catch {
            // silencieux — la cloche reste utilisable même si l'appel échoue
        }
    }, []);

    useEffect(() => {
        refresh();
    }, [refresh]);

    const unreadCount = notifications.filter((n) => !n.read).length;

    const handleToggle = () => {
        setOpen((prev) => {
            if (!prev) refresh();
            return !prev;
        });
    };

    const handleNotificationClick = async (notif: Notification) => {
        setOpen(false);
        if (!notif.read) {
            setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
            markNotificationRead(notif.id).catch(() => {});
        }
    };

    return (
        <div className={`relative ${className ?? ""}`}>
            <button
                onClick={handleToggle}
                className={`relative p-2 rounded-full transition hover:scale-105 active:scale-95 flex items-center justify-center ${
                    tone === "onDark" ? "bg-white/15 border border-white/10" : "bg-card border border-border"
                }`}
                aria-label="Notifications"
            >
                <Bell className={iconClassName ?? (tone === "onDark" ? "text-white w-5 h-5" : "text-foreground w-5 h-5")} />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold text-white bg-destructive rounded-full border-2 border-background">
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}
            </button>

            <AnimatePresence>
                {open && (
                    <>
                        {/* Click-catcher invisible pour fermer au clic extérieur */}
                        <div className="fixed inset-0 z-[199]" onClick={() => setOpen(false)} />

                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: -8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: -8 }}
                            transition={{ type: "spring", damping: 24, stiffness: 300 }}
                            className="absolute right-0 top-full mt-3 z-[200] w-[85vw] max-w-sm bg-popover border border-border rounded-2xl shadow-2xl overflow-hidden"
                        >
                            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                                <h3 className="font-bold text-sm text-foreground">Notifications</h3>
                                {unreadCount > 0 && (
                                    <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                                        {unreadCount} non lue{unreadCount > 1 ? "s" : ""}
                                    </span>
                                )}
                            </div>

                            <div className="max-h-[60vh] overflow-y-auto">
                                {notifications.length === 0 ? (
                                    <div className="px-5 py-10 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
                                        <BellOff className="w-8 h-8 opacity-40" />
                                        Aucune notification
                                    </div>
                                ) : (
                                    notifications.map((notif) => (
                                        <button
                                            key={notif.id}
                                            onClick={() => handleNotificationClick(notif)}
                                            className="w-full text-left px-5 py-3.5 flex items-start gap-3 border-b border-border/60 last:border-0 hover:bg-muted/60 transition-colors"
                                        >
                                            <div className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${notif.read ? "bg-transparent" : "bg-primary"}`} />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-xs font-bold text-foreground truncate">{notif.title}</p>
                                                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{notif.message}</p>
                                                <p className="text-[10px] text-muted-foreground/70 mt-1 font-semibold uppercase tracking-wide">
                                                    {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true, locale: fr })}
                                                </p>
                                            </div>
                                        </button>
                                    ))
                                )}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}
