"use client";
import { useState } from "react";
import { Check, Copy, Printer } from "lucide-react";
export function CopyAction({
  value,
  label = "Copy link",
}: {
  value?: string;
  label?: string;
}) {
  const [state, set] = useState("");
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value ?? location.href);
          set("Copied");
        } catch {
          set("Select and copy the address from the location bar");
        }
      }}
    >
      {state === "Copied" ? <Check size={14} /> : <Copy size={14} />}
      <span aria-live="polite">{state || label}</span>
    </button>
  );
}
export function PrintAction() {
  return (
    <button onClick={() => window.print()}>
      <Printer size={14} />
      Print
    </button>
  );
}
