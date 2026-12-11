import { notFound } from "next/navigation";

import { loadOutfits } from "@/lib/outfits";
import { createClient } from "@/lib/supabase/server";

import { OutfitDetail } from "./outfit-detail";

export default async function OutfitPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const [outfit] = await loadOutfits(supabase, { id });

  if (!outfit) notFound();

  return <OutfitDetail outfit={outfit} />;
}
