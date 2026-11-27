"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2 } from "lucide-react";
import ArticlePicker, { type ArticleOption } from "@/components/breaking/ArticlePicker";
import LinkedArticlePanel from "@/components/breaking/LinkedArticlePanel";
import { breakingNewsFormSchema, type BreakingNewsFormValues } from "@/lib/breaking/form-schema";
import { stripBreakingCmPublicationStatus } from "@/lib/breaking/cm-payload";
import { hasLinkedArticle } from "@/lib/breaking/normalize-entry";

const UID = "api::breaking-news.breaking-news";
void UID;

const wpInput =
  "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
const wpLabel = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";

export interface BreakingNewsItem {
  documentId: string;
  title?: string;
  text?: string;
  externalUrl?: string;
  link?: string;
  url?: string;
  status?: string;
  isActive?: boolean;
  startAt?: string;
  publishedDate?: string;
  expiresAt?: string;
  sortOrder?: number;
  order?: number;
  createdByAdmin?: string;
  article?: { documentId?: string; title?: string; slug?: string } | null;
}

interface Props {
  item?: BreakingNewsItem;
  articles: ArticleOption[];
  adminEmail?: string;
  basePath?: string;
}

function Metabox({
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
    <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-4 py-3 border-b border-gray-100/80 text-[13px] font-semibold text-[#1d2327] hover:bg-gray-50/50 text-left transition-colors"
      >
        {title}
        <ChevronDown
          size={14}
          className={`text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`}
        />
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

function readExternalUrl(item?: BreakingNewsItem): string {
  return item?.externalUrl?.trim() || item?.link?.trim() || item?.url?.trim() || "";
}

function resolveCtaPreview(
  articleId: string,
  articles: ArticleOption[],
  externalUrl: string
): string {
  if (articleId) {
    const art = articles.find((a) => a.documentId === articleId);
    if (art?.slug) return `/article/${art.slug}`;
    if (art) return `/article/{slug}`;
  }
  if (externalUrl.trim()) return externalUrl.trim();
  return "— (texte seul, sans lien)";
}

export default function BreakingNewsForm({
  item,
  articles,
  adminEmail,
  basePath = "/admin/actualite-chaude/breaking-news",
}: Props) {
  const router = useRouter();
  const [, start] = useTransition();
  const isEdit = !!item?.documentId;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [title, setTitle] = useState(item?.title ?? item?.text ?? "");
  const [articleId, setArticleId] = useState(item?.article?.documentId?.trim() ?? "");
  const [externalUrl, setExternalUrl] = useState(readExternalUrl(item));

  const hasExternalUrl = !!externalUrl.trim();
  const hasArticle = !!articleId.trim();
  const isArticleLinkedAlert = hasLinkedArticle(item?.article ?? null);
  const linkedArticleInfo = isArticleLinkedAlert
    ? {
        documentId: item!.article!.documentId!.trim(),
        title: item?.article?.title?.trim() || title.trim() || "Article lié",
        slug: item?.article?.slug,
      }
    : null;

  function handleArticleChange(id: string) {
    setArticleId(id);
    if (id) {
      setExternalUrl("");
      const art = articles.find((a) => a.documentId === id);
      if (art?.title) {
        setTitle(art.title);
      }
    }
  }

  function handleExternalUrlChange(url: string) {
    setExternalUrl(url);
    if (url.trim()) setArticleId("");
  }

  function buildPayload(): Record<string, unknown> {
    const nowIso = new Date().toISOString();
    const trimmedTitle = title.trim();
    const trimmedExternal = externalUrl.trim();

    const payload: Record<string, unknown> = {
      title: trimmedTitle,
      text: trimmedTitle,
      priority: "normal",
      level: "info",
      displayModes: ["ticker"],
      // Ne pas envoyer "status" : Strapi v5 CM l'intercepte comme statut de
      // publication (draft/published) et rejette "active" comme valeur invalide.
      // isActive est le seul champ utilisé pour l'affichage côté next-journal-numerique.
      isActive: true,
      startAt: item?.startAt || item?.publishedDate || nowIso,
      publishedDate: item?.publishedDate || item?.startAt || nowIso,
      expiresAt: item?.expiresAt || undefined,
      sortOrder: 0,
      createdByAdmin: adminEmail || item?.createdByAdmin || undefined,
    };

    const effectiveArticleId =
      articleId.trim() || item?.article?.documentId?.trim() || "";

    if (effectiveArticleId) {
      payload.article = { connect: [{ documentId: effectiveArticleId }] };
    } else if (trimmedExternal) {
      payload.externalUrl = trimmedExternal;
      payload.link = trimmedExternal;
    }

    return stripBreakingCmPublicationStatus(payload);
  }

  async function save() {
    setError("");
    setFieldErrors({});

    const parsed = breakingNewsFormSchema.safeParse({
      title,
      externalUrl: hasArticle ? "" : externalUrl,
    } satisfies Partial<BreakingNewsFormValues>);

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]?.toString() ?? "form";
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      setError(parsed.error.issues[0]?.message ?? "Vérifiez le formulaire");
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload();
      const url = isEdit
        ? `/api/admin/breaking-news/${item!.documentId}`
        : `/api/admin/breaking-news`;

      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        // La route renvoie { error: "string" }, Strapi renvoie { error: { message: "string" } }
        const msg =
          e?.error?.message ??
          (typeof e?.error === "string" ? e.error : null) ??
          e?.message ??
          `Erreur ${res.status}`;
        throw new Error(msg);
      }

      start(() => router.push(basePath));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur de sauvegarde");
    } finally {
      setSaving(false);
    }
  }

  const ctaPreview = resolveCtaPreview(articleId, articles, externalUrl);

  return (
    <div className="w-full max-w-4xl">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4 whitespace-pre-line">
          {error}
        </div>
      )}

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Ajouter le titre"
        readOnly={isArticleLinkedAlert}
        className={`w-full text-[22px] font-normal text-[#1d2327] border rounded-xl px-4 py-3 focus:outline-none focus:border-gray-400 mb-5 bg-white transition-colors ${
          fieldErrors.title ? "border-red-300" : "border-gray-200"
        } ${isArticleLinkedAlert ? "bg-gray-50 cursor-not-allowed" : ""}`}
      />
      {isArticleLinkedAlert && (
        <p className="text-[12px] text-gray-500 -mt-4 mb-4">
          Titre synchronisé depuis l&apos;article lié.
        </p>
      )}
      {fieldErrors.title && (
        <p className="text-[12px] text-red-600 -mt-4 mb-4">{fieldErrors.title}</p>
      )}

      <div className="flex gap-5 items-start">
        {/* Colonne principale */}
        <div className="flex-1 min-w-0 space-y-4">
          {!isArticleLinkedAlert ? (
            <Metabox title="Lien &amp; CTA">
              <div className="space-y-4">
                <div>
                  <label className={wpLabel}>Article associé</label>
                  <ArticlePicker
                    articles={articles}
                    value={articleId}
                    onChange={handleArticleChange}
                    disabled={hasExternalUrl}
                  />
                  {hasExternalUrl && (
                    <p className="text-[11px] text-gray-500 mt-1">
                      Effacez l&apos;URL externe pour associer un article.
                    </p>
                  )}
                </div>
                <div className="text-center text-[12px] text-gray-400">— ou —</div>
                <div>
                  <label className={wpLabel}>URL externe</label>
                  <input
                    value={externalUrl}
                    onChange={(e) => handleExternalUrlChange(e.target.value)}
                    disabled={hasArticle}
                    className={`${wpInput} ${hasArticle ? "bg-gray-50 text-gray-400" : ""}`}
                    placeholder="https://… ou /chemin-interne"
                  />
                  {hasArticle && (
                    <p className="text-[11px] text-gray-500 mt-1">
                      Retirez l&apos;article associé pour saisir une URL externe.
                    </p>
                  )}
                  {fieldErrors.externalUrl && (
                    <p className="text-[12px] text-red-600 mt-1">{fieldErrors.externalUrl}</p>
                  )}
                </div>
                <div className="text-[12px] text-gray-500 bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
                  <span className="font-medium text-[#1d2327]">Aperçu CTA : </span>
                  {ctaPreview}
                </div>
              </div>
            </Metabox>
          ) : linkedArticleInfo ? (
            <Metabox title="Lien &amp; CTA">
              <LinkedArticlePanel article={linkedArticleInfo} />
            </Metabox>
          ) : null}
        </div>

        {/* Sidebar */}
        <div className="w-[272px] shrink-0 space-y-3">
          <Metabox title="Publier">
            <div className="space-y-3">
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-[#1d2327] hover:bg-black text-white text-[13px] font-medium rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {saving && <Loader2 size={13} className="animate-spin" />}
                Enregistrer
              </button>
            </div>
          </Metabox>
        </div>
      </div>
    </div>
  );
}
