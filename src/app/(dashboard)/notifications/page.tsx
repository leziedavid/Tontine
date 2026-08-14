"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Bell, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TablePagination } from "@/components/ui/table/Pagination";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import { getNotifications, markNotificationRead, markAllNotificationsRead } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { usePaginationParams } from "@/hooks/usePaginationParams";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

export default function NotificationsPage() {
    const queryClient = useQueryClient();
    const { page, setPage } = usePaginationParams();
    const { data, isLoading } = useQuery({
        queryKey: queryKeys.notifications.list({ page }),
        queryFn: () => getNotifications({ page, limit: PAGE_SIZE }),
    });
    const notifications = data?.data?.data ?? [];
    const total = data?.data?.total ?? 0;
    const totalPages = data?.data?.totalPages ?? 1;
    const unreadCount = notifications.filter((n) => !n.read).length;

    const { mutate: markRead } = useMutation({
        mutationFn: (id: string) => markNotificationRead(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
    });

    const { mutate: markAllRead } = useMutation({
        mutationFn: () => markAllNotificationsRead(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
    });

    return (
        <PageTransition className="space-y-6">
            <div className="flex items-center justify-between stagger-item">
                <div className="flex items-center gap-3">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold text-foreground">Notifications</h1>
                        <p className="text-sm text-muted-foreground">{unreadCount > 0 ? `${unreadCount} non lue${unreadCount > 1 ? "s" : ""}` : "Tout est à jour"}</p>
                    </div>
                </div>
                {unreadCount > 0 && (
                    <Button variant="outline" size="sm" onClick={() => markAllRead()}>
                        Tout marquer comme lu
                    </Button>
                )}
            </div>

            {isLoading ? (
                <div className="space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-full rounded-2xl skeleton-shimmer" />
                    ))}
                </div>
            ) : notifications.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground stagger-item">
                    <BellOff className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Aucune notification.
                </div>
            ) : (
                <div className="rounded-2xl border border-border divide-y divide-border overflow-hidden stagger-item">
                    {notifications.map((n) => (
                        <button
                            key={n.id}
                            onClick={() => !n.read && markRead(n.id)}
                            className={cn("w-full text-left px-4 py-3.5 flex items-start gap-3 hover:bg-muted/40 transition-colors", !n.read && "bg-primary/5")}
                        >
                            <span className={cn("h-9 w-9 shrink-0 rounded-full flex items-center justify-center", n.read ? "bg-muted" : "bg-primary/15")}>
                                <Bell className={cn("h-4 w-4", n.read ? "text-muted-foreground" : "text-primary")} />
                            </span>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-foreground">{n.title}</p>
                                <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                                <p className="text-xs text-muted-foreground/70 mt-1">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: fr })}</p>
                            </div>
                        </button>
                    ))}
                </div>
            )}

            <TablePagination page={page} limit={PAGE_SIZE} total={total} totalPages={totalPages} onPageChange={setPage} />
        </PageTransition>
    );
}
