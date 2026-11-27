export const dynamic = "force-dynamic";
export const revalidate = 0;

import { Suspense } from "react";
import Component from "@/src-pages/Search";

export default function Page() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-b-2 border-ct-green-600" /></div>}>
      <Component />
    </Suspense>
  );
}
