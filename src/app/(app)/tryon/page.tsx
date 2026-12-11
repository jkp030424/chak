import { CATEGORIES, type GarmentCategory } from "@/lib/garments";
import { BUCKETS, signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { tryOnProvider } from "@/lib/vton";

import { TryOnScreen } from "./tryon-screen";

export default async function TryOnPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: photo }, { data: garments }] = await Promise.all([
    supabase.from("body_photos").select("image_path").maybeSingle(),
    supabase
      .from("garments")
      .select("id, category, original_path, cutout_path")
      .order("created_at", { ascending: false }),
  ]);

  const items = await Promise.all(
    (garments ?? []).map(async (garment) => ({
      id: garment.id as string,
      category: garment.category as GarmentCategory,
      url: await signedUrl(
        supabase,
        BUCKETS.garments,
        garment.cutout_path ?? garment.original_path,
      ),
    })),
  );

  const provider = tryOnProvider();
  const supported = Object.fromEntries(
    CATEGORIES.map((category) => [category, provider.supports(category)]),
  ) as Record<GarmentCategory, boolean>;

  return (
    <TryOnScreen
      userId={user!.id}
      hasPhoto={Boolean(photo?.image_path)}
      garments={items.filter((item): item is typeof item & { url: string } =>
        Boolean(item.url),
      )}
      supported={supported}
    />
  );
}
