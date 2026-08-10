"use client";

import { useQuery } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getMe } from "@/lib/api";
import { logout } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";

export default function SettingsPage() {
    const { data } = useQuery({ queryKey: queryKeys.auth.me, queryFn: () => getMe() });
    const user = data?.data;

    const initials = user?.fullName
        ?.split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    return (
        <div className="space-y-6 max-w-lg">
            <div>
                <h1 className="text-2xl font-bold text-foreground">Paramètres</h1>
                <p className="text-sm text-muted-foreground">Votre profil et vos préférences.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Profil</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-14 w-14">
                            <AvatarFallback className="bg-primary/10 text-primary font-bold">{initials}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-bold text-foreground">{user?.fullName}</p>
                            <p className="text-sm text-muted-foreground">{user?.email}</p>
                            {user?.phone && <p className="text-sm text-muted-foreground">{user.phone}</p>}
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Button variant="outline" className="gap-2 text-destructive" onClick={() => logout()}>
                <LogOut className="h-4 w-4" />
                Se déconnecter
            </Button>
        </div>
    );
}
