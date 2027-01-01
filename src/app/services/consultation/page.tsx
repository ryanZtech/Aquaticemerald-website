import { getSellerWhatsApp } from "@/lib/dataService";
import ConsultationClient from "@/components/ConsultationClient";

export const revalidate = 60;
export const metadata = {
  title: "Free consultation",
  description: "Send us a photo of your tank or tell us your idea. We reply on WhatsApp or email.",
  alternates: { canonical: "/services/consultation" },
};

export default async function ConsultationPage() {
  const whatsapp = await getSellerWhatsApp();
  return <ConsultationClient whatsapp={whatsapp} />;
}
