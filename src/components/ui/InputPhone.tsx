"use client";

import React, { forwardRef, useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Indicatifs les plus courants, Côte d'Ivoire en tête (marché principal).
export const countries = [
  { code: "+225", iso: "CI", name: "Côte d'Ivoire", flag: "🇨🇮" },
  { code: "+33", iso: "FR", name: "France", flag: "🇫🇷" },
  { code: "+221", iso: "SN", name: "Sénégal", flag: "🇸🇳" },
  { code: "+223", iso: "ML", name: "Mali", flag: "🇲🇱" },
  { code: "+226", iso: "BF", name: "Burkina Faso", flag: "🇧🇫" },
  { code: "+228", iso: "TG", name: "Togo", flag: "🇹🇬" },
  { code: "+229", iso: "BJ", name: "Bénin", flag: "🇧🇯" },
  { code: "+237", iso: "CM", name: "Cameroun", flag: "🇨🇲" },
  { code: "+241", iso: "GA", name: "Gabon", flag: "🇬🇦" },
  { code: "+242", iso: "CG", name: "Congo", flag: "🇨🇬" },
  { code: "+243", iso: "CD", name: "RDC", flag: "🇨🇩" },
  { code: "+1", iso: "US", name: "USA/Canada", flag: "🇺🇸" },
  { code: "+44", iso: "GB", name: "Royaume-Uni", flag: "🇬🇧" },
  { code: "+32", iso: "BE", name: "Belgique", flag: "🇧🇪" },
  { code: "+41", iso: "CH", name: "Suisse", flag: "🇨🇭" },
].sort((a, b) => a.name.localeCompare(b.name));

const sortedCountries = [
  countries.find((c) => c.code === "+225")!,
  ...countries.filter((c) => c.code !== "+225"),
];

export interface InputPhoneProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  indicatif: string;
  phone: string;
  onPhoneChange: (value: { indicatif: string; phone: string }) => void;
  error?: boolean;
}

export const InputPhone = forwardRef<HTMLInputElement, InputPhoneProps>(
  ({ className, indicatif, phone, onPhoneChange, error, ...props }, ref) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const currentIndicatif = indicatif || "+225";
    const currentCountry = sortedCountries.find((c) => c.code === currentIndicatif) || sortedCountries[0];

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (
      <div
        ref={dropdownRef}
        className={cn(
          "flex h-10 w-full rounded-md border bg-background text-sm shadow-xs transition-[color,box-shadow] focus-within:ring-[3px] focus-within:ring-ring/50 focus-within:border-ring relative",
          error ? "border-destructive focus-within:ring-destructive/20" : "border-input",
          className
        )}
      >
        <div
          onClick={() => setIsOpen(!isOpen)}
          className="relative flex items-center justify-between gap-1.5 border-r border-input bg-muted/40 px-2.5 cursor-pointer min-w-[90px] hover:bg-muted transition-colors rounded-l-md"
        >
          <div className="flex items-center gap-1.5 pointer-events-none">
            <span className="text-base leading-none">{currentCountry.flag}</span>
            <span className="font-semibold text-foreground text-[13px]">{currentCountry.code}</span>
          </div>
          <ChevronDown className={cn("w-3.5 h-3.5 text-muted-foreground transition-transform duration-200", isOpen && "rotate-180")} />
        </div>

        {isOpen && (
          <div className="absolute top-full left-0 mt-1.5 w-[220px] max-h-[280px] overflow-y-auto rounded-md border border-input bg-popover shadow-md p-1 z-50">
            {sortedCountries.map((c) => (
              <div
                key={`${c.code}-${c.iso}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onPhoneChange({ indicatif: c.code, phone });
                  setIsOpen(false);
                }}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-sm cursor-pointer transition-colors",
                  currentIndicatif === c.code ? "bg-primary/10" : "hover:bg-muted"
                )}
              >
                <span className="text-lg leading-none">{c.flag}</span>
                <div className="flex items-center gap-1.5 text-sm">
                  <span className={cn("font-semibold", currentIndicatif === c.code ? "text-primary" : "text-foreground")}>{c.iso}</span>
                  <span className={cn("font-medium", currentIndicatif === c.code ? "text-primary/70" : "text-muted-foreground")}>{c.code}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        <input
          {...props}
          ref={ref}
          type="tel"
          value={phone || ""}
          onChange={(e) => {
            const cleanPhone = e.target.value.replace(/[^\d\s]/g, "");
            onPhoneChange({ indicatif: currentIndicatif, phone: cleanPhone });
          }}
          className="flex-1 bg-transparent px-3 py-2 outline-none disabled:cursor-not-allowed disabled:opacity-50 placeholder:text-muted-foreground text-foreground"
          placeholder="07 12 34 56 78"
        />
      </div>
    );
  }
);

InputPhone.displayName = "InputPhone";
