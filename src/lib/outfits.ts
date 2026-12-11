import type { SupabaseClient } from "@supabase/supabase-js";

import { BUCKETS, signedUrl } from "@/lib/storage";

export interface OutfitCard {
  id: string;
  rating: number;
  resultUrl: string | null;
  /** 이 조합에 쓴 옷 썸네일 (옷장 옷이거나 바로 올린 상품 이미지) */
  garmentUrls: string[];
}

interface TryonRow {
  result_path: string | null;
  top_garment_id: string | null;
  bottom_garment_id: string | null;
  temp_top_path: string | null;
  temp_bottom_path: string | null;
}

const SELECT =
  "id, rating, created_at, tryons(result_path, top_garment_id, bottom_garment_id, temp_top_path, temp_bottom_path)";

/** 별점 높은 순, 같으면 최근 순으로 저장한 조합을 읽는다. */
export async function loadOutfits(
  supabase: SupabaseClient,
  options: { id?: string } = {},
): Promise<OutfitCard[]> {
  let query = supabase.from("outfits").select(SELECT);
  if (options.id) query = query.eq("id", options.id);

  const { data } = await query
    .order("rating", { ascending: false })
    .order("created_at", { ascending: false });

  const rows = ((data ?? []) as unknown[]).map((raw) => {
    const row = raw as {
      id: string;
      rating: number;
      tryons: TryonRow | TryonRow[] | null;
    };
    // 조인 결과는 객체로 오지만, 타입 추론상 배열일 수 있어 둘 다 받는다.
    return {
      id: row.id,
      rating: row.rating,
      tryons: (Array.isArray(row.tryons) ? row.tryons[0] : row.tryons) ?? null,
    };
  });

  // 썸네일에 쓸 옷을 한 번에 읽는다.
  const garmentIds = rows.flatMap((row) =>
    [row.tryons?.top_garment_id, row.tryons?.bottom_garment_id].filter(
      (value): value is string => Boolean(value),
    ),
  );

  const garmentPaths = new Map<string, string>();
  if (garmentIds.length > 0) {
    const { data: garments } = await supabase
      .from("garments")
      .select("id, original_path, cutout_path")
      .in("id", garmentIds);

    for (const garment of garments ?? []) {
      garmentPaths.set(
        garment.id as string,
        (garment.cutout_path ?? garment.original_path) as string,
      );
    }
  }

  return Promise.all(
    rows.map(async (row) => {
      const tryon = row.tryons;

      const thumbs = await Promise.all([
        signedUrl(
          supabase,
          BUCKETS.garments,
          tryon?.top_garment_id
            ? garmentPaths.get(tryon.top_garment_id)
            : null,
        ),
        signedUrl(supabase, BUCKETS.temp, tryon?.temp_top_path),
        signedUrl(
          supabase,
          BUCKETS.garments,
          tryon?.bottom_garment_id
            ? garmentPaths.get(tryon.bottom_garment_id)
            : null,
        ),
        signedUrl(supabase, BUCKETS.temp, tryon?.temp_bottom_path),
      ]);

      return {
        id: row.id,
        rating: row.rating,
        resultUrl: await signedUrl(
          supabase,
          BUCKETS.results,
          tryon?.result_path,
        ),
        garmentUrls: thumbs.filter((url): url is string => Boolean(url)),
      };
    }),
  );
}
