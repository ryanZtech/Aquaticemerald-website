import { getSellerWhatsApp } from "@/lib/dataService";
import ServicesClient from "@/components/ServicesClient";

export const revalidate = 60;
export const metadata = {
  title: "Services",
  description:
    "Custom aquascape installation, rescaping, regular maintenance and more across Sydney's Hills District.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const whatsapp = await getSellerWhatsApp();
  return <ServicesClient whatsapp={whatsapp} />;
}
