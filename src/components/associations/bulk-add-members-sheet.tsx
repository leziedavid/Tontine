"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Plus, Pencil, Trash2, Users, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { MemberDraftFields, MemberDraft, emptyMemberDraft, NO_GROUP } from "./member-draft-fields";
import { createAssociationMembersBulk } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";
import { Group } from "@/types/interface";

interface BulkAddMembersSheetProps {
    associationId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    groups: Group[];
    sheetSide: "right" | "bottom";
}

const groupName = (groups: Group[], groupId: string) => (groupId === NO_GROUP ? null : groups.find((g) => g.id === groupId)?.name ?? null);

function validateDraft(draft: MemberDraft): string | null {
    if (draft.fullName.trim().length < 2) return "Le nom complet doit contenir au moins 2 caractères";
    if (draft.phone.trim().length < 8) return "Numéro de téléphone invalide";
    return null;
}

// Saisie manuelle répétée : le formulaire (MemberDraftFields, identique à "Ajouter un seul
// membre") est réutilisé ligne après ligne — chaque validation ajoute le brouillon à une liste
// locale et réinitialise le formulaire, jusqu'à l'envoi groupé via l'API bulk.
export function BulkAddMembersSheet({ associationId, open, onOpenChange, groups, sheetSide }: BulkAddMembersSheetProps) {
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState<MemberDraft>(emptyMemberDraft());
    const [list, setList] = useState<MemberDraft[]>([]);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [rowErrors, setRowErrors] = useState<Record<number, string>>({});

    const reset = () => {
        setDraft(emptyMemberDraft());
        setList([]);
        setEditingIndex(null);
        setRowErrors({});
    };

    const handleAddOrUpdate = () => {
        const error = validateDraft(draft);
        if (error) {
            toast.error(error);
            return;
        }
        const duplicateIndex = list.findIndex(
            (m, i) => i !== editingIndex && m.indicatif === draft.indicatif && m.phone === draft.phone
        );
        if (duplicateIndex !== -1) {
            toast.error(`Ce numéro est déjà dans la liste (ligne ${duplicateIndex + 1})`);
            return;
        }

        if (editingIndex !== null) {
            setList((prev) => prev.map((m, i) => (i === editingIndex ? draft : m)));
        } else {
            setList((prev) => [...prev, draft]);
        }
        setDraft(emptyMemberDraft());
        setEditingIndex(null);
        setRowErrors({});
    };

    const editRow = (index: number) => {
        setDraft(list[index]);
        setEditingIndex(index);
    };

    const removeRow = (index: number) => {
        setList((prev) => prev.filter((_, i) => i !== index));
        setRowErrors((prev) => {
            const next = { ...prev };
            delete next[index];
            return next;
        });
        if (editingIndex === index) {
            setDraft(emptyMemberDraft());
            setEditingIndex(null);
        }
    };

    const { mutate: submitAll, isPending } = useMutation({
        mutationFn: () =>
            createAssociationMembersBulk(
                associationId,
                list.map((m) => ({
                    fullName: m.fullName,
                    indicatif: m.indicatif,
                    phone: m.phone,
                    groupId: m.groupId === NO_GROUP ? undefined : m.groupId,
                }))
            ),
        onSuccess: (res) => {
            if (res.statusCode === 201) {
                toast.success(`${res.data?.length ?? list.length} membre(s) créé(s) — connexion avec le code par défaut 1234`);
                queryClient.invalidateQueries({ queryKey: [...queryKeys.associations.detail(associationId), "members"] });
                reset();
                onOpenChange(false);
            } else if (res.errors?.length) {
                const byIndex: Record<number, string> = {};
                res.errors.forEach((e) => {
                    byIndex[e.index] = e.message;
                });
                setRowErrors(byIndex);
                toast.error(res.message || "Certaines lignes contiennent des erreurs");
            } else {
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
                        <Users className="h-4 w-4" />
                        Ajouter plusieurs membres
                    </SheetTitle>
                </SheetHeader>

                <div className="space-y-4 px-4 pb-4">
                    <div className="space-y-4 rounded-xl border border-border bg-card/50 p-4">
                        <MemberDraftFields value={draft} onChange={setDraft} groups={groups} />
                        <Button type="button" variant="outline" className="w-full" onClick={handleAddOrUpdate}>
                            <Plus className="h-4 w-4" />
                            {editingIndex !== null ? "Mettre à jour la liste" : "Ajouter à la liste"}
                        </Button>
                    </div>

                    <div className="space-y-2">
                        <p className="text-sm font-medium text-foreground">Membres à créer ({list.length})</p>
                        {list.length === 0 ? (
                            <p className="text-sm text-muted-foreground text-center py-6 rounded-xl border border-dashed border-border">
                                Aucun membre ajouté pour l&apos;instant.
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {list.map((m, index) => (
                                    <div key={index} className="rounded-xl border border-border bg-card/50 p-3 flex items-center gap-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-foreground truncate">{m.fullName}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {m.indicatif} {m.phone}
                                                {groupName(groups, m.groupId) && ` · ${groupName(groups, m.groupId)}`}
                                            </p>
                                            {rowErrors[index] && (
                                                <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                                                    <AlertCircle className="h-3 w-3 shrink-0" />
                                                    {rowErrors[index]}
                                                </p>
                                            )}
                                        </div>
                                        <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => editRow(index)}>
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 shrink-0 text-destructive hover:text-destructive"
                                            onClick={() => removeRow(index)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                        Chaque membre se connectera avec son numéro et le code par défaut <Badge variant="secondary">1234</Badge>.
                    </p>
                </div>

                <SheetFooter className="px-4">
                    <Button type="button" disabled={list.length === 0 || isPending} className="w-full" onClick={() => submitAll()}>
                        {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                        Créer {list.length > 0 ? `${list.length} membre(s)` : "les membres"}
                    </Button>
                </SheetFooter>
            </SheetContent>
        </Sheet>
    );
}
