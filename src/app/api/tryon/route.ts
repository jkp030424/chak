import { after, NextResponse, type NextRequest } from "next/server";

import { CATEGORIES, CATEGORY_LABELS, type GarmentCategory } from "@/lib/garments";
import { runTryOnJob, type TryOnStep } from "@/lib/tryon/run";
import { BUCKETS } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { tryOnProvider } from "@/lib/vton";

// Vercel Hobby 플랜의 함수 실행 시간 최대값. 생성은 응답 뒤 after()에서 돈다.
export const maxDuration = 300;

interface Body {
  topGarmentId?: unknown;
  bottomGarmentId?: unknown;
  tempTopPath?: unknown;
  tempBottomPath?: unknown;
}

function asId(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function asOwnedPath(value: unknown, userId: string): string | null {
  return typeof value === "string" && value.startsWith(`${userId}/`)
    ? value
    : null;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const body = ((await request.json().catch(() => null)) ?? {}) as Body;

  const picks: Record<
    GarmentCategory,
    { garmentId: string | null; tempPath: string | null }
  > = {
    top: {
      garmentId: asId(body.topGarmentId),
      tempPath: asOwnedPath(body.tempTopPath, user.id),
    },
    bottom: {
      garmentId: asId(body.bottomGarmentId),
      tempPath: asOwnedPath(body.tempBottomPath, user.id),
    },
  };

  const { data: photo } = await supabase
    .from("body_photos")
    .select("id, image_path")
    .maybeSingle();

  if (!photo) {
    return NextResponse.json(
      { error: "내 사진을 먼저 등록해 주세요." },
      { status: 400 },
    );
  }

  // CATEGORIES가 ["top", "bottom"]이라 상의 → 하의 순서가 된다.
  const steps: TryOnStep[] = [];
  for (const category of CATEGORIES) {
    const pick = picks[category];

    if (pick.garmentId) {
      const { data: garment } = await supabase
        .from("garments")
        .select("original_path")
        .eq("id", pick.garmentId)
        .eq("category", category)
        .maybeSingle();

      if (!garment) {
        return NextResponse.json(
          { error: `${CATEGORY_LABELS[category]}를 찾지 못했습니다.` },
          { status: 400 },
        );
      }

      // 생성에는 원본을 보낸다. 배경을 지운 PNG는 알파 채널 때문에
      // Space의 전처리에서 실패한다 (scripts로 재현해 확인).
      steps.push({
        category,
        bucket: BUCKETS.garments,
        path: garment.original_path as string,
      });
      continue;
    }

    // F4: 옷장에 없는 상품 이미지. temp 버킷에만 두고 garments에는 넣지 않는다.
    if (pick.tempPath) {
      steps.push({ category, bucket: BUCKETS.temp, path: pick.tempPath });
    }
  }

  if (steps.length === 0) {
    return NextResponse.json(
      { error: "상의나 하의를 1벌 이상 골라 주세요." },
      { status: 400 },
    );
  }

  const provider = tryOnProvider();

  if (!provider.configured()) {
    return NextResponse.json(
      { error: "생성 서비스가 설정되지 않았습니다. 관리자에게 알려 주세요." },
      { status: 503 },
    );
  }

  const unsupported = steps.find((step) => !provider.supports(step.category));
  if (unsupported) {
    return NextResponse.json(
      {
        error: `지금 쓰는 생성 모델은 ${CATEGORY_LABELS[unsupported.category]}를 입힐 수 없습니다.`,
      },
      { status: 400 },
    );
  }

  const { data: row, error } = await supabase
    .from("tryons")
    .insert({
      user_id: user.id,
      body_photo_id: photo.id,
      top_garment_id: picks.top.garmentId,
      bottom_garment_id: picks.bottom.garmentId,
      temp_top_path: picks.top.garmentId ? null : picks.top.tempPath,
      temp_bottom_path: picks.bottom.garmentId ? null : picks.bottom.tempPath,
      provider: provider.name,
      model: provider.modelId(),
      status: "pending",
      step: "준비 중",
    })
    .select("id")
    .single();

  if (error || !row) {
    return NextResponse.json(
      { error: "생성을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요." },
      { status: 500 },
    );
  }

  // 응답을 먼저 보내고 생성은 뒤에서 돌린다. 클라이언트는 GET으로 폴링한다.
  after(
    runTryOnJob({
      supabase,
      userId: user.id,
      tryonId: row.id as string,
      personPath: photo.image_path as string,
      steps,
    }),
  );

  return NextResponse.json({ id: row.id });
}
