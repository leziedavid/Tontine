"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { InputPhone } from "@/components/ui/InputPhone";
import { OtpInput } from "@/components/ui/OtpInput";
import ThemeToggle from "@/components/ui/theme-toggle";
import BackButton from "@/components/ui/back-button";
import { login } from "@/lib/api";
import { setToken } from "@/lib/auth";

export default function LoginPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [indicatif, setIndicatif] = useState("+225");
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState<string[]>(Array(4).fill(""));

    const password = "@" + otp.join(""); // Code à 4 chiffres, envoyé comme mot de passe

    const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        if (!phone) {
            setError("Le numéro de téléphone est requis");
            return;
        }
        if (otp.some((d) => !d)) {
            setError("Saisissez les 4 chiffres de votre code");
            return;
        }

        setLoading(true);
        try {
            const res = await login({ phone, password });
            if (res.statusCode === 200 || res.statusCode === 201) {
                setToken(res.data.accessToken);
                toast.success("Connexion réussie");
                router.push("/dashboard");
            } else {
                setError(res.message || "Numéro ou code incorrect");
            }
        } catch (err) {
            console.error(err);
            setError("Impossible de se connecter au serveur");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center premium-bg px-4">
            <div className="fixed top-4 left-4">
                <BackButton />
            </div>
            <div className="fixed top-4 right-4">
                <ThemeToggle />
            </div>
            <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", damping: 24, stiffness: 300 }}
                className="w-full max-w-sm"
            >
            <Card className="w-full">
                <CardHeader>
                    <CardTitle className="text-2xl">Connexion</CardTitle>
                    <CardDescription>Accédez à votre espace tontine avec votre numéro et votre code à 4 chiffres.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form onSubmit={onSubmit} className="space-y-4">
                        {error && (
                            <div className="p-2 text-sm bg-destructive/10 text-destructive rounded-md border border-destructive/20">
                                {error}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Numéro de téléphone</Label>
                            <InputPhone
                                indicatif={indicatif}
                                phone={phone}
                                onPhoneChange={(val) => {
                                    setIndicatif(val.indicatif);
                                    setPhone(val.phone);
                                }}
                                autoComplete="tel"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label className="justify-center">Code à 4 chiffres</Label>
                            <OtpInput value={otp} onChange={setOtp} />
                        </div>

                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                            Se connecter
                        </Button>
                    </form>
                    <p className="text-sm text-muted-foreground text-center mt-6">
                        Pas encore de compte ?{" "}
                        <Link href="/auth/register" className="text-primary font-medium hover:underline">
                            Créer un compte
                        </Link>
                    </p>
                </CardContent>
            </Card>
            </motion.div>
        </div>
    );
}
