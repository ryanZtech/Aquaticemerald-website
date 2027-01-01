// Edit these lists to change what customers can book. (Prices are not shown:
// you quote on WhatsApp.)
export const BOOKING_SERVICES = [
  { id: "clean", label: "Regular tank clean", blurb: "Glass, substrate vacuum, water change, filter check" },
  { id: "deep", label: "Deep clean and reset", blurb: "Full service for a tank that needs a fresh start" },
  { id: "trim", label: "Plant trim and tidy", blurb: "Trimming, replanting and shaping the scape" },
  { id: "algae", label: "Algae and problem fix", blurb: "We find the cause and get it under control" },
  { id: "plant", label: "Planting visit", blurb: "We plant the plants you bought into your tank" },
] as const;

export const BOOKING_PACKAGES = [
  { id: "once", label: "One visit", intervalDays: 0, visits: 1 },
  { id: "w4", label: "Weekly for 4 weeks", intervalDays: 7, visits: 4 },
  { id: "w8", label: "Weekly for 8 weeks", intervalDays: 7, visits: 8 },
  { id: "f8", label: "Fortnightly for 8 weeks", intervalDays: 14, visits: 4 },
  { id: "f12", label: "Fortnightly for 12 weeks", intervalDays: 14, visits: 6 },
] as const;

export const BOOKING_WINDOWS = [
  { id: "morning", label: "Morning (8am to 12pm)" },
  { id: "afternoon", label: "Afternoon (12pm to 4pm)" },
  { id: "evening", label: "Evening (4pm to 7pm)" },
] as const;

/** YYYY-MM-DD strings for every visit of a package, starting on `start`. */
export function visitDates(start: string, intervalDays: number, visits: number): string[] {
  const [y, m, d] = start.split("-").map(Number);
  return Array.from({ length: visits }, (_, i) => {
    const dt = new Date(Date.UTC(y, m - 1, d + i * intervalDays));
    return dt.toISOString().slice(0, 10);
  });
}
