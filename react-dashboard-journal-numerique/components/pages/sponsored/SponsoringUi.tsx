"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown } from "lucide-react";

/** Classes WordPress admin — alignées ArticleForm / ArticlesTable */
export const wpInput =
  "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
export const wpLabel = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";
export const wpSelect = wpInput;
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#1d2327] hover:bg-black text-white text-[13px] font-medium rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
export const btnSecondary =
  "inline-flex items-center justify-center gap-2 px-3 py-1.5 text-[13px] bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-[#1d2327] transition-colors disabled:opacity-40";
export const card =
  "bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)]";

export function Metabox({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={card}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-4 py-3 border-b border-gray-100/80 text-[13px] font-semibold text-[#1d2327] hover:bg-gray-50/50 text-left transition-colors"
      >
        {title}
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

/** Postbox WordPress (header fixe, non repliable) */
export function Postbox({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className={card}>
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100/80">
        <h3 className="text-[13px] font-semibold text-[#1d2327]">{title}</h3>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

export function WpNotice({
  type,
  children,
}: {
  type: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const styles =
    type === "error"
      ? "bg-red-50 border-red-200 text-red-700"
      : type === "success"
        ? "bg-emerald-50 border-emerald-200 text-emerald-800"
        : "bg-blue-50 border-blue-200 text-blue-800";
  return (
    <div className={`border px-4 py-3 text-[13px] rounded-lg ${styles}`}>{children}</div>
  );
}

/** Onglets horizontaux style wp-list / SponsoringNav */
export function WpSubNav<T extends string>({
  items,
  active,
  onChange,
}: {
  items: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="bg-white border-b border-gray-100 -mx-0 mb-4">
      <nav className="flex items-center gap-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`px-4 py-2.5 text-[13px] font-medium border-b-2 transition-colors ${
              active === item.id
                ? "border-[#1d2327] text-[#1d2327]"
                : "border-transparent text-gray-500 hover:text-[#1d2327] hover:border-gray-300"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

/** Dropdown filtre style admin WP */
export function FilterDropdown({
  label,
  active,
  children,
  align = "left",
}: {
  label: string;
  active?: boolean;
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium border rounded-lg bg-white transition-colors whitespace-nowrap ${
          active
            ? "border-[#1d2327] text-[#1d2327] bg-gray-50"
            : "border-gray-200 text-gray-600 hover:border-gray-300 hover:text-[#1d2327]"
        }`}
      >
        {label}
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          className={`absolute z-40 top-full mt-1.5 min-w-[220px] bg-white border border-gray-200 rounded-lg shadow-[0_4px_16px_rgba(0,0,0,.08)] py-2 ${
            align === "right" ? "right-0" : "left-0"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function FilterMenuItem({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left px-3 py-2 text-[13px] transition-colors ${
        active ? "bg-gray-50 text-[#1d2327] font-medium" : "text-gray-600 hover:bg-gray-50 hover:text-[#1d2327]"
      }`}
    >
      {children}
    </button>
  );
}

export function FilterMenuCheckbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2.5 px-3 py-2 text-[13px] text-gray-600 hover:bg-gray-50 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="rounded border-gray-300 text-[#1d2327] focus:ring-0"
      />
      {children}
    </label>
  );
}

/** En-tête de liste type Articles */
export function ListPageHeader({
  title,
  actionHref,
  actionLabel,
}: {
  title: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h1 className="text-xl font-semibold text-[#1d2327] leading-tight">{title}</h1>
      {actionHref && actionLabel && (
        <a
          href={actionHref}
          className="text-[13px] text-gray-500 hover:text-[#1d2327] font-medium transition-colors"
        >
          {actionLabel}
        </a>
      )}
    </div>
  );
}
