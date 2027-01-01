import { getFaqs } from "@/lib/dataService";
import Accordion from "@/components/Accordion";
import ServicesNav from "@/components/ServicesNav";

export const revalidate = 60;
export const metadata = { title: "Services FAQ", description: "Answers about Aquatic Emerald services, bookings and ordering.", alternates: { canonical: "/services/faq" } };

export default async function ServicesFaqPage() {
  const faqs = await getFaqs();
  return (
    <div className="pt-24 pb-20 px-4 max-w-4xl mx-auto min-h-screen">
      <ServicesNav />
      <div className="mb-10">
        <p className="ae-eyebrow mb-4">Good to know</p>
        <h1 className="font-serif text-4xl sm:text-6xl font-light mb-4">Frequently asked</h1>
        <p className="text-muted-foreground font-light max-w-2xl">Quick answers about our services, visits and ordering. Can&apos;t see yours? Use the consultation page and ask us directly.</p>
      </div>
      {faqs.length === 0 ? (
        <p className="text-muted-foreground text-sm font-light py-12 text-center">No FAQs available yet.</p>
      ) : (
        <Accordion items={faqs.map((f) => ({ id: f.id, title: f.title, body: f.body }))} />
      )}
    </div>
  );
}
