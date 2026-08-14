"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LogOut, Loader2, Bell, BellOff, Users, Landmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { InputPhone } from "@/components/ui/InputPhone";
import { PageTransition } from "@/components/ui/page-transition";
import BackButton from "@/components/ui/back-button";
import { getMe, updateMe, getAssociations, getMyGroups } from "@/lib/api";
import { logout } from "@/lib/auth";
import { queryKeys } from "@/lib/queryKeys";
import { usePushNotifications } from "@/hooks/usePushNotifications";

export default function SettingsPage() {
    const queryClient = useQueryClient();
    const { data } = useQuery({ queryKey: queryKeys.auth.me, queryFn: () => getMe() });
    const user = data?.data;

    const { data: associationsData } = useQuery({
        queryKey: queryKeys.associations.list(),
        queryFn: () => getAssociations({ limit: 50 }),
    });
    const associations = associationsData?.data?.data ?? [];

    const { data: myGroupsData } = useQuery({ queryKey: queryKeys.groups.mine, queryFn: () => getMyGroups() });
    const myGroups = myGroupsData?.data ?? [];

    const [fullName, setFullName] = useState("");
    const [indicatif, setIndicatif] = useState("+225");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");

    useEffect(() => {
        if (!user) return;
        setFullName(user.fullName);
        setIndicatif(user.indicatif);
        setPhone(user.phone);
        setEmail(user.email ?? "");
    }, [user]);

    const { mutate: submitProfile, isPending: profilePending } = useMutation({
        mutationFn: () => updateMe({ fullName, indicatif, phone, email: email || undefined }),
        onSuccess: (res) => {
            if (res.statusCode === 200) {
                toast.success("Profil mis à jour");
                queryClient.invalidateQueries({ queryKey: queryKeys.auth.me });
            } else {
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    const push = usePushNotifications();
    const handleToggleNotifications = async () => {
        if (push.isEnabled) {
            await push.unsubscribe();
            if (!push.lastError) toast.success("Notifications désactivées");
        } else {
            await push.subscribe();
        }
    };
    useEffect(() => {
        if (push.lastError) toast.error(push.lastError);
    }, [push.lastError]);

    const initials = user?.fullName
        ?.split(" ")
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    return (
        <PageTransition className="space-y-6 max-w-lg">
            <div className="flex items-center gap-3 stagger-item">
                <BackButton />
                <div>
                    <h1 className="text-2xl font-bold text-foreground">Paramètres</h1>
                    <p className="text-sm text-muted-foreground">Votre profil et vos préférences.</p>
                </div>
            </div>

            <Card className="stagger-item">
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
                            <p className="text-sm text-muted-foreground">{user?.phone}</p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Nom complet</Label>
                        <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Numéro de téléphone</Label>
                        <InputPhone
                            indicatif={indicatif}
                            phone={phone}
                            onPhoneChange={(v) => {
                                setIndicatif(v.indicatif);
                                setPhone(v.phone);
                            }}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Email (optionnel)</Label>
                        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <Button className="w-full" disabled={profilePending} onClick={() => submitProfile()}>
                        {profilePending && <Loader2 className="h-4 w-4 animate-spin" />}
                        Enregistrer
                    </Button>
                </CardContent>
            </Card>

            <Card className="stagger-item">
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Landmark className="h-4 w-4" />
                        Mes associations
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    {associations.length === 0 && <p className="text-sm text-muted-foreground">Aucune association.</p>}
                    {associations.map((a) => (
                        <div key={a.id} className="flex items-center justify-between rounded-lg border border-border bg-card/50 px-3 py-2">
                            <span className="text-sm font-medium text-foreground">{a.name}</span>
                            {a.myRole && <Badge variant="outline">{a.myRole}</Badge>}
                        </div>
                    ))}
                </CardContent>
            </Card>

            <Card className="stagger-item">
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Mes tontines
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    {myGroups.length === 0 && <p className="text-sm text-muted-foreground">Vous ne participez à aucune tontine.</p>}
                    {myGroups.map((g) => (
                        <div key={g.id} className="flex items-center justify-between rounded-lg border border-border bg-card/50 px-3 py-2">
                            <div>
                                <p className="text-sm font-medium text-foreground">{g.name}</p>
                                <p className="text-xs text-muted-foreground">{g.association.name}</p>
                            </div>
                            <Badge variant="outline">Position {g.myPayoutOrder}</Badge>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <Card className="stagger-item">
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        {push.isEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                        Notifications push
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-foreground">
                                {push.isEnabled ? "Activées" : "Désactivées"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {!push.isSupported
                                    ? "Non supportées par ce navigateur."
                                    : "Recevez une alerte pour les versements, cagnottes et nouveaux membres."}
                            </p>
                        </div>
                        <Switch
                            checked={push.isEnabled}
                            disabled={push.loading || !push.isSupported}
                            onCheckedChange={handleToggleNotifications}
                        />
                    </div>
                </CardContent>
            </Card>

            <Button variant="outline" className="gap-2 text-destructive stagger-item" onClick={() => logout()}>
                <LogOut className="h-4 w-4" />
                Se déconnecter
            </Button>
        </PageTransition>
    );
}
