import type { SupabaseClient } from "@supabase/supabase-js";

import { CATEGORY_LABELS, type GarmentCategory } from "@/lib/garments";
import { BUCKETS, removeObjects, signedUrl, type BucketName } from "@/lib/storage";
import { tryOnProvider } from "@/lib/vton";

/**
 * Vercel 프록시 요청 타임아웃과 같은 120초를 작업 예산으로 쓴다.
 * 이 시간을 넘기면 행을 failed로 바꾸고 화면에 [다시 시도]를 보여준다.
 */
const JOB_TIMEOUT_MS = 120_000;

/** Space가 사람·옷 이미지를 내려받을 동안 유효해야 한다. */
const SIGNED_TTL_SECONDS = 600;

export interface TryOnStep {
  category: GarmentCategory;
  bucket: BucketName;
  path: string;
}

async function patchRow(
  supabase: SupabaseClient,
  tryonId: string,
  patch: Record<string, unknown>,
) {
  await supabase.from("tryons").update(patch).eq("id", tryonId);
}

/**
 * 화면에서 [취소]를 누르면 tryons 행이 failed로 바뀐다. after()로 도는 이 작업은
 * 멈출 수 없으니, 단계마다 행을 다시 읽어 취소됐으면 결과를 남기지 않는다.
 * (취소된 뒤에도 결과 파일을 올리면 아무도 못 보는 고아 파일이 된다.)
 */
async function isCancelled(
  supabase: SupabaseClient,
  tryonId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("tryons")
    .select("status")
    .eq("id", tryonId)
    .maybeSingle();
  // 행이 사라졌어도(사진 삭제 등) 더 진행할 이유가 없다.
  return !data || data.status !== "pending";
}

/** 취소를 알리는 표시. 바깥 catch에서 보통 실패와 갈라 쓴다. */
const CANCELLED = "__cancelled__";

async function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error("생성이 120초 안에 끝나지 않았습니다. 다시 시도해 주세요."),
            ),
          ms,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Space가 돌려준 이미지를 results 버킷에 올리고 경로를 돌려준다. */
async function storeResult(
  supabase: SupabaseClient,
  userId: string,
  imageUrl: string,
): Promise<string> {
  const response = await fetch(imageUrl).catch(() => null);
  if (!response?.ok) {
    throw new Error("결과 이미지를 내려받지 못했습니다.");
  }

  const path = `${userId}/result-${crypto.randomUUID()}.png`;
  const { error } = await supabase.storage
    .from(BUCKETS.results)
    .upload(path, await response.arrayBuffer(), { contentType: "image/png" });

  if (error) {
    throw new Error("결과 이미지를 저장하지 못했습니다.");
  }
  return path;
}

/**
 * 고른 옷을 순서대로 입힌다. 상의와 하의를 모두 골랐으면 상의 결과를
 * 두 번째 호출의 사람 사진으로 넘긴다.
 *
 * 응답을 보낸 뒤 `after()` 안에서 돈다. Gradio Space는 작업 id로 다시 붙을 수
 * 없어서 한 번의 호출 안에서 끝내고, 결과를 tryons 행에 기록한다.
 */
export async function runTryOnJob(options: {
  supabase: SupabaseClient;
  userId: string;
  tryonId: string;
  personPath: string;
  steps: TryOnStep[];
}) {
  const { supabase, userId, tryonId, personPath, steps } = options;
  const provider = tryOnProvider();
  const startedAt = Date.now();

  // 실패하면 전부 지우고, 성공하면 마지막 것만 남긴다.
  const uploaded: string[] = [];

  try {
    const resultPath = await withTimeout(
      (async () => {
        let personUrl = await signedUrl(
          supabase,
          BUCKETS.photos,
          personPath,
          SIGNED_TTL_SECONDS,
        );
        if (!personUrl) throw new Error("내 사진을 읽지 못했습니다.");

        for (const [index, step] of steps.entries()) {
          await patchRow(supabase, tryonId, {
            step: `${CATEGORY_LABELS[step.category]} 입히는 중 (${index + 1}/${steps.length})`,
          });

          const garmentUrl = await signedUrl(
            supabase,
            step.bucket,
            step.path,
            SIGNED_TTL_SECONDS,
          );
          if (!garmentUrl) throw new Error("옷 이미지를 읽지 못했습니다.");

          const outcome = await provider.run({
            personImageUrl: personUrl,
            garmentImageUrl: garmentUrl,
            category: step.category,
          });

          if (outcome.status === "failed") throw new Error(outcome.error);

          // 생성 한 번이 10~30초라, 그 사이에 취소됐을 수 있다.
          // 올리기 전에 확인해서 아예 만들지 않는다.
          if (await isCancelled(supabase, tryonId)) throw new Error(CANCELLED);

          const path = await storeResult(supabase, userId, outcome.imageUrl);
          uploaded.push(path);

          const nextUrl = await signedUrl(
            supabase,
            BUCKETS.results,
            path,
            SIGNED_TTL_SECONDS,
          );
          if (!nextUrl) throw new Error("중간 결과를 읽지 못했습니다.");
          personUrl = nextUrl;
        }

        return uploaded[uploaded.length - 1];
      })(),
      JOB_TIMEOUT_MS,
    );

    // 마지막 한 번 더 확인한다. 결과를 올린 직후에 취소했을 수 있다.
    if (await isCancelled(supabase, tryonId)) {
      await removeObjects(supabase, BUCKETS.results, uploaded);
      return;
    }

    await patchRow(supabase, tryonId, {
      status: "done",
      step: null,
      error: null,
      result_path: resultPath,
      duration_ms: Date.now() - startedAt, // N2 측정
    });

    // 상의 → 하의로 이어 붙인 중간 결과는 남기지 않는다.
    await removeObjects(
      supabase,
      BUCKETS.results,
      uploaded.filter((path) => path !== resultPath),
    );
  } catch (error) {
    // 취소됐으면 행은 이미 사용자 취소로 적혀 있다. 덮어쓰지 않고 파일만 치운다.
    if (await isCancelled(supabase, tryonId)) {
      await removeObjects(supabase, BUCKETS.results, uploaded);
      return;
    }

    await patchRow(supabase, tryonId, {
      status: "failed",
      step: null,
      error:
        error instanceof Error && error.message
          ? error.message.slice(0, 300)
          : "생성에 실패했습니다.",
      duration_ms: Date.now() - startedAt,
    });
    await removeObjects(supabase, BUCKETS.results, uploaded);
  }
}
