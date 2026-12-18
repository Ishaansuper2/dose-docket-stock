import type { ReactNode } from "react";
import { BottomNav } from "./BottomNav";

/** Phone-sized container: full width on phones, centered with a soft shadow on desktop. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-backdrop">
      <div className="relative mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-background shadow-shell">
        <main className="flex-1 px-4 pt-5 pb-28">{children}</main>
        <BottomNav />
      </div>
    </div>
  );
}
