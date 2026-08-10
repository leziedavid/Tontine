"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { register as registerUser } from "@/lib/api";
import { setToken } from "@/lib/auth";

const registerSchema = z.object({
    fullName: z.string().min(2, "Le nom complet est requis"),
    email: z.string().min(1, "L'email est requis").email("Email invalide"),
    phone: z.string().optional(),
    password: z.string().min(8, "8 caractères minimum"),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const form = useForm<RegisterFormValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: { fullName: "", email: "", phone: "", password: "" },
    });

    const onSubmit = async (values: RegisterFormValues) => {
        setLoading(true);
        try {
            const res = await registerUser({
                fullName: values.fullName,
                email: values.email,
                phone: values.phone || undefined,
                password: values.password,
            });
            if (res.statusCode === 200 || res.statusCode === 201) {
                setToken(res.data.accessToken);
                toast.success("Compte créé avec succès");
                router.push("/dashboard");
            } else {
                toast.error(res.message || "Impossible de créer le compte");
            }
        } catch (error) {
            console.error(error);
            toast.error("Impossible de se connecter au serveur");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4 py-10">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle className="text-2xl">Créer un compte</CardTitle>
                    <CardDescription>Rejoignez ou gérez vos tontines.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="fullName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Nom complet</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Jean Dupont" autoComplete="name" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email</FormLabel>
                                        <FormControl>
                                            <Input type="email" placeholder="vous@exemple.com" autoComplete="email" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Téléphone (optionnel)</FormLabel>
                                        <FormControl>
                                            <Input type="tel" placeholder="+225 00 00 00 00" autoComplete="tel" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="password"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Mot de passe</FormLabel>
                                        <FormControl>
                                            <Input type="password" placeholder="••••••••" autoComplete="new-password" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <Button type="submit" className="w-full" disabled={loading}>
                                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                                Créer mon compte
                            </Button>
                        </form>
                    </Form>
                    <p className="text-sm text-muted-foreground text-center mt-6">
                        Déjà un compte ?{" "}
                        <Link href="/auth/login" className="text-primary font-medium hover:underline">
                            Se connecter
                        </Link>
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
