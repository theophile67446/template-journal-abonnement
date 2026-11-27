"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Target, BarChart2, Download, Layers } from "lucide-react";

const ITEMS = [
  { href: "/admin/articles-sponsorises/tableau-de-bord", label: "Campagne", icon: Target },
  { href: "/admin/articles-sponsorises/statistiques", label: "Statistiques", icon: BarChart2 },
  { href: "/admin/articles-sponsorises", label: "Modèles", icon: Layers, exact: true },
  { href: "/admin/articles-sponsorises/exports", label: "Exports", icon: Download },
];

export default function SponsoringNav() {
  const pathname = usePathname();

  const isCampaignRoute =
    pathname === "/admin/articles-sponsorises/campagnes" ||
    pathname.startsWith("/admin/articles-sponsorises/campagnes/");

  const activeItem = [...ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) =>
      item.exact
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    );

  return (
    <div className="bg-white border-b border-gray-100 px-6 lg:px-8">
      <nav className="flex items-center gap-1 -mb-px overflow-x-auto">
        {ITEMS.map((item) => {
          const isActive =
            isCampaignRoute && item.href === "/admin/articles-sponsorises/tableau-de-bord"
              ? true
              : activeItem?.href === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2 px-4 py-3 text-[13px] font-medium border-b-2 whitespace-nowrap transition-colors ${
                isActive
                  ? "border-[#1d2327] text-[#1d2327]"
                  : "border-transparent text-gray-500 hover:text-[#1d2327] hover:border-gray-300"
              }`}
            >
              <item.icon size={15} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
