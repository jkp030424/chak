"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { AiNotice } from "../ai-notice";
import { CATEGORIES, CATEGORY_LABELS, type GarmentCategory } from "@/lib/garments";
import {
  ACCEPT_ATTRIBUTE,
  extensionFor,
  imageRejectionReason,
} from "@/lib/images";
import { createClient } from "@/lib/supabase/client";

import { saveOutfit } from "../outfits/actions";
import { discardTempUploads } from "./actions";

const POLL_INTERVAL_MS = 2500;

interface Garment {
  id: string;
  category: GarmentCategory;
  url: string;
}

/** 옷장에서 고른 옷이거나, 바로 입어보려고 올린 상품 이미지(F4) */
type Pick =
  | { kind: "garment"; id: string; url: string }
  | { kind: "temp"; path: string; url: string };

type Phase = "select" | "running" | "done" | "failed";

export function TryOnScreen({
  userId,
  hasPhoto,
  garments,
  supported,
}: {
  userId: string;
  hasPhoto: boolean;
  garments: Garment[];
  supported: Record<GarmentCategory, boolean>;
}) {
  const supabase = createClient();
  const router = useRouter();

  const [picked, setPicked] = useState<Record<GarmentCategory, Pick | null>>({
    top: null,
    bottom: null,
  });
  const [phase, setPhase] = useState<Phase>("select");
  const [jobId, setJobId] = useState<string | null>(null);
  const [step, setStep] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultId, setResultId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [saving, setSaving] = useState(false);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<GarmentCategory | null>(null);

  const previews = useRef<string[]>([]);
  // [취소]를 id가 돌아오기 전에 누를 수 있다. 그때는 id를 받자마자 취소한다.
  const cancelRequested = useRef(false);

  useEffect(
    () => () => {
      previews.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );

  // 생성은 응답 뒤 백그라운드에서 돌기 때문에 상태를 주기적으로 물어본다.
  useEffect(() => {
    if (!jobId) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      const response = await fetch(`/api/tryon/${jobId}`).catch(() => null);
      if (cancelled) return;

      if (!response?.ok) {
        setError("진행 상태를 확인하지 못했습니다. 다시 시도해 주세요.");
        setPhase("failed");
        setJobId(null);
        return;
      }

      const data = await response.json();
      if (cancelled) return;

      setStep(data.step ?? null);

      if (data.status === "done") {
        setResultId(jobId);
        setRating(0);
        setResultUrl(data.resultUrl ?? null);
        setDurationMs(data.durationMs ?? null);
        setPhase("done");
        setJobId(null);
        return;
      }

      if (data.status === "failed") {
        setError(data.error ?? "생성에 실패했습니다.");
        setPhase("failed");
        setJobId(null);
        return;
      }

      timer = setTimeout(tick, POLL_INTERVAL_MS);
    };

    timer = setTimeout(tick, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [jobId]);

  /** 생성 중 취소. 폴링을 멈추고 고른 옷은 그대로 둔 채 선택 화면으로 돌아간다. */
  function cancelRun() {
    cancelRequested.current = true;
    const id = jobId;
    setJobId(null);
    setStep(null);
    setError(null);
    setPhase("select");
    // 서버 행을 failed/사용자 취소로 바꾼다. after()가 이걸 보고 결과를 남기지 않는다.
    if (id) {
      void fetch(`/api/tryon/${id}/cancel`, { method: "POST" }).catch(() => null);
    }
  }

  function setPick(category: GarmentCategory, next: Pick | null) {
    setError(null);
    setPicked((current) => {
      const previous = current[category];
      // 바로 올린 상품 이미지를 바꾸면 이전 파일은 지운다.
      if (previous?.kind === "temp" && previous.path !== (next as { path?: string })?.path) {
        void discardTempUploads([previous.path]);
      }
      return { ...current, [category]: next };
    });
  }

  function toggleGarment(garment: Garment) {
    const current = picked[garment.category];
    const same = current?.kind === "garment" && current.id === garment.id;
    setPick(
      garment.category,
      same ? null : { kind: "garment", id: garment.id, url: garment.url },
    );
  }

  async function uploadTemp(category: GarmentCategory, file: File | null) {
    if (!file) return;

    const reason = imageRejectionReason(file);
    if (reason) {
      setError(reason);
      return;
    }

    setError(null);
    setUploading(category);

    // F4: temp 버킷에만 두고 옷장(garments)에는 넣지 않는다.
    const path = `${userId}/${category}-${crypto.randomUUID()}.${extensionFor(file)}`;
    const { error: uploadError } = await supabase.storage
      .from("temp")
      .upload(path, file, { contentType: file.type });

    setUploading(null);

    if (uploadError) {
      setError("상품 이미지를 올리지 못했습니다. 다시 시도해 주세요.");
      return;
    }

    const preview = URL.createObjectURL(file);
    previews.current.push(preview);
    setPick(category, { kind: "temp", path, url: preview });
  }

  async function start() {
    cancelRequested.current = false;
    setError(null);
    setResultUrl(null);
    setResultId(null);
    setRating(0);
    setDurationMs(null);
    setStep("준비 중");
    setPhase("running");

    const response = await fetch("/api/tryon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topGarmentId: picked.top?.kind === "garment" ? picked.top.id : null,
        bottomGarmentId:
          picked.bottom?.kind === "garment" ? picked.bottom.id : null,
        tempTopPath: picked.top?.kind === "temp" ? picked.top.path : null,
        tempBottomPath:
          picked.bottom?.kind === "temp" ? picked.bottom.path : null,
      }),
    }).catch(() => null);

    if (!response?.ok) {
      if (cancelRequested.current) return;
      const message = await response?.json().catch(() => null);
      setError(message?.error ?? "생성을 시작하지 못했습니다.");
      setPhase("failed");
      return;
    }

    const { id } = await response.json();

    // id가 오기 전에 취소를 눌렀으면 지금 취소한다.
    if (cancelRequested.current) {
      void fetch(`/api/tryon/${id}/cancel`, { method: "POST" }).catch(() => null);
      return;
    }

    setJobId(id);
  }

  async function save() {
    if (!resultId || rating < 1) return;

    setError(null);
    setSaving(true);
    const result = await saveOutfit({ tryonId: resultId, rating });
    setSaving(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    router.push("/outfits");
    router.refresh();
  }

  if (!hasPhoto) {
    return (
      <section className="space-y-4">
        <h1 className="text-xl font-bold">입어보기</h1>
        <p className="rounded-xl bg-neutral-100 px-4 py-8 text-center text-sm leading-relaxed text-neutral-600">
          먼저 내 정면 전신 사진을 등록해 주세요.
        </p>
        <Link
          href="/photos"
          className="block rounded-xl bg-neutral-900 py-3 text-center text-sm font-semibold text-white"
        >
          내 사진 등록하러 가기
        </Link>
      </section>
    );
  }

  if (phase === "running") {
    return (
      <section className="space-y-4">
        <h1 className="text-xl font-bold">입어보기</h1>
        <div className="flex flex-col items-center gap-3 rounded-xl bg-neutral-100 px-4 py-10">
          <span
            className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900"
            role="status"
            aria-label="생성 중"
          />
          <p className="text-sm font-medium text-neutral-700">
            {step ?? "준비 중"}
          </p>
          <p className="text-xs text-neutral-500">
            보통 1분 안에 끝납니다. 화면을 그대로 두세요.
          </p>
        </div>
        <button
          type="button"
          onClick={cancelRun}
          className="w-full rounded-xl border border-neutral-300 py-3 text-sm font-medium text-neutral-700"
        >
          취소
        </button>
        <p className="text-center text-xs text-neutral-500">
          취소해도 고른 옷은 그대로 남습니다.
        </p>
      </section>
    );
  }

  if (phase === "done" && resultUrl) {
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-1">
          {/* 결과는 탭이 아니라 입어보기 안의 단계라, 나갈 길을 여기에 둔다 */}
          <button
            type="button"
            aria-label="뒤로"
            onClick={() => setPhase("select")}
            className="-ml-2 flex size-9 items-center justify-center rounded-lg text-xl leading-none text-neutral-700"
          >
            ←
          </button>
          <h1 className="text-xl font-bold">결과 확인</h1>
        </div>

        <div className="overflow-hidden rounded-xl bg-neutral-100">
          <Image
            src={resultUrl}
            alt="입어본 결과"
            width={768}
            height={1024}
            className="h-auto w-full"
            unoptimized
          />
        </div>

        <p className="text-center text-xs text-neutral-500">
          예상 착용 모습이며 실제와 다를 수 있습니다.
          {durationMs ? ` (${(durationMs / 1000).toFixed(1)}초)` : null}
        </p>

        <div className="space-y-2">
          <p className="text-sm font-semibold">이 조합에 별점을 주세요</p>
          <div className="flex justify-center gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={`별점 ${value}점`}
                aria-pressed={rating === value}
                className={`text-3xl leading-none ${
                  value <= rating ? "text-amber-500" : "text-neutral-300"
                }`}
              >
                ★
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <button
          type="button"
          onClick={save}
          disabled={rating < 1 || saving}
          className="w-full rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white disabled:bg-neutral-300"
        >
          {saving ? "저장 중…" : "저장"}
        </button>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPhase("select")}
            className="flex-1 rounded-xl border border-neutral-300 py-3 text-sm font-medium text-neutral-700"
          >
            옷 다시 고르기
          </button>
          <button
            type="button"
            onClick={start}
            className="flex-1 rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white"
          >
            다시 생성
          </button>
        </div>
      </section>
    );
  }

  const canStart = Boolean(picked.top || picked.bottom);

  return (
    <section className="space-y-5">
      <h1 className="text-xl font-bold">입어보기</h1>

      {phase === "failed" && error ? (
        <div className="space-y-2 rounded-xl bg-red-50 px-4 py-3">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={start}
            className="w-full rounded-lg bg-red-600 py-2 text-sm font-semibold text-white"
          >
            다시 시도
          </button>
        </div>
      ) : null}

      {phase !== "failed" && error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {CATEGORIES.map((category) => {
        const options = garments.filter((item) => item.category === category);
        const chosen = picked[category];
        const usable = supported[category];

        return (
          <div key={category} className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                {CATEGORY_LABELS[category]}
              </h2>
              {chosen ? (
                <button
                  type="button"
                  onClick={() => setPick(category, null)}
                  className="text-xs text-neutral-500 underline"
                >
                  선택 해제
                </button>
              ) : null}
            </div>

            {!usable ? (
              <p className="rounded-xl bg-neutral-100 px-4 py-4 text-xs leading-relaxed text-neutral-600">
                지금 쓰는 생성 모델은 {CATEGORY_LABELS[category]}를 입힐 수
                없습니다.
              </p>
            ) : (
              <>
                {options.length === 0 ? (
                  <p className="rounded-xl bg-neutral-100 px-4 py-4 text-xs text-neutral-600">
                    옷장에 등록한 {CATEGORY_LABELS[category]}가 없습니다.
                    아래에서 상품 이미지를 바로 올릴 수 있습니다.
                  </p>
                ) : (
                  <ul className="grid grid-cols-4 gap-2">
                    {options.map((garment) => {
                      const active =
                        chosen?.kind === "garment" && chosen.id === garment.id;
                      return (
                        <li key={garment.id}>
                          <button
                            type="button"
                            onClick={() => toggleGarment(garment)}
                            aria-pressed={active}
                            className={`block aspect-square w-full overflow-hidden rounded-lg bg-neutral-100 ${
                              active ? "ring-2 ring-neutral-900" : ""
                            }`}
                          >
                            <Image
                              src={garment.url}
                              alt=""
                              width={120}
                              height={120}
                              className="h-full w-full object-cover"
                              unoptimized
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {chosen?.kind === "temp" ? (
                  <div className="flex items-center gap-3 rounded-xl border border-neutral-300 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={chosen.url}
                      alt="올린 상품 이미지"
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                    <p className="text-xs leading-relaxed text-neutral-600">
                      올린 상품 이미지로 입어봅니다.
                      <br />
                      옷장에는 추가되지 않습니다.
                    </p>
                  </div>
                ) : null}

                <label className="block rounded-xl border border-dashed border-neutral-300 py-3 text-center text-xs text-neutral-600">
                  {uploading === category
                    ? "올리는 중…"
                    : "쇼핑몰 상품 이미지 바로 올리기"}
                  <input
                    type="file"
                    accept={ACCEPT_ATTRIBUTE}
                    className="hidden"
                    disabled={uploading !== null}
                    onChange={(event) => {
                      void uploadTemp(category, event.target.files?.[0] ?? null);
                      event.target.value = "";
                    }}
                  />
                </label>
              </>
            )}
          </div>
        );
      })}

      <AiNotice />

      {!canStart ? (
        <p className="text-center text-xs text-neutral-500">
          상의나 하의를 1벌 이상 골라 주세요.
        </p>
      ) : null}

      <button
        type="button"
        onClick={start}
        disabled={!canStart}
        className="w-full rounded-xl bg-neutral-900 py-3 text-sm font-semibold text-white disabled:bg-neutral-300"
      >
        입어보기
      </button>
    </section>
  );
}
