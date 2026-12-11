import Image from "next/image";
import Link from "next/link";

import { loadOutfits } from "@/lib/outfits";
import { createClient } from "@/lib/supabase/server";

import { Stars } from "./stars";

export default async function OutfitsPage() {
  const supabase = await createClient();
  const outfits = await loadOutfits(supabase);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">저장한 조합</h1>
        <Link
          href="/tryon"
          className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white"
        >
          새로 입어보기
        </Link>
      </div>

      {outfits.length === 0 ? (
        <div className="space-y-3 rounded-xl bg-neutral-100 px-4 py-8 text-center">
          <p className="text-sm font-medium text-neutral-700">
            아직 저장한 조합이 없습니다.
          </p>
          <p className="text-xs leading-relaxed text-neutral-600">
            내 사진과 옷을 등록하고 입어본 뒤,
            <br />
            마음에 드는 결과에 별점을 주고 저장해 보세요.
          </p>
          <Link
            href="/photos"
            className="inline-block text-xs text-neutral-700 underline"
          >
            내 사진 등록부터 하기
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {outfits.map((outfit) => (
            <li key={outfit.id}>
              <Link
                href={`/outfits/${outfit.id}`}
                className="flex gap-3 rounded-xl border border-neutral-200 p-3"
              >
                <div className="h-28 w-20 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                  {outfit.resultUrl ? (
                    <Image
                      src={outfit.resultUrl}
                      alt="저장한 결과"
                      width={160}
                      height={224}
                      className="h-full w-full object-cover"
                      unoptimized
                    />
                  ) : null}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                  <Stars rating={outfit.rating} />
                  <div className="flex gap-2">
                    {outfit.garmentUrls.map((url) => (
                      <span
                        key={url}
                        className="h-12 w-12 overflow-hidden rounded-md bg-neutral-100"
                      >
                        <Image
                          src={url}
                          alt="사용한 옷"
                          width={96}
                          height={96}
                          className="h-full w-full object-cover"
                          unoptimized
                        />
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
