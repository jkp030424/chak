"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export type AuthState = {
  error?: string;
  notice?: string;
};

const SIGN_IN_ERRORS: Record<string, string> = {
  invalid_credentials: "이메일 또는 비밀번호가 올바르지 않습니다.",
  email_not_confirmed:
    "메일로 보낸 확인 링크를 먼저 눌러 주세요. 그 다음 로그인할 수 있습니다.",
};

const SIGN_UP_ERRORS: Record<string, string> = {
  user_already_exists: "이미 가입된 이메일입니다. 로그인해 주세요.",
  email_exists: "이미 가입된 이메일입니다. 로그인해 주세요.",
  weak_password: "비밀번호가 너무 약합니다. 6자 이상으로 정해 주세요.",
  email_address_invalid: "이메일 주소 형식을 확인해 주세요.",
  over_email_send_rate_limit:
    "메일을 너무 자주 보냈습니다. 잠시 뒤에 다시 시도해 주세요.",
};

export async function authenticate(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const mode = formData.get("mode") === "signup" ? "signup" : "signin";
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "이메일과 비밀번호를 모두 입력해 주세요." };
  }

  const supabase = await createClient();

  if (mode === "signup") {
    if (password.length < 6) {
      return { error: "비밀번호는 6자 이상으로 정해 주세요." };
    }

    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
      return {
        error:
          SIGN_UP_ERRORS[error.code ?? ""] ??
          "가입에 실패했습니다. 잠시 뒤에 다시 시도해 주세요.",
      };
    }

    if (!data.session) {
      return {
        notice:
          "확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요.",
      };
    }
  } else {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return {
        error:
          SIGN_IN_ERRORS[error.code ?? ""] ??
          "로그인에 실패했습니다. 잠시 뒤에 다시 시도해 주세요.",
      };
    }
  }

  redirect("/outfits");
}
