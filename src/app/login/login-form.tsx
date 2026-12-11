"use client";

import { useActionState, useState } from "react";

import { authenticate, type AuthState } from "./actions";

type Mode = "signin" | "signup";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [mode, setMode] = useState<Mode>("signin");
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    authenticate,
    { error: initialError },
  );

  const isSignUp = mode === "signup";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="mode" value={mode} />

      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm text-neutral-700">
          이메일
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-neutral-900"
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="block text-sm text-neutral-700">
          비밀번호
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete={isSignUp ? "new-password" : "current-password"}
          placeholder="6자 이상"
          className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-neutral-900"
        />
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      {state.notice ? (
        <p role="status" className="text-sm text-neutral-700">
          {state.notice}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-neutral-900 py-3 text-base font-medium text-white disabled:opacity-50"
      >
        {pending
          ? isSignUp
            ? "가입 중..."
            : "로그인 중..."
          : isSignUp
            ? "가입하고 시작하기"
            : "로그인"}
      </button>

      <button
        type="button"
        onClick={() => setMode(isSignUp ? "signin" : "signup")}
        className="w-full py-1 text-sm text-neutral-500 underline"
      >
        {isSignUp
          ? "이미 계정이 있어요. 로그인하기"
          : "계정이 없어요. 회원가입하기"}
      </button>
    </form>
  );
}
