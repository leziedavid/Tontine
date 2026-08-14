"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utils";

export interface OtpInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  length?: number;
  masked?: boolean;
  autoComplete?: string;
}

// Saisie du code à 4 chiffres choisi par l'utilisateur (même principe que in-seach :
// pas un OTP envoyé par SMS, un code court traité comme mot de passe).
export function OtpInput({ value, onChange, length = 4, masked = true, autoComplete = "one-time-code" }: OtpInputProps) {
  const inputsRef = useRef<HTMLInputElement[]>([]);

  const handleChange = (digit: string, index: number) => {
    if (!/^[0-9]?$/.test(digit)) return;
    const next = [...value];
    next[index] = digit;
    onChange(next);
    if (digit && index < length - 1) inputsRef.current[index + 1]?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "Backspace" && !value[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <div className="flex justify-center gap-2">
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            if (el) inputsRef.current[i] = el;
          }}
          type={masked ? "password" : "text"}
          value={value[i] || ""}
          maxLength={1}
          inputMode="numeric"
          autoComplete={i === 0 ? autoComplete : "off"}
          onChange={(e) => handleChange(e.target.value, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          className={cn(
            "w-11 h-12 text-center text-base font-semibold rounded-md border border-input bg-background",
            "outline-none focus:ring-[3px] focus:ring-ring/50 focus:border-ring transition-[color,box-shadow]"
          )}
          style={{ fontSize: "16px" }}
        />
      ))}
    </div>
  );
}
