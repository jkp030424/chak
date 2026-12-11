"use server";

import { BUCKETS, removeObjects } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

/** 바로 입어보기(F4)로 올렸다가 쓰지 않기로 한 상품 이미지를 지운다. */
export async function discardTempUploads(paths: string[]) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return;

  await removeObjects(
    supabase,
    BUCKETS.temp,
    paths.filter((path) => path.startsWith(`${user.id}/`)),
  );
}
