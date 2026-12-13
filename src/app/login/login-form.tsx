"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { authenticate, type AuthState } from "./actions";

type Mode = "signin" | "signup";

const HEADING: Record<Mode, { title: string; description?: string }> = {
  signin: { title: "로그인" },
  signup: {
    title: "회원가입",
    description: "이메일과 비밀번호로 계정을 만듭니다",
  },
};

export function LoginForm({ initialError }: { initialError?: string }) {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordAgain, setPasswordAgain] = useState("");
  // 모드를 바꾸면 직전 모드에서 나온 서버 메시지를 더 보여주지 않는다.
  const [serverMessageHidden, setServerMessageHidden] = useState(false);
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    authenticate,
    { error: initialError },
  );

  const isSignUp = mode === "signup";
  const heading = HEADING[mode];

  const mismatch =
    isSignUp && passwordAgain.length > 0 && password !== passwordAgain;
  const signUpIncomplete =
    isSignUp && (password.length === 0 || password !== passwordAgain);

  // 서버 액션이 끝나면 React가 폼을 되돌린다. 이메일은 다시 치지 않게 상태로
  // 들고 있고, 비밀번호 칸만 비운다. (성공하면 리다이렉트되므로 실패했을 때만 돈다.)
  const firstResult = useRef(true);
  useEffect(() => {
    if (firstResult.current) {
      firstResult.current = false;
      return;
    }
    setPassword("");
    setPasswordAgain("");
  }, [state]);

  function switchMode() {
    setMode(isSignUp ? "signin" : "signup");
    setPassword("");
    setPasswordAgain("");
    setServerMessageHidden(true);
  }

  return (
    <form
      action={formAction}
      onSubmit={() => setServerMessageHidden(false)}
      className="space-y-4"
    >
      <input type="hidden" name="mode" value={mode} />

      <div>
        <h2 className="text-lg font-bold">{heading.title}</h2>
        {heading.description ? (
          <p className="mt-1 text-sm text-neutral-600">
            {heading.description}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm text-neutral-700">
          이메일
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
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
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={isSignUp ? "new-password" : "current-password"}
          placeholder="6자 이상"
          className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-neutral-900"
        />
      </div>

      {isSignUp ? (
        <div className="space-y-2">
          <label
            htmlFor="password-again"
            className="block text-sm text-neutral-700"
          >
            비밀번호 확인
          </label>
          <input
            id="password-again"
            type="password"
            required
            value={passwordAgain}
            onChange={(event) => setPasswordAgain(event.target.value)}
            autoComplete="new-password"
            placeholder="같은 비밀번호를 한 번 더"
            aria-invalid={mismatch}
            className={`w-full rounded-xl border bg-white px-4 py-3 text-base outline-none ${
              mismatch
                ? "border-red-400 focus:border-red-500"
                : "border-neutral-300 focus:border-neutral-900"
            }`}
          />
          {mismatch ? (
            <p role="alert" className="text-sm text-red-600">
              비밀번호가 서로 다릅니다. 같은 값을 입력해 주세요.
            </p>
          ) : null}
        </div>
      ) : null}

      {!serverMessageHidden && state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      {!serverMessageHidden && state.notice ? (
        <p role="status" className="text-sm text-neutral-700">
          {state.notice}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || signUpIncomplete}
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
        onClick={switchMode}
        className="w-full py-1 text-sm text-neutral-500 underline"
      >
        {isSignUp
          ? "이미 계정이 있어요. 로그인하기"
          : "계정이 없어요. 회원가입하기"}
      </button>
    </form>
  );
}
