import type { Metadata } from "next";
import type { ReactNode } from "react";

import {
  SOPECAM_DOCUMENT_SUBTITLE,
  SOPECAM_PAGE_TITLE,
} from "@/lib/sopecam-offer/content";

export const metadata: Metadata = {
  title: `${SOPECAM_PAGE_TITLE} — Offre SOPECAM`,
  description: SOPECAM_DOCUMENT_SUBTITLE,
  robots: {
    index: false,
    follow: false,
  },
};

export default function PromoteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#fafafa] text-[#1D2939] antialiased">
      {children}
    </div>
  );
}
