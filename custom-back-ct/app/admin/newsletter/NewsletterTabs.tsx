"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/newsletter/abonnes",     label: "Abonnés" },
  { href: "/admin/newsletter/thematiques", label: "Thématiques" },
  { href: "/admin/newsletter/campagnes",   label: "Campagnes" },
];

export default function NewsletterTabs() {
  const pathname = usePathname();
  return (
    <div className="border-b border-gray-200 bg-white px-6">
      <div className="flex items-end">
        {TABS.map((tab) => {
          const active = pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "px-5 py-3 text-[13px] font-semibold border-b-2 transition-colors whitespace-nowrap",
                active
                  ? "border-[#0A8A43] text-[#0A8A43]"
                  : "border-transparent text-gray-500 hover:text-[#1d2327] hover:border-gray-300"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
