/**
 * Space가 돌려주는 영어 에러를 화면에 쓸 한국어로 바꾼다.
 * 원문은 서버 로그에만 남긴다.
 */
export function koreanVtonError(raw: unknown): string {
  const message =
    raw instanceof Error && raw.message ? raw.message : String(raw ?? "");

  console.error("[vton]", message);

  if (/ZeroGPU|quota|exceeded/i.test(message)) {
    return "무료 GPU 사용량을 모두 썼습니다. 시간이 지난 뒤 다시 시도해 주세요.";
  }
  if (/queue|full|busy/i.test(message)) {
    return "생성 서버 대기열이 가득 찼습니다. 잠시 후 다시 시도해 주세요.";
  }
  if (/timeout|timed out|ETIMEDOUT/i.test(message)) {
    return "생성 서버가 제때 응답하지 않았습니다. 다시 시도해 주세요.";
  }
  if (/connect|ENOTFOUND|ECONNREFUSED|fetch failed|network/i.test(message)) {
    return "생성 서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }
  if (/not found|404/i.test(message)) {
    return "생성 서버를 찾지 못했습니다. 관리자에게 알려 주세요.";
  }
  return "생성에 실패했습니다. 다시 시도해 주세요.";
}
