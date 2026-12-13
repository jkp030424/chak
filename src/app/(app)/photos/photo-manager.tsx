"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import {
  ACCEPT_ATTRIBUTE,
  extensionFor,
  imageRejectionReason,
} from "@/lib/images";
import { fitPersonPhoto } from "@/lib/fit-photo";
import { createClient } from "@/lib/supabase/client";

import { AiNotice } from "../ai-notice";
import { ConfirmDelete } from "../confirm-delete";
import { deleteBodyPhoto, saveBodyPhoto } from "./actions";

const GUIDE = [
  "정면을 보고 선 전신 사진",
  "단색 배경에서 촬영",
  "몸에 붙는 옷을 입고 촬영",
];

export function PhotoManager({
  userId,
  photoUrl,
}: {
  userId: string;
  photoUrl: string | null;
}) {
  const [consented, setConsented] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const hasPhoto = Boolean(photoUrl);
  const working = busy || pending;

  function pickFile(selected: File | null) {
    setError(null);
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

  async function upload(selected: File) {
    // 생성에 쓰는 비율(3:4)로 맞춰서 올린다. 긴 세로 사진을 그대로 보내면
    // 생성 Space가 사람을 잡지 못해 실패한다. (docs/quality/README.md)
    const fitted = await fitPersonPhoto(selected).catch(() => selected);

    const supabase = createClient();
    const path = `${userId}/front-${crypto.randomUUID()}.${extensionFor(fitted)}`;
    const { error: uploadError } = await supabase.storage
      .from("photos")
      .upload(path, fitted, { contentType: fitted.type });

    if (uploadError) return null;
    return path;
  }

  async function handleSave() {
    if (!file) return;
    setError(null);
    setBusy(true);

    const path = await upload(file);
    if (!path) {
      setBusy(false);
      setError("사진을 올리지 못했습니다. 다시 시도해 주세요.");
      return;
    }

    const result = await saveBodyPhoto(path);
    setBusy(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setFile(null);
    setLocalPreview(null);
    if (inputRef.current) inputRef.current.value = "";
    // 서버 액션의 revalidatePath만으로는 이 화면이 다시 그려지지 않는다.
    // 저장 직후 등록된 사진으로 바뀌어 보이도록 명시적으로 새로 읽는다.
    startTransition(() => router.refresh());
  }

  function handleDelete() {
    setError(null);
    startTransition(async () => {
      const result = await deleteBodyPhoto();
      if (result.error) setError(result.error);
    });
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">내 사진</h1>
        <p className="mt-1 text-sm text-neutral-600">
          입어보기에 쓸 정면 전신 사진 1장을 등록합니다.
        </p>
      </div>

      {hasPhoto && !localPreview ? (
        <div className="space-y-3">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-neutral-100">
            <Image
              src={photoUrl!}
              alt="등록한 내 정면 사진"
              fill
              sizes="390px"
              className="object-contain"
              unoptimized
            />
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={working}
            className="w-full rounded-xl border border-neutral-300 py-3 text-sm font-medium disabled:opacity-50"
          >
            사진 교체
          </button>
          <ConfirmDelete
            label="사진 삭제"
            question="내 사진을 지울까요? 이 사진으로 만든 결과와 저장한 조합도 함께 지워지고, 되돌릴 수 없습니다."
            busy={working}
            busyLabel="처리 중..."
            onConfirm={handleDelete}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <ul className="space-y-1 rounded-xl bg-neutral-100 px-4 py-3 text-sm text-neutral-700">
            {GUIDE.map((line) => (
              <li key={line}>· {line}</li>
            ))}
          </ul>

          {localPreview ? (
            <div className="space-y-2">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-neutral-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={localPreview}
                  alt="올릴 사진 미리보기"
                  className="h-full w-full object-contain"
                />
              </div>
              {/* 잘못 고른 사진을 바꿀 수 있어야 한다 */}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={working}
                className="w-full rounded-xl border border-neutral-300 py-3 text-sm font-medium disabled:opacity-50"
              >
                다른 사진 고르기
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex aspect-[3/4] w-full items-center justify-center rounded-xl border-2 border-dashed border-neutral-300 text-sm text-neutral-500"
            >
              사진 고르기
            </button>
          )}

          <label className="flex items-start gap-2 text-sm text-neutral-700">
            <input
              type="checkbox"
              checked={consented}
              onChange={(event) => setConsented(event.target.checked)}
              className="mt-1 size-4"
            />
            <span>
              내 사진을 착용 이미지 생성에 사용하는 데 동의합니다.
            </span>
          </label>

          <button
            type="button"
            onClick={handleSave}
            disabled={!consented || !file || working}
            className="w-full rounded-xl bg-neutral-900 py-3 text-base font-medium text-white disabled:opacity-40"
          >
            {working ? "저장 중..." : "저장"}
          </button>

          {localPreview ? (
            <button
              type="button"
              onClick={() => {
                pickFile(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
              disabled={working}
              className="w-full py-1 text-sm text-neutral-500 underline disabled:opacity-50"
            >
              취소
            </button>
          ) : null}
        </div>
      )}

      {/* 사진이 등록된 뒤에도 계속 보여야 한다 (설계서 개인정보 항목) */}
      <AiNotice />

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
        className="hidden"
      />

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}
    </section>
  );
}
