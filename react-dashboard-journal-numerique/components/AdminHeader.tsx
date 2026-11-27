"use client";

import { Bell } from "lucide-react";

interface Props {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function AdminHeader({ title, subtitle, actions }: Props) {
  return (
    <header className="bg-white border-b border-gray-100 px-8 py-3 flex items-center justify-between shadow-[0_1px_3px_rgba(0,0,0,.05)]">
      <div>
        <h1 className="text-lg font-semibold text-[#1d2327]">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {actions}
        <button className="relative p-2 text-gray-500 hover:text-[#1d2327] rounded-lg hover:bg-gray-50 transition-colors">
          <Bell size={18} />
        </button>
      </div>
    </header>
  );
}
