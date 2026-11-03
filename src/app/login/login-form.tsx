"use client";

import { useState } from "react";

import { createClient } from "@/lib/supabase/client";

type Status = "idle" | "sending" | "sent";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState(initialError);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setStatus("sending");

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setStatus("idle");
      setError("링크를 보내지 못했습니다. 이메일 주소를 확인하고 다시 시도해 주세요.");
      return;
    }

    setStatus("sent");
  }

  if (status === "sent") {
    return (
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-neutral-700">
          <span className="font-semibold">{email}</span>로 로그인 링크를
          보냈습니다. 메일함에서 링크를 눌러 주세요.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="text-sm text-neutral-500 underline"
        >
          다른 이메일로 다시 보내기
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm text-neutral-700">
          이메일
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-neutral-900"
        />
      </div>

      {error ? (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full rounded-xl bg-neutral-900 py-3 text-base font-medium text-white disabled:opacity-50"
      >
        {status === "sending" ? "보내는 중..." : "로그인 링크 받기"}
      </button>

      <p className="text-xs leading-relaxed text-neutral-500">
        비밀번호 없이 메일로 받은 링크로 로그인합니다.
      </p>
    </form>
  );
}
