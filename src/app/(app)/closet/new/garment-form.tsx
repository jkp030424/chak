"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  CATEGORIES,
  CATEGORY_LABELS,
  isCategory,
  type GarmentCategory,
} from "@/lib/garments";
import {
  ACCEPT_ATTRIBUTE,
  extensionFor,
  imageRejectionReason,
} from "@/lib/images";
import { createClient } from "@/lib/supabase/client";

import { createGarment, discardGarmentUploads } from "../actions";

type Phase = "pick" | "preparing" | "choose" | "saving";

// 사진을 고르는 동안 화면이 다시 열리는 일이 있다. 특히 아이폰에서 홈 화면 앱으로
// 열어 두고 사진 선택기를 띄우면, 돌아왔을 때 페이지가 새로 뜨면서 고른 종류가
// 기본값(상의)으로 돌아간다. 그대로 저장하면 하의가 상의로 들어간다.
// 고른 종류만 세션에 남겨 두고, 저장에 성공하면 지운다.
const CATEGORY_KEY = "chak:new-garment-category";

function rememberCategory(value: GarmentCategory | null) {
  try {
    if (value) sessionStorage.setItem(CATEGORY_KEY, value);
    else sessionStorage.removeItem(CATEGORY_KEY);
  } catch {
    // 저장소를 못 쓰는 환경이면 그냥 넘어간다. 화면 동작에는 지장이 없다.
  }
}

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

  // 서버는 sessionStorage를 읽을 수 없다. 처음 그릴 때 값을 끌어오면 서버가 그린
  // 화면과 어긋나므로(하이드레이션 불일치), 화면이 붙은 뒤에 한 번만 되살린다.
  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = sessionStorage.getItem(CATEGORY_KEY);
    } catch {
      saved = null;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 위 이유로 효과 안에서 복원한다
    if (isCategory(saved)) setCategory(saved);
  }, []);

  function chooseCategory(next: GarmentCategory) {
    setCategory(next);
    rememberCategory(next);
  }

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

  /** 어느 단계에서든 나갈 수 있어야 한다. 올려 둔 파일은 남기지 않는다. */
  function handleCancel() {
    const stale = [originalPath, cutout?.path].filter(
      (path): path is string => Boolean(path),
    );
    if (stale.length > 0) void discardGarmentUploads(stale);
    rememberCategory(null);
    router.push("/closet");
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

    // 저장까지 끝났으면 다음 등록은 기본값에서 시작한다.
    rememberCategory(null);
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
              onClick={() => chooseCategory(value)}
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
          <button
            type="button"
            onClick={handleCancel}
            className="w-full py-1 text-sm text-neutral-500 underline"
          >
            취소하고 옷장으로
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
          <button
            type="button"
            onClick={handleCancel}
            disabled={busy}
            className="w-full py-1 text-sm text-neutral-500 underline disabled:opacity-50"
          >
            취소하고 옷장으로
          </button>
        </div>
      )}

      {phase === "saving" ? (
        <p className="text-center text-sm text-neutral-500">저장 중...</p>
      ) : null}
    </section>
  );
}
