import { Leaf, Sun, Wind } from "lucide-react";

function tone(value: string, kind: "care" | "light" | "co2") {
  const v = value.toLowerCase();
  if (kind === "care") {
    if (/easy|begin|hardy/.test(v)) return "border-emerald-500/40 text-emerald-300";
    if (/mod|med|inter/.test(v)) return "border-yellow-500/40 text-yellow-300";
    if (/hard|expert|advanc|diff/.test(v)) return "border-red-500/40 text-red-300";
  }
  if (kind === "co2") {
    if (v === "no") return "border-emerald-500/40 text-emerald-300";
    if (v === "helpful") return "border-yellow-500/40 text-yellow-300";
    if (v === "yes") return "border-orange-500/40 text-orange-300";
  }
  return "border-white/20 text-white/70";
}

/** Small at-a-glance labels: how hard, how much light, does it need CO2. */
export default function CareChips({ careLevel, light, co2, className = "" }: { careLevel?: string; light?: string; co2?: string; className?: string }) {
  const chips = [
    careLevel && { Icon: Leaf, text: careLevel, cls: tone(careLevel, "care"), title: "Care level" },
    light && { Icon: Sun, text: `${light} light`.replace(/ light light$/i, " light"), cls: tone(light, "light"), title: "Light needed" },
    co2 && { Icon: Wind, text: co2 === "No" ? "No CO₂ needed" : co2 === "Yes" ? "Needs CO₂" : co2 === "Helpful" ? "CO₂ helps" : co2, cls: tone(co2, "co2"), title: "CO₂" },
  ].filter(Boolean) as { Icon: typeof Leaf; text: string; cls: string; title: string }[];
  if (chips.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {chips.map((c) => (
        <span key={c.title} title={c.title} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${c.cls}`}>
          <c.Icon className="h-3 w-3" /> {c.text}
        </span>
      ))}
    </div>
  );
}
