import { getSellerWhatsApp } from "@/lib/dataService";
import BookingClient from "@/components/BookingClient";

export const revalidate = 60;
export const metadata = {
  title: "Book a tank service",
  description: "Book a clean, trim or maintenance visit, one-off or weekly and fortnightly packages.",
  alternates: { canonical: "/services/booking" },
};

export default async function BookingPage() {
  const whatsapp = await getSellerWhatsApp();
  return <BookingClient whatsapp={whatsapp} />;
}
