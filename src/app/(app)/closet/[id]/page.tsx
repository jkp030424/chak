import { notFound } from "next/navigation";

import { isCategory } from "@/lib/garments";
import { BUCKETS, signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

import { GarmentDetail } from "./garment-detail";

export default async function GarmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: garment } = await supabase
    .from("garments")
    .select("id, category, original_path, cutout_path")
    .eq("id", id)
    .maybeSingle();

  if (!garment || !isCategory(garment.category)) notFound();

  const imageUrl = await signedUrl(
    supabase,
    BUCKETS.garments,
    garment.cutout_path ?? garment.original_path,
  );

  return (
    <GarmentDetail
      id={garment.id}
      initialCategory={garment.category}
      imageUrl={imageUrl}
    />
  );
}
