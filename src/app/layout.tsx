import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "착",
  description: "입어보고 고르는 내 옷장",
  applicationName: "착",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    title: "착",
    statusBarStyle: "default",
  },
  other: {
    // Next는 표준 이름인 mobile-web-app-capable만 넣는다.
    // 구형 iOS는 apple- 접두사가 붙은 쪽을 보므로 함께 둔다.
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // 홈 화면에서 연 전체 화면에서 safe-area 값을 받으려면 cover여야 한다.
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-neutral-100">
        {children}
      </body>
    </html>
  );
}
