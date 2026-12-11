import { NextResponse } from "next/server";

import { BUCKETS, signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export async function GET(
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

  // RLS가 본인 행만 돌려준다.
  const { data: tryon } = await supabase
    .from("tryons")
    .select("id, status, step, error, duration_ms, result_path")
    .eq("id", id)
    .maybeSingle();

  if (!tryon) {
    return NextResponse.json({ error: "찾을 수 없습니다." }, { status: 404 });
  }

  return NextResponse.json({
    id: tryon.id,
    status: tryon.status,
    step: tryon.step,
    error: tryon.error,
    durationMs: tryon.duration_ms,
    resultUrl: await signedUrl(supabase, BUCKETS.results, tryon.result_path),
  });
}
