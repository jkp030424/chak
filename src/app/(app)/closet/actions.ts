"use server";

import { revalidatePath } from "next/cache";

import { isCategory, type GarmentCategory } from "@/lib/garments";
import { BUCKETS, removeObjects } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export type GarmentActionState = { error?: string };

export async function createGarment(input: {
  category: GarmentCategory;
  originalPath: string;
  cutoutPath: string | null;
  /** 만들었지만 쓰지 않기로 한 파일들 (예: 배경 제거 결과를 버리고 원본으로 저장할 때) */
  discardPaths?: string[];
}): Promise<GarmentActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "로그인이 필요합니다." };
  if (!isCategory(input.category)) return { error: "종류를 골라 주세요." };
  if (!input.originalPath.startsWith(`${user.id}/`)) {
    return { error: "잘못된 경로입니다. 다시 시도해 주세요." };
  }

  const { error } = await supabase.from("garments").insert({
    user_id: user.id,
    category: input.category,
    original_path: input.originalPath,
    cutout_path: input.cutoutPath,
  });

  if (error) {
    return { error: "옷을 저장하지 못했습니다. 다시 시도해 주세요." };
  }

  // 고르지 않은 쪽 파일은 Storage에 남기지 않는다.
  await removeObjects(supabase, BUCKETS.garments, input.discardPaths ?? []);

  revalidatePath("/closet");
  return {};
}

/** 저장하지 않고 다른 사진을 고를 때, 이미 올린 파일을 지운다. */
export async function discardGarmentUploads(
  paths: string[],
): Promise<GarmentActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { error: "로그인이 필요합니다." };

  await removeObjects(
    supabase,
    BUCKETS.garments,
    paths.filter((path) => path.startsWith(`${user.id}/`)),
  );
  return {};
}

export async function updateGarmentCategory(
  id: string,
  category: GarmentCategory,
): Promise<GarmentActionState> {
  if (!isCategory(category)) return { error: "종류를 골라 주세요." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("garments")
    .update({ category })
    .eq("id", id);

  if (error) {
    return { error: "종류를 바꾸지 못했습니다. 다시 시도해 주세요." };
  }

  revalidatePath("/closet");
  revalidatePath(`/closet/${id}`);
  return {};
}

export async function deleteGarment(id: string): Promise<GarmentActionState> {
  const supabase = await createClient();

  const { data: garment } = await supabase
    .from("garments")
    .select("original_path, cutout_path")
    .eq("id", id)
    .maybeSingle();

  if (!garment) return { error: "이미 삭제된 옷입니다." };

  const { error } = await supabase.from("garments").delete().eq("id", id);
  if (error) {
    return { error: "옷을 지우지 못했습니다. 다시 시도해 주세요." };
  }

  await removeObjects(supabase, BUCKETS.garments, [
    garment.original_path,
    garment.cutout_path,
  ]);

  revalidatePath("/closet");
  return {};
}
