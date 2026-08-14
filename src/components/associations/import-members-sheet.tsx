"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Download, Upload, FileSpreadsheet, FileText, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { importAssociationMembersFile, MemberImportRowError } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { Group } from "@/types/interface";
import { NO_GROUP } from "./member-draft-fields";

interface ImportMembersSheetProps {
    associationId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    groups: Group[];
    sheetSide: "right" | "bottom";
}

// Import CSV/Excel : le frontend se contente de faire choisir le fichier et le groupe, puis
// envoie le tout tel quel au backend — c'est lui qui lit, valide et crée les membres (voir
// AssociationsService.importMembersFromFile). Aucun parsing ni aucune lib de fichier côté client.
export function ImportMembersSheet({ associationId, open, onOpenChange, groups, sheetSide }: ImportMembersSheetProps) {
    const queryClient = useQueryClient();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [groupId, setGroupId] = useState<string>(NO_GROUP);
    const [rowErrors, setRowErrors] = useState<MemberImportRowError[]>([]);

    const reset = () => {
        setFile(null);
        setGroupId(NO_GROUP);
        setRowErrors([]);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const { mutate: submitImport, isPending } = useMutation({
        mutationFn: () => {
            if (!file) throw new Error("Aucun fichier sélectionné");
            return importAssociationMembersFile(associationId, file, groupId === NO_GROUP ? undefined : groupId);
        },
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success(`${res.data?.length ?? 0} membre(s) importé(s) — connexion avec le code par défaut 1234`);
                queryClient.invalidateQueries({ queryKey: [...queryKeys.associations.detail(associationId), "members"] });
                reset();
                onOpenChange(false);
            } else if (res.errors?.length) {
                setRowErrors(res.errors);
                toast.error(res.message || "Certaines lignes contiennent des erreurs");
            } else {
                setRowErrors([]);
                toast.error(res.message || "Erreur");
            }
        },
        onError: () => toast.error("Impossible de contacter le serveur"),
    });

    return (
        <Sheet
            open={open}
            onOpenChange={(next) => {
                if (!next) reset();
                onOpenChange(next);
            }}
        >
            <SheetContent side={sheetSide} className="overflow-y-auto sm:max-w-lg">
                <SheetHeader>
                    <SheetTitle className="flex items-center gap-2">
                        <FileSpreadsheet className="h-4 w-4" />
                        Importer des membres
                    </SheetTitle>
                </SheetHeader>

                <div className="space-y-5 px-4 pb-4">
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-foreground">1. Téléchargez un modèle</p>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" className="flex-1" asChild>
                                <a href="/template-membres.xlsx" download>
                                    <Download className="h-3.5 w-3.5" />
                                    Modèle Excel
                                </a>
                            </Button>
                            <Button variant="outline" size="sm" className="flex-1" asChild>
                                <a href="/template-membres.csv" download>
                                    <Download className="h-3.5 w-3.5" />
                                    Modèle CSV
                                </a>
                            </Button>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="text-sm font-medium text-foreground">2. Sélectionnez votre fichier rempli</p>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv,.xlsx"
                            className="hidden"
                            onChange={(e) => {
                                setRowErrors([]);
                                setFile(e.target.files?.[0] ?? null);
                            }}
                        />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="w-full rounded-xl border border-dashed border-border p-5 flex flex-col items-center gap-2 text-center hover:border-primary/40 hover:bg-primary/5 transition-colors"
                        >
                            <Upload className="h-6 w-6 text-muted-foreground" />
                            {file ? (
                                <span className="text-sm font-medium text-foreground flex items-center gap-1.5">
                                    <FileText className="h-3.5 w-3.5" />
                                    {file.name}
                                </span>
                            ) : (
                                <span className="text-sm text-muted-foreground">Cliquez pour choisir un fichier .csv ou .xlsx</span>
                            )}
                        </button>
                    </div>

                    <div className="space-y-2">
                        <Label>3. Groupe (optionnel)</Label>
                        <Select value={groupId} onValueChange={setGroupId}>
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value={NO_GROUP}>Aucun groupe</SelectItem>
                                {groups.map((g) => (
                                    <SelectItem key={g.id} value={g.id}>
                                        {g.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">Tous les membres importés seront rattachés à ce groupe.</p>
                    </div>

                    {rowErrors.length > 0 && (
                        <div className="space-y-2">
                            <Badge variant="destructive" className="gap-1">
                                <AlertCircle className="h-3 w-3" />
                                {rowErrors.length} erreur(s) — rien n&apos;a été importé
                            </Badge>
                            <div className="max-h-48 overflow-y-auto rounded-xl border border-border divide-y divide-border">
                                {rowErrors
                                    .slice()
                                    .sort((a, b) => a.row - b.row)
                                    .map((err, i) => (
                                        <div key={i} className="px-3 py-2 text-xs flex items-start gap-2">
                                            <Badge variant="outline" className="shrink-0">
                                                Ligne {err.row}
                                            </Badge>
                                            <span className="text-muted-foreground">{err.message}</span>
                                        </div>
                                    ))}
                            </div>
                            <p className="text-xs text-muted-foreground">Corrigez le fichier puis réessayez.</p>
                        </div>
                    )}

                    <p className="text-xs text-muted-foreground">
                        Chaque membre importé se connectera avec son numéro et le code par défaut <Badge variant="secondary">1234</Badge>.
                    </p>
                </div>

                <SheetFooter className="px-4">
                    <Button type="button" disabled={!file || isPending} className="w-full" onClick={() => submitImport()}>
                        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                        Importer
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}
