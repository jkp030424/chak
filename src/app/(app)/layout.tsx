import type { ReactNode } from "react";

import { createClient } from "@/lib/supabase/server";

import { signOut } from "./actions";
import { BackButton } from "./back-button";
import { BottomNav } from "./bottom-nav";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white">
      <header className="flex items-center justify-between border-b border-neutral-200 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <div className="flex items-center gap-1">
          <BackButton />
          <span className="text-lg font-bold">착</span>
        </div>
        <form action={signOut} className="flex items-center gap-3">
          <span className="max-w-[12rem] truncate text-xs text-neutral-500">
            {user?.email}
          </span>
          <button type="submit" className="text-xs text-neutral-500 underline">
            로그아웃
          </button>
        </form>
      </header>

      <main className="flex-1 px-4 py-6">{children}</main>

      <BottomNav />
    </div>
  );
}
