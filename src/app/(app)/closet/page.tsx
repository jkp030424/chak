import Image from "next/image";
import Link from "next/link";

import { CATEGORIES, CATEGORY_LABELS, isCategory } from "@/lib/garments";
import { BUCKETS, signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export default async function ClosetPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category: raw } = await searchParams;
  const category = isCategory(raw) ? raw : "top";

  const supabase = await createClient();
  const { data: garments } = await supabase
    .from("garments")
    .select("id, original_path, cutout_path")
    .eq("category", category)
    .order("created_at", { ascending: false });

  const items = await Promise.all(
    (garments ?? []).map(async (garment) => ({
      id: garment.id as string,
      url: await signedUrl(
        supabase,
        BUCKETS.garments,
        garment.cutout_path ?? garment.original_path,
      ),
    })),
  );

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">옷장</h1>
        <Link
          href="/closet/new"
          className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white"
        >
          옷 등록
        </Link>
      </div>

      <div className="flex gap-2">
        {CATEGORIES.map((value) => {
          const active = value === category;
          return (
            <Link
              key={value}
              href={`/closet?category=${value}`}
              className={`flex-1 rounded-xl py-2 text-center text-sm ${
                active
                  ? "bg-neutral-900 font-semibold text-white"
                  : "border border-neutral-300 text-neutral-600"
              }`}
            >
              {CATEGORY_LABELS[value]}
            </Link>
          );
        })}
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl bg-neutral-100 px-4 py-8 text-center text-sm text-neutral-600">
          아직 등록한 {CATEGORY_LABELS[category]}가 없습니다.
          <br />
          오른쪽 위 [옷 등록]으로 추가해 주세요.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/closet/${item.id}`}
                className="block aspect-square overflow-hidden rounded-xl bg-neutral-100"
              >
                {item.url ? (
                  <Image
                    src={item.url}
                    alt=""
                    width={200}
                    height={200}
                    className="h-full w-full object-cover"
                    unoptimized
                  />
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
