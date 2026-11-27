"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, Globe, EyeOff, AlertCircle, ChevronDown } from "lucide-react";
import TagInput from "@/components/TagInput";

const UID = "api::fact-check.fact-check";

// ─── Verdicts (valeurs internes Strapi = minuscules/tirets) ────────────────────
const VERDICTS: { value: string; label: string; color: string; bg: string; desc: string }[] = [
  { value: "vrai",                   label: "Vrai",                   color: "text-green-700",  bg: "bg-green-100",  desc: "L'affirmation est confirmée par les sources" },
  { value: "faux",                   label: "Faux",                   color: "text-red-700",    bg: "bg-red-100",    desc: "L'affirmation est réfutée" },
  { value: "trompeur",              label: "Trompeur",               color: "text-yellow-700", bg: "bg-yellow-100", desc: "Partiellement vrai mais hors contexte ou incomplet" },
  { value: "incomplet",             label: "Incomplet",              color: "text-blue-700",   bg: "bg-blue-100",   desc: "L'information existe mais manque d'éléments essentiels" },
  { value: "impossible-a-verifier", label: "Impossible à vérifier",  color: "text-gray-600",   bg: "bg-gray-100",   desc: "Les sources disponibles ne permettent pas de conclure" },
];

// ─── Parsing sources textarea ↔ Strapi JSON array ──────────────────────────────

/** "https://url.cm - Titre" → { label: "Titre", url: "https://url.cm" } */
function parseSourceLine(line: string): { label: string; url: string } {
  const trimmed = line.trim();
  const idx = trimmed.indexOf(" - ");
  if (idx > 0 && trimmed.startsWith("http")) {
    return { url: trimmed.slice(0, idx).trim(), label: trimmed.slice(idx + 3).trim() };
  }
  // Si pas de séparateur " - " ou pas d'URL, on met toute la ligne en label
  if (trimmed.startsWith("http")) return { url: trimmed, label: trimmed };
  return { label: trimmed, url: trimmed };
}

/** [{ label, url }] → "url - label\n" pour le textarea */
function sourcesToText(sources: unknown): string {
  if (!Array.isArray(sources)) return "";
  return sources.map((s: Record<string, unknown>) => {
    const label = String(s.label || s.name || "");
    const url = String(s.url || "");
    if (url && url.startsWith("http") && label && url !== label) {
      return `${url} - ${label}`;
    }
    return url || label;
  }).join("\n");
}

// ─── Normaliser le verdict chargé depuis Strapi ────────────────────────────────
function normalizeVerdict(raw: string): string {
  if (VERDICTS.some(v => v.value === raw)) return raw;
  // Ancien format MAJUSCULES
  const alt = raw.toUpperCase().replace(/ /g, "-");
  return VERDICTS.find(v => v.label.toUpperCase() === alt)?.value ?? "impossible-a-verifier";
}

// ─── Composant Metabox WordPress ───────────────────────────────────────────────
function Metabox({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center justify-between w-full px-4 py-3 border-b border-gray-100/80 text-[13px] font-semibold text-[#1d2327] hover:bg-gray-50/50 text-left transition-colors">
        {title}
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

// ─── Styles WordPress ──────────────────────────────────────────────────────────
const wpInput   = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
const wpLabel   = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";

function verdictLabel(v: string): string {
  return VERDICTS.find(x => x.value === v)?.label ?? v;
}

// ─── Types ─────────────────────────────────────────────────────────────────────
interface Item {
  documentId: string;
  claim?: string;
  verdict?: string;
  explanation?: string;
  summary?: string;
  sources?: unknown;   // array depuis Strapi
  tags?: unknown;       // array depuis Strapi
  publishedDate?: string | null;
  publishedAt?: string | null;
}

export default function FactCheckForm({ item }: { item?: Item }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [claim, setClaim]               = useState(item?.claim ?? "");
  const [verdict, setVerdict]           = useState(normalizeVerdict(item?.verdict ?? "impossible-a-verifier"));
  const [summary, setSummary]           = useState(item?.summary ?? "");
  const [explanation, setExplanation]   = useState(item?.explanation ?? "");
  const [sources, setSources]           = useState(sourcesToText(item?.sources));
  const [tags, setTags]                 = useState<string[]>(
    Array.isArray(item?.tags) ? (item.tags as unknown[]).map(String) : []
  );
  const [publishedDate, setPublishedDate] = useState(item?.publishedDate ? item.publishedDate.slice(0, 10) : "");

  const isEdit      = !!item?.documentId;
  const isPublished = !!item?.publishedAt;

  const activeVerdict = VERDICTS.find((v) => v.value === verdict);
  const sourceLines   = sources.split("\n").map((s) => s.trim()).filter(Boolean);
  const sourceOk      = sourceLines.length >= 2;

  async function save(publish = false, unpublish = false) {
    if (!claim) { setError("L'affirmation est obligatoire"); return; }
    if (!sourceOk) { setError("Règle éditoriale : au moins 2 sources indépendantes et vérifiables sont requises"); return; }
    setError(""); setSaving(true);
    try {
      const parsedSources = sourceLines.map(parseSourceLine);

      const payload: Record<string, unknown> = {
        claim,
        verdict,
        summary: summary || undefined,
        explanation: explanation || undefined,
        sources: parsedSources,
        tags: tags.length ? tags : undefined,
        publishedDate: publishedDate || undefined,
      };

      const url = isEdit
        ? `/api/strapi/collection-types/${UID}/${item!.documentId}`
        : `/api/strapi/collection-types/${UID}`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      const saved = await res.json();
      const id = saved?.data?.documentId ?? saved?.documentId ?? item?.documentId;

      if (publish   && id) await fetch(`/api/strapi/collection-types/${UID}/${id}/actions/publish`,   { method: "POST" });
      if (unpublish && id) await fetch(`/api/strapi/collection-types/${UID}/${id}/actions/unpublish`, { method: "POST" });

      start(() => router.push("/admin/fact-checks"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="w-full">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm rounded-lg mb-4">{error}</div>
      )}

      {/* Big title — style WordPress */}
      <input
        value={claim}
        onChange={(e) => setClaim(e.target.value)}
        placeholder="Affirmation à vérifier (ex: « Le Cameroun a gagné 10 millions d'hectares de forêt »)"
        className="w-full text-[22px] font-normal text-[#1d2327] border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 mb-1 bg-white transition-colors"
      />
      <div className="flex items-center gap-2 text-[13px] text-gray-500 mb-5 px-1 flex-wrap">
        <span className="font-medium">Verdict :</span>
        <code className="bg-gray-50 border border-gray-100 px-1.5 py-0.5 rounded text-[12px] text-[#1d2327]">{verdictLabel(verdict)}</code>
      </div>

      <div className="flex gap-5 items-start">
        {/* ── Zone principale ────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-4">
          {/* Résumé */}
          <Metabox title="Résumé">
            <div>
              <label className={wpLabel}>Résumé de la vérification</label>
              <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} className={wpInput}
                placeholder="En une phrase, le résultat de votre enquête…" />
            </div>
          </Metabox>

          {/* Verdict */}
          <Metabox title="Verdict">
            <div>
              <label className={wpLabel}>Verdict</label>
              <select value={verdict} onChange={(e) => setVerdict(e.target.value)} className={wpInput}>
                {VERDICTS.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
              </select>
              {activeVerdict && (
                <div className={`mt-3 flex items-center gap-2 text-[13px] px-3 py-2 rounded-lg ${activeVerdict.bg}`}>
                  <span className={`font-bold ${activeVerdict.color}`}>{activeVerdict.label}</span>
                  <span className={`${activeVerdict.color} opacity-80`}>{activeVerdict.desc}</span>
                </div>
              )}
            </div>
          </Metabox>

          {/* Analyse */}
          <Metabox title="Analyse / Enquête">
            <div>
              <label className={wpLabel}>Analyse détaillée</label>
              <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} rows={10} className={wpInput}
                placeholder="Analyse factuelle détaillée, méthode d'investigation, éléments de contexte…" />
            </div>
          </Metabox>

          {/* Sources */}
          <Metabox title="Sources">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className={wpLabel + " mb-0"}>
                  Sources <span className="text-red-500">*</span>
                  <span className="ml-2 text-[11px] font-normal text-gray-400">(min. 2 indépendantes)</span>
                </label>
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${sourceOk ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                  {sourceLines.length} source{sourceLines.length !== 1 ? "s" : ""}
                </span>
              </div>
              <textarea
                value={sources}
                onChange={(e) => setSources(e.target.value)}
                rows={5}
                className={wpInput}
                placeholder={"https://source1.cm - Titre de l'article (Date)\nhttps://source2.org - Titre du rapport\nhttps://source3.gov - Document officiel"}
              />
              {!sourceOk && sources && (
                <p className="flex items-center gap-2 text-[12px] text-amber-700">
                  <AlertCircle size={13} />
                  Règle éditoriale : au moins 2 sources indépendantes et vérifiables sont requises
                </p>
              )}
              <p className="text-[11px] text-gray-400">Format : URL - Titre (une source par ligne)</p>
            </div>
          </Metabox>
        </div>

        {/* ── Sidebar ────────────────────────────────────────────────────────── */}
        <div className="w-[272px] shrink-0 space-y-3">
          <Metabox title="Publication">
            <div className="space-y-3">
              <div>
                <label className={wpLabel}>Date de publication</label>
                <input type="date" value={publishedDate} onChange={(e) => setPublishedDate(e.target.value)} className={wpInput} />
              </div>
            </div>
          </Metabox>

          <Metabox title="Étiquettes">
            <div>
              <TagInput value={tags} onChange={setTags} />
            </div>
          </Metabox>

          <Metabox title="Actions">
            <div className="space-y-2">
              <button type="button" onClick={() => router.back()} className="w-full px-4 py-2 border border-gray-200 rounded-lg text-[13px] hover:bg-gray-50 text-[#1d2327] transition-colors">
                Annuler
              </button>

              {isPublished && (
                <button
                  type="button"
                  onClick={() => save(false, true)}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-gray-500 rounded-lg text-[13px] hover:bg-gray-50 transition-colors disabled:opacity-60"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <EyeOff size={14} />}
                  Archiver (dépublier)
                </button>
              )}

              <button
                type="button"
                onClick={() => save(false)}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-60"
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Enregistrer le brouillon
              </button>

              {!isPublished && (
                <button
                  type="button"
                  onClick={() => save(true)}
                  disabled={saving}
                  className="w-full flex items-center justify-center gap-2 px-5 py-2 bg-ct-blue hover:bg-ct-blue/90 text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-60"
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <Globe size={14} />}
                  Publier
                </button>
              )}
            </div>
          </Metabox>
        </div>
      </div>
    </div>
  );
}
