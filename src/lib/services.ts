export interface Service {
  id: string;
  title: string;
  tagline: string;
  description: string;
  includes: string[];
  /** Optional photo, e.g. "/services/maintenance.webp" (put the file in public/services). */
  image?: string;
}

// Edit this list to change the Services page and the Services preview on the home page.
export const SERVICES: Service[] = [
  {
    id: "installation",
    title: "Custom Aquascape Installation",
    tagline: "Designed and built around your space",
    description:
      "A planted tank designed for your room and your taste, from a desktop nano to a large display. We handle the layout, hardscape, planting and setup, so it arrives ready to enjoy.",
    includes: ["Design and layout", "Hardscape and planting", "Full setup and cycling advice"],
  },
  {
    id: "rescaping",
    title: "Rescaping and Redesign",
    tagline: "A fresh look for a tank you already own",
    description:
      "Tired of your layout, or has the tank grown out of shape? We trim, replant and rework the scape into something clean and balanced, keeping the plants and livestock that are doing well.",
    includes: ["New layout and plant selection", "Hardscape changes", "Livestock handled with care"],
  },
  {
    id: "maintenance",
    title: "Regular Maintenance",
    tagline: "Monthly care so it always looks its best",
    description:
      "A regular visit to keep your aquascape healthy and sharp: pruning, water changes, glass and equipment cleaning, and a check on water and livestock.",
    includes: ["Trimming and plant care", "Water change and glass clean", "Equipment check"],
  },
  {
    id: "deep-clean",
    title: "Deep Clean and Reset",
    tagline: "A one-off restart for a tired tank",
    description:
      "A thorough clean for tanks that have been neglected or are overdue for attention, including filters and equipment, to bring them back to a healthy, good-looking state.",
    includes: ["Filter and equipment service", "Substrate and glass clean", "Plant tidy"],
  },
  {
    id: "troubleshooting",
    title: "Algae and Problem Solving",
    tagline: "Find the cause, fix it properly",
    description:
      "Algae outbreaks, struggling plants or unstable water. We work out what is causing it and put the tank back on track, rather than just wiping away the symptoms.",
    includes: ["Diagnosis", "Treatment plan", "Follow-up advice"],
  },
  {
    id: "commercial",
    title: "Commercial and Corporate",
    tagline: "Living centrepieces for lobbies and venues",
    description:
      "Statement aquascapes for restaurants, hotels, offices and public spaces, designed to impress and built to be easy to keep looking good with ongoing servicing.",
    includes: ["Site consultation", "Custom design and install", "Ongoing servicing"],
  },
  {
    id: "consultation",
    title: "Consultation",
    tagline: "Make a plan before you spend",
    description:
      "Not sure where to start? Talk through your space, budget and the look you want, and leave with a clear plan for the tank.",
    includes: ["Space and budget review", "Equipment and plant guidance", "A clear plan"],
  },
];
