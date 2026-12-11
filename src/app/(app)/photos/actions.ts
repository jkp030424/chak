"use server";

import { revalidatePath } from "next/cache";

import { BUCKETS, removeObjects } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export type PhotoActionState = { error?: string };

export async function saveBodyPhoto(
  imagePath: string,
): Promise<PhotoActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "로그인이 필요합니다." };
  if (!imagePath.startsWith(`${user.id}/`)) {
    return { error: "잘못된 경로입니다. 다시 시도해 주세요." };
  }

  const { data: existing } = await supabase
    .from("body_photos")
    .select("image_path")
    .maybeSingle();

  const { error } = await supabase.from("body_photos").upsert(
    {
      user_id: user.id,
      image_path: imagePath,
      consented_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );

  if (error) {
    await removeObjects(supabase, BUCKETS.photos, [imagePath]);
    return { error: "사진을 저장하지 못했습니다. 다시 시도해 주세요." };
  }

  // 교체한 경우 이전 파일을 지운다.
  if (existing?.image_path && existing.image_path !== imagePath) {
    await removeObjects(supabase, BUCKETS.photos, [existing.image_path]);
  }

  revalidatePath("/photos");
  return {};
}

export async function deleteBodyPhoto(): Promise<PhotoActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "로그인이 필요합니다." };

  const { data: photo } = await supabase
    .from("body_photos")
    .select("id, image_path")
    .maybeSingle();

  if (!photo) return {};

  // 이 사진으로 만든 결과 이미지와, 바로 입어보기로 올린 상품 이미지도 같이 지운다 (F6).
  const { data: tryons } = await supabase
    .from("tryons")
    .select("result_path, temp_top_path, temp_bottom_path")
    .eq("body_photo_id", photo.id);

  const { error } = await supabase
    .from("body_photos")
    .delete()
    .eq("id", photo.id);

  if (error) {
    return { error: "사진을 지우지 못했습니다. 다시 시도해 주세요." };
  }

  await removeObjects(supabase, BUCKETS.photos, [photo.image_path]);
  await removeObjects(
    supabase,
    BUCKETS.results,
    (tryons ?? []).map((t) => t.result_path),
  );
  await removeObjects(
    supabase,
    BUCKETS.temp,
    (tryons ?? []).flatMap((t) => [t.temp_top_path, t.temp_bottom_path]),
  );

  revalidatePath("/photos");
  revalidatePath("/outfits");
  return {};
}
