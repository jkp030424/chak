"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { CATEGORIES, CATEGORY_LABELS, type GarmentCategory } from "@/lib/garments";

import { deleteGarment, updateGarmentCategory } from "../actions";

export function GarmentDetail({
  id,
  initialCategory,
  imageUrl,
}: {
  id: string;
  initialCategory: GarmentCategory;
  imageUrl: string | null;
}) {
  const router = useRouter();
  const [category, setCategory] = useState(initialCategory);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function changeCategory(next: GarmentCategory) {
    if (next === category) return;
    const previous = category;
    setCategory(next);
    setError(null);
    setNotice(null);

    startTransition(async () => {
      const result = await updateGarmentCategory(id, next);
      if (result.error) {
        setCategory(previous);
        setError(result.error);
        return;
      }
      setNotice(`${CATEGORY_LABELS[next]}로 옮겼습니다.`);
    });
  }

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteGarment(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.push(`/closet?category=${category}`);
    });
  }

  return (
    <section className="space-y-5">
      <h1 className="text-xl font-bold">옷 상세</h1>

      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-neutral-100">
        {imageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageUrl}
            alt="등록한 옷"
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="text-sm text-neutral-400">이미지를 불러오지 못했습니다.</span>
        )}
      </div>

      <div className="space-y-2">
        <span className="block text-sm text-neutral-700">종류</span>
        <div className="flex gap-2">
          {CATEGORIES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => changeCategory(value)}
              disabled={pending}
              className={`flex-1 rounded-xl py-3 text-sm disabled:opacity-50 ${
                category === value
                  ? "bg-neutral-900 font-semibold text-white"
                  : "border border-neutral-300 text-neutral-600"
              }`}
            >
              {CATEGORY_LABELS[value]}
            </button>
          ))}
        </div>
      </div>

      {notice ? (
        <p role="status" className="text-sm text-neutral-600">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className="w-full rounded-xl border border-red-300 py-3 text-sm font-medium text-red-600 disabled:opacity-50"
      >
        {pending ? "처리 중..." : "이 옷 삭제"}
      </button>
    </section>
  );
}
