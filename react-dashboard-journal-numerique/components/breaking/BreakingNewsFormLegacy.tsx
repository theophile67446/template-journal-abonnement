"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";

const UID = "api::breaking-news.breaking-news";
const DEFAULT_BASE = "/admin/actualite-chaude/breaking-news";

type BreakingLevel = "urgent" | "major" | "info" | "minor";

const LEVEL_OPTIONS: { value: BreakingLevel; label: string }[] = [
  { value: "urgent", label: "Urgent" },
  { value: "major", label: "Alerte" },
  { value: "info", label: "Info" },
  { value: "minor", label: "Flash" },
];

interface BN {
  documentId: string;
  text?: string;
  link?: string;
  url?: string;
  level?: BreakingLevel;
  isActive?: boolean;
}

function readLink(item?: BN): string {
  return item?.link?.trim() || item?.url?.trim() || "";
}

export default function BreakingNewsFormLegacy({
  item,
  basePath = DEFAULT_BASE,
}: {
  item?: BN;
  basePath?: string;
}) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState(item?.text ?? "");
  const [link, setLink] = useState(readLink(item));
  const [level, setLevel] = useState<BreakingLevel>(item?.level ?? "info");
  const [isActive, setIsActive] = useState(item?.isActive ?? true);

  const isEdit = !!item?.documentId;
  const input =
    "w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";
  const lbl = "block text-sm font-medium text-[#1d2327] mb-1.5";

  async function save() {
    if (!text) {
      setError("Le texte est obligatoire");
      return;
    }
    setError("");
    setSaving(true);
    try {
      const res = await fetch(
        isEdit
          ? `/api/admin/breaking-news/${item!.documentId}`
          : "/api/admin/breaking-news",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: text.trim(),
            text: text.trim(),
            link: link || undefined,
            level,
            priority: level === "urgent" ? "critical" : level === "major" ? "elevated" : "normal",
            isActive,
            status: isActive ? "active" : "disabled",
          }),
        }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push(basePath));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
          {error}
        </div>
      )}
      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <div>
          <label className={lbl}>
            Texte du breaking news <span className="text-red-500">*</span>
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            className={input}
            placeholder="EXCLUSIF - …"
          />
        </div>
        <div>
          <label className={lbl}>URL (lien vers l&apos;article)</label>
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            className={input}
            placeholder="https://…"
          />
        </div>
        <div>
          <label className={lbl}>Priorité</label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as BreakingLevel)}
            className={input}
          >
            {LEVEL_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            className={`w-11 h-6 rounded-full transition-colors ${isActive ? "bg-[#d63638]" : "bg-gray-200"} relative`}
            onClick={() => setIsActive(!isActive)}
          >
            <span
              className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isActive ? "translate-x-5" : "translate-x-0.5"}`}
            />
          </div>
          <span className="text-sm text-[#1d2327]">Breaking actif (affiché sur le site)</span>
        </label>
      </div>
      <div className="flex justify-end gap-3">
        <button
          onClick={() => router.back()}
          className="px-4 py-2 border border-gray-100 rounded-lg text-sm hover:bg-gray-50 transition-colors"
        >
          Annuler
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-2 px-5 py-2 bg-[#d63638] hover:bg-[#d63638] text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Enregistrer
        </button>
      </div>
    </div>
  );
}
