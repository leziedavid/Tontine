"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Share, PlusSquare, ListPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface IOSInstallGuideProps {
    open: boolean;
    onClose: () => void;
    startAt?: "confirm" | "wizard";
}

const steps = [
    {
        icon: Share,
        title: "Appuyez sur Partager",
        description: "En bas (ou en haut) de Safari, appuyez sur l'icône Partager.",
    },
    {
        icon: ListPlus,
        title: "Faites défiler",
        description: "Dans le menu qui s'ouvre, cherchez « Ajouter à l'écran d'accueil ».",
    },
    {
        icon: PlusSquare,
        title: "Appuyez sur Ajouter",
        description: "Confirmez en haut à droite. Tontine apparaît sur votre écran d'accueil !",
    },
];

/**
 * Guide « Ajouter à l'écran d'accueil » pour iOS Safari, qui ne supporte pas
 * beforeinstallprompt. Porté depuis in-seach/IOSInstallGuide.tsx, simplifié
 * (icônes lucide plutôt que SVG dessinés à la main) et recoloré avec les
 * tokens du thème pour rester cohérent avec le dark mode.
 */
export function IOSInstallGuide({ open, onClose, startAt = "confirm" }: IOSInstallGuideProps) {
    const [screen, setScreen] = useState<"confirm" | "wizard">(startAt);
    const [step, setStep] = useState(0);

    useEffect(() => {
        if (open) {
            setScreen(startAt);
            setStep(0);
        }
    }, [open, startAt]);

    const StepIcon = steps[step].icon;

    return (
        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 z-[100] bg-black/40"
                    />
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 40 }}
                        transition={{ type: "spring", damping: 28, stiffness: 300 }}
                        className="fixed inset-x-4 bottom-4 sm:inset-x-auto sm:left-1/2 sm:bottom-auto sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-sm z-[101] rounded-3xl bg-card border border-border shadow-2xl p-6"
                    >
                        <button onClick={onClose} aria-label="Fermer" className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-muted transition-colors">
                            <X className="h-4 w-4 text-muted-foreground" />
                        </button>

                        {screen === "confirm" ? (
                            <div className="space-y-4 text-center">
                                <div className="mx-auto h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                                    <PlusSquare className="h-7 w-7" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-foreground text-lg">Installer l&apos;application ?</h3>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        Voulez-vous ajouter Tontine à l&apos;écran d&apos;accueil de votre iPhone pour y accéder plus rapidement ?
                                    </p>
                                </div>
                                <div className="flex gap-2 pt-2">
                                    <Button variant="outline" className="flex-1" onClick={onClose}>
                                        Annuler
                                    </Button>
                                    <Button className="flex-1" onClick={() => setScreen("wizard")}>
                                        Continuer
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4 text-center">
                                <div className="mx-auto h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                                    <StepIcon className="h-7 w-7" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-primary uppercase tracking-wide">Étape {step + 1} / {steps.length}</p>
                                    <h3 className="font-bold text-foreground text-lg mt-1">{steps[step].title}</h3>
                                    <p className="text-sm text-muted-foreground mt-1">{steps[step].description}</p>
                                </div>
                                <div className="flex justify-center gap-1.5 pt-1">
                                    {steps.map((_, i) => (
                                        <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? "w-6 bg-primary" : "w-1.5 bg-muted"}`} />
                                    ))}
                                </div>
                                <div className="flex gap-2 pt-2">
                                    {step < steps.length - 1 ? (
                                        <Button className="flex-1" onClick={() => setStep((s) => s + 1)}>
                                            Suivant
                                        </Button>
                                    ) : (
                                        <Button className="flex-1" onClick={onClose}>
                                            Terminé
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
