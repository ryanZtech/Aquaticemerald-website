"use client";

import { useState } from "react";
import { Camera, X, Send, MessageCircle, Check } from "lucide-react";
import ServicesNav from "./ServicesNav";
import { prepareImageForUpload } from "@/lib/clientImageUpload";

const input = "w-full rounded-xl border border-input bg-transparent px-4 py-3 text-sm outline-none transition-colors focus:border-primary";

export default function ConsultationClient({ whatsapp }: { whatsapp?: string }) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<{ file: File; preview: string }[]>([]);
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [ref, setRef] = useState("");
  const [error, setError] = useState("");

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files, ...Array.from(list).map((file) => ({ file, preview: URL.createObjectURL(file) }))].slice(0, 4);
    setFiles(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setState("sending");
    try {
      const urls: string[] = [];
      for (const { file } of files) {
        const fd = new FormData();
        fd.append("file", await prepareImageForUpload(file));
        const up = await fetch("/api/consultations/upload", { method: "POST", body: fd });
        const data = await up.json().catch(() => ({}));
        if (!up.ok || !data.url) throw new Error(data.error || "A photo could not be uploaded.");
        urls.push(data.url);
      }
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, contact, message, images: urls, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setRef(data.ref);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setState("idle");
    }
  };

  const waText = `Hi Aquatic Emerald! I just sent a consultation request (${ref}). ${files.length ? "I attached photos on the form. " : ""}Looking forward to hearing from you.`;
  const waHref = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(waText)}` : null;

  return (
    <div className="ae-glow">
      <div className="pt-24 pb-24 px-4 max-w-3xl mx-auto">
        <ServicesNav />
        <p className="ae-eyebrow mb-4">Free, no pressure</p>
        <h1 className="font-serif text-5xl sm:text-6xl font-light leading-[1.05] mb-5">Let&apos;s talk about your <em className="text-primary font-medium">tank</em></h1>
        <p className="text-muted-foreground font-light leading-relaxed mb-10 max-w-2xl">
          Send us a photo of your tank, or tell us the idea you have in mind. We will reply with honest advice and, if you like, a quote.
        </p>

        {state === "done" ? (
          <div className="rounded-3xl border border-primary/40 bg-primary/10 p-8 text-center">
            <Check className="mx-auto mb-3 h-8 w-8 text-primary" />
            <h2 className="font-serif text-3xl mb-2">Thank you, we got it</h2>
            <p className="text-muted-foreground font-light mb-6">Your reference is <strong className="text-foreground">{ref}</strong>. We will reply soon. For a faster chat, message us on WhatsApp.</p>
            {waHref && (
              <a href={waHref} target="_blank" rel="noopener noreferrer" className="ae-btn ae-cta inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground">
                <MessageCircle className="h-4 w-4" /> Continue on WhatsApp
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">Your name</span>
                <input className={input} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>
              <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">Mobile or email</span>
                <input className={input} value={contact} onChange={(e) => setContact(e.target.value)} required autoComplete="email" /></label>
            </div>
            <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">Tell us about your tank or idea</span>
              <textarea className={`${input} min-h-36`} value={message} onChange={(e) => setMessage(e.target.value)} required placeholder="e.g. 60cm tank on my desk, I want a lush green scape with low maintenance…" /></label>
            <div>
              <span className="mb-1.5 block text-sm text-muted-foreground">Photos of your tank or inspiration (up to 4)</span>
              <div className="flex flex-wrap gap-3">
                {files.map((f, i) => (
                  <div key={f.preview} className="relative h-24 w-24 overflow-hidden rounded-xl border border-border">
                    <img src={f.preview} alt="" className="h-full w-full object-cover" />
                    <button type="button" onClick={() => setFiles(files.filter((_, n) => n !== i))} className="absolute right-1 top-1 rounded-full bg-black/70 p-1 cursor-pointer" aria-label="Remove photo"><X className="h-3 w-3" /></button>
                  </div>
                ))}
                {files.length < 4 && (
                  <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border text-xs text-muted-foreground hover:border-primary hover:text-primary">
                    <Camera className="h-5 w-5" /> Add photo
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                  </label>
                )}
              </div>
            </div>
            <input className="hidden" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} aria-hidden="true" />
            {error && <p className="text-sm text-red-400">{error}</p>}
            <div className="flex flex-wrap items-center gap-4">
              <button disabled={state === "sending"} className="ae-btn ae-cta inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 text-sm font-semibold text-primary-foreground cursor-pointer disabled:opacity-60">
                <Send className="h-4 w-4" /> {state === "sending" ? "Sending…" : "Send to Aquatic Emerald"}
              </button>
              {whatsapp && (
                <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hi Aquatic Emerald! I would like a consultation about my tank.")}`} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline-offset-4 hover:underline">
                  or just chat on WhatsApp
                </a>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
