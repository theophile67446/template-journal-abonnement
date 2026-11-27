"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutTemplate, CalendarDays, BarChart3 } from "lucide-react";

const ITEMS = [
  { href: "/admin/publicites", label: "Emplacements", icon: LayoutTemplate },
  { href: "/admin/publicites/reservations", label: "Réservations", icon: CalendarDays },
  { href: "/admin/publicites/statistiques", label: "Statistiques", icon: BarChart3 },
];

export default function PublicitesNav() {
  const pathname = usePathname();

  // Determine active item: longer paths first to avoid root false-positive
  const activeItem = [...ITEMS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <div className="bg-white border-b border-gray-100 px-6 lg:px-10">
      <nav className="flex items-center gap-1 -mb-px">
        {ITEMS.map((item) => {
          const isActive = activeItem?.href === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2 px-4 py-3 text-[13px] font-medium border-b-2 transition-colors ${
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
