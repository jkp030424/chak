"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** 하단 탭이 가리키는 화면들. 여기서는 뒤로 갈 곳이 없다. */
const TAB_ROOTS = ["/outfits", "/tryon", "/closet", "/photos"];

function fallbackFor(pathname: string): string | null {
  const root = TAB_ROOTS.find(
    (tab) => pathname === tab || pathname.startsWith(`${tab}/`),
  );
  return root && root !== pathname ? root : null;
}

/**
 * 홈 화면 앱(standalone)에는 브라우저 뒤로 가기가 없다.
 * 하위 화면에서 나갈 길을 헤더에 둔다.
 */
export function BackButton() {
  const pathname = usePathname();
  const router = useRouter();

  // 이 화면에 앱 안에서 왔는지 기억한다. 홈 화면 앱을 처음 열거나 주소를
  // 직접 열면 뒤로 갈 기록이 없으므로, 그때는 해당 탭 목록으로 보낸다.
  const startedAt = useRef(pathname);
  const movedInApp = useRef(false);

  useEffect(() => {
    if (pathname !== startedAt.current) movedInApp.current = true;
  }, [pathname]);

  const fallback = fallbackFor(pathname);
  if (!fallback) return null;

  return (
    <button
      type="button"
      aria-label="뒤로"
      onClick={() => {
        if (movedInApp.current) router.back();
        else router.replace(fallback);
      }}
      className="-ml-2 flex size-9 items-center justify-center rounded-lg text-xl leading-none text-neutral-700"
    >
      ←
    </button>
  );
}
