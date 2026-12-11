"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { OutfitCard } from "@/lib/outfits";

import { deleteOutfit } from "../actions";
import { Stars } from "../stars";

export function OutfitDetail({ outfit }: { outfit: OutfitCard }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setError(null);
    setBusy(true);
    const result = await deleteOutfit(outfit.id);
    if (result.error) {
      setError(result.error);
      setBusy(false);
      return;
    }
    router.push("/outfits");
    router.refresh();
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">저장한 조합</h1>
        <Link href="/outfits" className="text-sm text-neutral-500 underline">
          목록
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl bg-neutral-100">
        {outfit.resultUrl ? (
          <Image
            src={outfit.resultUrl}
            alt="저장한 결과"
            width={768}
            height={1024}
            className="h-auto w-full"
            unoptimized
          />
        ) : null}
      </div>

      <Stars rating={outfit.rating} />

      <p className="text-xs text-neutral-500">
        예상 착용 모습이며 실제와 다를 수 있습니다.
      </p>

      {outfit.garmentUrls.length > 0 ? (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">사용한 옷</h2>
          <div className="flex gap-2">
            {outfit.garmentUrls.map((url) => (
              <span
                key={url}
                className="h-20 w-20 overflow-hidden rounded-lg bg-neutral-100"
              >
                <Image
                  src={url}
                  alt="사용한 옷"
                  width={160}
                  height={160}
                  className="h-full w-full object-cover"
                  unoptimized
                />
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="w-full rounded-xl border border-red-300 py-3 text-sm font-medium text-red-600 disabled:opacity-50"
      >
        {busy ? "삭제 중…" : "이 조합 삭제"}
      </button>
    </section>
  );
}
