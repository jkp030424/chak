"use client";

import { useState } from "react";

/**
 * 삭제는 되돌릴 수 없으니 화면 안에서 한 번 더 묻는다.
 * 브라우저 confirm은 홈 화면 앱에서 생김새가 튀어서 쓰지 않는다.
 */
export function ConfirmDelete({
  label,
  question,
  busy = false,
  busyLabel = "삭제 중…",
  onConfirm,
}: {
  label: string;
  question: string;
  busy?: boolean;
  busyLabel?: string;
  onConfirm: () => void;
}) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        disabled={busy}
        className="w-full rounded-xl border border-red-300 py-3 text-sm font-medium text-red-600 disabled:opacity-50"
      >
        {busy ? busyLabel : label}
      </button>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-red-300 bg-red-50 px-4 py-3">
      <p role="alert" className="text-sm leading-relaxed text-red-700">
        {question}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setAsking(false)}
          disabled={busy}
          className="flex-1 rounded-lg border border-neutral-300 bg-white py-2 text-sm font-medium text-neutral-700 disabled:opacity-50"
        >
          취소
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="flex-1 rounded-lg bg-red-600 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? busyLabel : "정말 삭제"}
        </button>
      </div>
    </div>
  );
}
