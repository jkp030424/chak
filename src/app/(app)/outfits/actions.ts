"use server";

import { revalidatePath } from "next/cache";

import { BUCKETS, removeObjects } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export type OutfitActionState = { error?: string };

/** F5: 결과에 별점을 매겨 저장한다. */
export async function saveOutfit(input: {
  tryonId: string;
  rating: number;
}): Promise<OutfitActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "로그인이 필요합니다." };

  const rating = Math.round(input.rating);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { error: "별점을 1~5 중에서 골라 주세요." };
  }

  // RLS가 본인 행만 돌려준다.
  const { data: tryon } = await supabase
    .from("tryons")
    .select("id, status")
    .eq("id", input.tryonId)
    .maybeSingle();

  if (!tryon || tryon.status !== "done") {
    return { error: "저장할 결과를 찾지 못했습니다." };
  }

  const { error } = await supabase
    .from("outfits")
    .insert({ user_id: user.id, tryon_id: input.tryonId, rating });

  if (error) {
    return { error: "저장하지 못했습니다. 다시 시도해 주세요." };
  }

  revalidatePath("/outfits");
  return {};
}

/** F6: 저장한 조합을 지우면 결과 이미지도 저장소에서 지운다. */
export async function deleteOutfit(id: string): Promise<OutfitActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "로그인이 필요합니다." };

  const { data: outfit } = await supabase
    .from("outfits")
    .select("id, tryon_id, tryons(result_path, temp_top_path, temp_bottom_path)")
    .eq("id", id)
    .maybeSingle();

  if (!outfit) return { error: "찾지 못했습니다." };

  // 조인 결과는 객체로 오지만, 타입 추론상 배열일 수 있어 둘 다 받는다.
  const embedded = outfit.tryons as unknown;
  const tryon = (Array.isArray(embedded) ? embedded[0] : embedded) as {
    result_path?: string | null;
    temp_top_path?: string | null;
    temp_bottom_path?: string | null;
  } | null;

  // outfits는 tryons에 on delete cascade로 걸려 있어서 tryon을 지우면 함께 사라진다.
  const { error } = await supabase
    .from("tryons")
    .delete()
    .eq("id", outfit.tryon_id);

  if (error) {
    return { error: "삭제하지 못했습니다. 다시 시도해 주세요." };
  }

  await removeObjects(supabase, BUCKETS.results, [tryon?.result_path]);
  // 바로 입어보기로 올린 상품 이미지도 같이 지운다.
  await removeObjects(supabase, BUCKETS.temp, [
    tryon?.temp_top_path,
    tryon?.temp_bottom_path,
  ]);

  revalidatePath("/outfits");
  return {};
}
