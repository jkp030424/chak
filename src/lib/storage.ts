import type { SupabaseClient } from "@supabase/supabase-js";

export const BUCKETS = {
  photos: "photos",
  garments: "garments",
  temp: "temp",
  results: "results",
} as const;

export type BucketName = (typeof BUCKETS)[keyof typeof BUCKETS];

const SIGNED_URL_TTL_SECONDS = 60 * 10;

export async function signedUrl(
  supabase: SupabaseClient,
  bucket: BucketName,
  path: string | null | undefined,
  ttlSeconds = SIGNED_URL_TTL_SECONDS,
): Promise<string | null> {
  if (!path) return null;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, ttlSeconds);

  if (error || !data) return null;
  return data.signedUrl;
}

export async function removeObjects(
  supabase: SupabaseClient,
  bucket: BucketName,
  paths: (string | null | undefined)[],
) {
  const valid = paths.filter((p): p is string => Boolean(p));
  if (valid.length === 0) return;
  await supabase.storage.from(bucket).remove(valid);
}
