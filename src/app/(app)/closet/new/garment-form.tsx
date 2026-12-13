"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { CATEGORIES, CATEGORY_LABELS, type GarmentCategory } from "@/lib/garments";
import {
  ACCEPT_ATTRIBUTE,
  extensionFor,
  imageRejectionReason,
} from "@/lib/images";
import { createClient } from "@/lib/supabase/client";

import { createGarment, discardGarmentUploads } from "../actions";

type Phase = "pick" | "preparing" | "choose" | "saving";

export function GarmentForm({
  userId,
  backgroundRemovalAvailable,
}: {
  userId: string;
  backgroundRemovalAvailable: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<GarmentCategory>("top");
  const [file, setFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [originalPath, setOriginalPath] = useState<string | null>(null);
  const [cutout, setCutout] = useState<{ path: string; url: string } | null>(
    null,
  );
  const [phase, setPhase] = useState<Phase>("pick");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function pickFile(selected: File | null) {
    setError(null);
    setNotice(null);

    // 이미 올려둔 파일이 있으면 지우고 시작한다.
    const stale = [originalPath, cutout?.path].filter(
      (path): path is string => Boolean(path),
    );
    if (stale.length > 0) void discardGarmentUploads(stale);

    setCutout(null);
    setOriginalPath(null);
    setPhase("pick");

    if (!selected) {
      setFile(null);
      setLocalPreview(null);
      return;
    }

    const reason = imageRejectionReason(selected);
    if (reason) {
      setError(reason);
      setFile(null);
      setLocalPreview(null);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setFile(selected);
    setLocalPreview(URL.createObjectURL(selected));
  }

  async function handlePrepare() {
    if (!file) return;
    setError(null);
    setNotice(null);
    setPhase("preparing");

    const supabase = createClient();
    const path = `${userId}/original-${crypto.randomUUID()}.${extensionFor(file)}`;
    const { error: uploadError } = await supabase.storage
      .from("garments")
      .upload(path, file, { contentType: file.type });

    if (uploadError) {
      setPhase("pick");
      setError("이미지를 올리지 못했습니다. 다시 시도해 주세요.");
      return;
    }

    setOriginalPath(path);

    if (!backgroundRemovalAvailable) {
      setNotice(
        "배경 제거는 아직 설정되지 않았습니다. 지금은 원본으로 저장할 수 있습니다.",
      );
      setPhase("choose");
      return;
    }

    try {
      const response = await fetch("/api/remove-background", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path }),
      });
      const data: { cutoutPath?: string; cutoutUrl?: string; error?: string } =
        await response.json();

      if (!response.ok || !data.cutoutPath || !data.cutoutUrl) {
        setNotice(
          `${data.error ?? "배경 제거에 실패했습니다."} 원본으로 저장할 수 있습니다.`,
        );
      } else {
        setCutout({ path: data.cutoutPath, url: data.cutoutUrl });
      }
    } catch {
      setNotice("배경 제거에 실패했습니다. 원본으로 저장할 수 있습니다.");
    }

    setPhase("choose");
  }

  async function handleSave(useCutout: boolean) {
    if (!originalPath) return;
    setError(null);
    setPhase("saving");

    const result = await createGarment({
      category,
      originalPath,
      cutoutPath: useCutout ? (cutout?.path ?? null) : null,
      // 배경 제거 결과를 버리고 원본으로 저장하면 그 파일은 지운다.
      discardPaths: !useCutout && cutout ? [cutout.path] : [],
    });

    if (result.error) {
      setPhase("choose");
      setError(result.error);
      return;
    }

    router.push(`/closet?category=${category}`);
  }

  const busy = phase === "preparing" || phase === "saving";

  return (
    <section className="space-y-5">
      <h1 className="text-xl font-bold">옷 등록</h1>

      <div className="space-y-2">
        <span className="block text-sm text-neutral-700">종류</span>
        <div className="flex gap-2">
          {CATEGORIES.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setCategory(value)}
              disabled={busy}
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

      {localPreview ? (
        <div className="grid grid-cols-2 gap-2">
          <figure className="space-y-1">
            <div className="aspect-square overflow-hidden rounded-xl bg-neutral-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={localPreview}
                alt="올린 원본"
                className="h-full w-full object-contain"
              />
            </div>
            <figcaption className="text-center text-xs text-neutral-500">
              원본
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[repeating-conic-gradient(#f5f5f5_0_25%,#ffffff_0_50%)] bg-[length:16px_16px]">
              {cutout ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={cutout.url}
                  alt="배경을 지운 결과"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="px-2 text-center text-xs text-neutral-400">
                  {phase === "preparing" ? "배경 지우는 중..." : "배경 제거 결과"}
                </span>
              )}
            </div>
            <figcaption className="text-center text-xs text-neutral-500">
              배경 제거
            </figcaption>
          </figure>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex aspect-square w-full items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 text-sm text-neutral-500"
        >
          옷 사진 고르기
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
        className="hidden"
      />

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

      {phase === "choose" ? (
        <div className="space-y-2">
          {cutout ? (
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="w-full rounded-xl bg-neutral-900 py-3 text-base font-medium text-white"
            >
              이대로 저장
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => handleSave(false)}
            className={`w-full rounded-xl py-3 text-base font-medium ${
              cutout
                ? "border border-neutral-300"
                : "bg-neutral-900 text-white"
            }`}
          >
            원본으로 저장
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-full py-1 text-sm text-neutral-500 underline"
          >
            다른 사진 고르기
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={handlePrepare}
            disabled={!file || busy}
            className="w-full rounded-xl bg-neutral-900 py-3 text-base font-medium text-white disabled:opacity-40"
          >
            {phase === "preparing" ? "준비 중..." : "다음"}
          </button>
          {/* 미리보기가 드롭존을 가리므로, 잘못 고른 사진을 바꿀 길을 남겨 둔다 */}
          {localPreview ? (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="w-full py-1 text-sm text-neutral-500 underline disabled:opacity-50"
            >
              다른 사진 고르기
            </button>
          ) : null}
        </div>
      )}

      {phase === "saving" ? (
        <p className="text-center text-sm text-neutral-500">저장 중...</p>
      ) : null}
    </section>
  );
}
