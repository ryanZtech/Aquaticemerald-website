"use client";

import { useState } from "react";
import { Bell, Check } from "lucide-react";

/** "Tell me when it's back": saves an email or phone number for the shop to follow up. */
export default function NotifyMe({ productId, productName, variantLabel }: { productId: string; productName: string; variantLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/stock-alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, productName, variantLabel, contact }),
      });
      if (res.ok) setState("done");
      else { setError((await res.json().catch(() => ({}))).error || "Something went wrong."); setState("idle"); }
    } catch {
      setError("Something went wrong."); setState("idle");
    }
  };

  if (state === "done") {
    return (
      <p className="mb-4 flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm text-primary">
        <Check className="h-4 w-4" /> Got it. We will message you when it is back.
      </p>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="ae-btn ae-cta mb-4 flex w-full items-center justify-center gap-2 rounded-full border border-primary py-3.5 text-sm font-semibold text-primary cursor-pointer">
        <Bell className="h-4 w-4" /> Notify me when it is back
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="mb-4 rounded-xl border border-border bg-card/70 p-4">
      <p className="mb-2 text-sm">Where should we message you?</p>
      <div className="flex gap-2">
        <input
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="Mobile number or email"
          className="h-10 flex-1 rounded-full border border-input bg-transparent px-4 text-sm outline-none focus:border-primary"
          autoFocus
        />
        <button disabled={state === "sending"} className="rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground cursor-pointer">
          {state === "sending" ? "…" : "Notify me"}
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </form>
  );
}
