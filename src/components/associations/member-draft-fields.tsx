"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { InputPhone } from "@/components/ui/InputPhone";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Group } from "@/types/interface";

export const NO_GROUP = "__none__";

export interface MemberDraft {
    fullName: string;
    indicatif: string;
    phone: string;
    groupId: string;
}

export const emptyMemberDraft = (): MemberDraft => ({ fullName: "", indicatif: "+225", phone: "", groupId: NO_GROUP });

interface MemberDraftFieldsProps {
    value: MemberDraft;
    onChange: (value: MemberDraft) => void;
    groups: Group[];
    /** Masque le sélecteur de groupe (ex. import CSV, qui n'assigne pas de groupe). */
    hideGroup?: boolean;
}

// Champs partagés par le formulaire "Créer un membre" (unique) et "Ajouter plusieurs membres"
// (saisie répétée) — même InputPhone/Select que le reste de la page association, pour ne pas
// dupliquer la logique indicatif+téléphone.
export function MemberDraftFields({ value, onChange, groups, hideGroup }: MemberDraftFieldsProps) {
    return (
        <>
            <div className="space-y-2">
                <Label>Nom complet</Label>
                <Input
                    placeholder="Jean Kouassi"
                    value={value.fullName}
                    onChange={(e) => onChange({ ...value, fullName: e.target.value })}
                />
            </div>
            <div className="space-y-2">
                <Label>Numéro de téléphone</Label>
                <InputPhone
                    indicatif={value.indicatif}
                    phone={value.phone}
                    onPhoneChange={(v) => onChange({ ...value, indicatif: v.indicatif, phone: v.phone })}
                />
            </div>
            {!hideGroup && (
                <div className="space-y-2">
                    <Label>Groupe (optionnel)</Label>
                    <Select value={value.groupId} onValueChange={(groupId) => onChange({ ...value, groupId })}>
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
                </div>
            )}
        </>
    );
}
