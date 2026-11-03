"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/photos", label: "내 사진" },
  { href: "/closet", label: "옷장" },
  { href: "/tryon", label: "입어보기" },
  { href: "/outfits", label: "조합" },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 border-t border-neutral-200 bg-white">
      <ul className="flex">
        {TABS.map((tab) => {
          const isActive = pathname.startsWith(tab.href);
          return (
            <li key={tab.href} className="flex-1">
              <Link
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={`block py-4 text-center text-xs ${
                  isActive ? "font-semibold text-neutral-900" : "text-neutral-400"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
