import type { MetadataRoute } from "next";

// 최소 범위의 PWA: 홈 화면에 추가하면 주소창 없이 열린다.
// 서비스 워커와 오프라인 캐시는 넣지 않는다 (로그인 세션·배포가 꼬일 수 있다).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "착: 입어보고 고르는 내 옷장",
    short_name: "착",
    description: "내 사진에 옷을 입혀 보고, 마음에 드는 조합을 별점과 함께 저장합니다.",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
