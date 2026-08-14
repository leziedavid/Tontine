"use client";

import { UserPlus, Users, FileSpreadsheet, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface CreateMemberChoiceDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onChooseSingle: () => void;
    onChooseBulk: () => void;
    onChooseImport: () => void;
}

const choices = [
    {
        key: "single" as const,
        icon: UserPlus,
        title: "Ajouter un seul membre",
        description: "Créer un compte membre en remplissant un formulaire.",
    },
    {
        key: "bulk" as const,
        icon: Users,
        title: "Ajouter plusieurs membres",
        description: "Saisir plusieurs membres à la suite, puis les créer en une fois.",
    },
    {
        key: "import" as const,
        icon: FileSpreadsheet,
        title: "Importer depuis un fichier",
        description: "Importer une liste de membres depuis un fichier CSV ou Excel.",
    },
];

// Étape intermédiaire avant tout formulaire — le PRESIDENT/GESTIONNAIRE choisit ici le mode de
// création, chaque choix ouvrant ensuite le sheet dédié (formulaire existant réutilisé pour
// "single", nouveaux sheets pour "bulk"/"import").
export function CreateMemberChoiceDialog({ open, onOpenChange, onChooseSingle, onChooseBulk, onChooseImport }: CreateMemberChoiceDialogProps) {
    const handlers: Record<(typeof choices)[number]["key"], () => void> = {
        single: onChooseSingle,
        bulk: onChooseBulk,
        import: onChooseImport,
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Créer des membres</DialogTitle>
                    <DialogDescription>Choisissez comment vous souhaitez ajouter des membres à cette association.</DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-2">
                    {choices.map((choice) => (
                        <button
                            key={choice.key}
                            type="button"
                            onClick={handlers[choice.key]}
                            className={cn(
                                "group flex items-center gap-3 rounded-xl border border-border bg-card/50 p-3.5 text-left",
                                "hover:border-primary/40 hover:bg-primary/5 active:scale-[0.99] transition-all"
                            )}
                        >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <choice.icon className="h-5 w-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-foreground">{choice.title}</p>
                                <p className="text-xs text-muted-foreground">{choice.description}</p>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                        </button>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
