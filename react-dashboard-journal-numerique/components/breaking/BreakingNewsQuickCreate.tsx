"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, AlertTriangle } from "lucide-react";
import { stripBreakingCmPublicationStatus } from "@/lib/breaking/cm-payload";

export default function BreakingNewsQuickCreate() {
  const router = useRouter();
  const [, start] = useTransition();
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  const [saving, setSaving] = useState(false);

  async function create() {
    if (!text.trim()) return;
    setSaving(true);

    const payload: Record<string, unknown> = {
      title: text.trim(),
      text: text.trim(),
      externalUrl: link || undefined,
      link: link || undefined,
      priority: "normal",
      level: "info",
      isActive: true,
      displayModes: ["ticker"],
      startAt: new Date().toISOString(),
    };

    await fetch("/api/admin/breaking-news", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(stripBreakingCmPublicationStatus(payload)),
    });

    setText("");
    setLink("");
    setSaving(false);
    start(() => router.refresh());
  }

  const input =
    "flex-1 px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";

  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle size={16} className="text-red-500" />
        <h3 className="font-semibold text-red-500 text-sm">Publication immédiate</h3>
      </div>
      <div className="flex flex-wrap gap-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Texte du breaking news…"
          className={input}
        />
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="URL (optionnel)"
          className="w-64 min-w-[200px] px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none bg-white"
        />
        <button
          onClick={create}
          disabled={saving || !text.trim()}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#d63638] hover:bg-[#c42e30] text-white text-sm font-medium rounded-lg disabled:opacity-60 transition-colors"
        >
          <Plus size={14} />
          Publier
        </button>
      </div>
    </div>
  );
}
