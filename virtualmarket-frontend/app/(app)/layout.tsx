"use client";

import { Suspense } from "react";
import { Shell } from "@/components/Shell";
import { DataProvider } from "@/lib/data";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted">Laddar…</div>}>
      <DataProvider>
        <Shell>{children}</Shell>
      </DataProvider>
    </Suspense>
  );
}
