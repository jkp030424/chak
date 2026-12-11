import { NextResponse, type NextRequest } from "next/server";

import { removeBackground } from "@/lib/bg";
import { BUCKETS, signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  const path = (body as { path?: unknown } | null)?.path;

  if (typeof path !== "string" || !path.startsWith(`${user.id}/`)) {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const sourceUrl = await signedUrl(supabase, BUCKETS.garments, path, 300);
  if (!sourceUrl) {
    return NextResponse.json(
      { error: "원본 이미지를 읽지 못했습니다." },
      { status: 400 },
    );
  }

  const result = await removeBackground(sourceUrl);
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  const downloaded = await fetch(result.url).catch(() => null);
  if (!downloaded?.ok) {
    return NextResponse.json(
      { error: "배경 제거 결과를 내려받지 못했습니다." },
      { status: 502 },
    );
  }

  const cutoutPath = `${user.id}/cutout-${crypto.randomUUID()}.png`;
  const { error: uploadError } = await supabase.storage
    .from(BUCKETS.garments)
    .upload(cutoutPath, await downloaded.arrayBuffer(), {
      contentType: "image/png",
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "배경 제거 결과를 저장하지 못했습니다." },
      { status: 500 },
    );
  }

  const cutoutUrl = await signedUrl(supabase, BUCKETS.garments, cutoutPath);
  return NextResponse.json({ cutoutPath, cutoutUrl });
}
