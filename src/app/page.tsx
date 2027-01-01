import { getProducts, getStoreSettings, getGalleryItems } from "@/lib/dataService";
import HomeClient from "@/components/HomeClient";

export const revalidate = 60;
export const metadata = { alternates: { canonical: "/" } };

const CLIENT_SAFE_SETTING_KEYS = ["hero_image", "scene_image"] as const;

export default async function Home() {
  const [products, allSettings, galleryItems] = await Promise.all([
    getProducts(),
    getStoreSettings(),
    getGalleryItems(),
  ]);

  const settings = Object.fromEntries(
    CLIENT_SAFE_SETTING_KEYS
      .filter((k) => allSettings[k] !== undefined)
      .map((k) => [k, allSettings[k]]),
  );

  return (
    <HomeClient
      products={products}
      settings={settings}
      installs={galleryItems.slice(0, 3)}
    />
  );
}
