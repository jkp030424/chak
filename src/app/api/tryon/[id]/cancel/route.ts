import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

/** 생성 중 [취소]. 스키마는 그대로 두고 기존 status/error 칸만 쓴다. */
export const CANCEL_ERROR = "사용자 취소";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  // RLS가 본인 행만 건드리게 한다. 이미 끝난 작업은 그대로 둔다.
  const { data } = await supabase
    .from("tryons")
    .update({ status: "failed", step: null, error: CANCEL_ERROR })
    .eq("id", id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  // 이미 끝났더라도 화면은 선택으로 돌아가면 되므로 성공으로 돌려준다.
  return NextResponse.json({ cancelled: Boolean(data) });
}
