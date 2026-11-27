"use client";

import { useMemo, useState } from "react";
import { BookOpen, ChevronDown, ChevronRight, FileText, Layers, Sparkles, Star } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Edition } from "@/lib/data";
import { formatPageRange } from "@/lib/edition-editorial";
import {
  buildEditionToc,
  groupTocBySection,
  type EditionToc,
  type TocReaderPage,
} from "@/lib/edition-toc";
import { cn } from "@/lib/utils";

export interface EditionTocPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  edition: Edition;
  toc?: EditionToc | null;
  readerPages?: TocReaderPage[];
  articleHighlights?: unknown;
  editionSections?: unknown;
  onGoToPage: (editionId: string, pageNumber: number) => void;
  variant?: "sheet" | "panel";
}

const COLLAPSED_SECTIONS = new Set(["Annonces", "Publicité"]);

function contentTypeLabel(type?: string): string | null {
  if (type === "dossier") return "Dossier";
  if (type === "interview") return "Interview";
  if (type === "breve") return "Brève";
  if (type === "annonce") return "Annonce";
  return null;
}

function TocArticleRow({
  entry,
  editionId,
  onGoToPage,
  showPreview,
}: {
  entry: EditionToc["entries"][number];
  editionId: string;
  onGoToPage: (editionId: string, pageNumber: number) => void;
  showPreview: boolean;
}) {
  const typeLabel = contentTypeLabel(entry.contentType);
  const pageLabel = formatPageRange(entry.pageNumber, entry.pageEnd);

  return (
    <button
      type="button"
      onClick={() => onGoToPage(editionId, entry.pageNumber)}
      className="group flex w-full items-start gap-3 rounded-lg border border-transparent px-3 py-2.5 text-left transition-all hover:border-border/60 hover:bg-secondary/50"
    >
      <div className="mt-0.5 flex min-w-[2.5rem] shrink-0 flex-col items-center">
        <span className="flex h-7 min-w-7 items-center justify-center rounded-md bg-secondary px-1 text-[10px] font-bold text-muted-foreground group-hover:bg-ct-green/10 group-hover:text-ct-green">
          {entry.pageNumber}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {typeLabel ? (
            <span className="rounded bg-muted px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
              {typeLabel}
            </span>
          ) : null}
          {entry.importance === "high" && entry.contentType !== "cover" ? (
            <Star className="h-3 w-3 text-amber-500" aria-hidden />
          ) : null}
        </div>
        <div className="text-sm font-semibold text-foreground line-clamp-2 group-hover:text-ct-green">
          {entry.title}
        </div>
        {entry.subtitle ? (
          <p className="mt-0.5 text-xs font-medium text-muted-foreground line-clamp-1">{entry.subtitle}</p>
        ) : null}
        {showPreview && entry.preview ? (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-2">{entry.preview}</p>
        ) : null}
      </div>
      <div className="mt-1 shrink-0 text-right">
        <span className="font-mono text-[10px] text-muted-foreground group-hover:text-ct-green">{pageLabel}</span>
        <BookOpen className="ml-auto mt-1 h-4 w-4 text-muted-foreground/0 transition-colors group-hover:text-ct-green" />
      </div>
    </button>
  );
}

export default function EditionTocPanel({
  open,
  onOpenChange,
  edition,
  toc: tocProp,
  readerPages = [],
  articleHighlights,
  editionSections,
  onGoToPage,
  variant = "sheet",
}: EditionTocPanelProps) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const name of COLLAPSED_SECTIONS) init[name] = true;
    return init;
  });

  const toc = useMemo(() => {
    if (tocProp) return tocProp;
    return buildEditionToc({
      readerPages,
      articleHighlights,
      editionSections,
      pageCount: edition.pages,
    });
  }, [tocProp, readerPages, articleHighlights, editionSections, edition.pages]);

  const grouped = useMemo(
    () => groupTocBySection(toc.entries, toc.sectionOrder),
    [toc.entries, toc.sectionOrder]
  );

  const showEditorialPreview = toc.primarySource === "editorial";

  const body = (
    <>
      {toc.primarySource === "heuristic" && toc.entries.length > 0 && (
        <div className="mx-2 mb-3 rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Sommaire automatique limité. Lancez le <strong>traitement IA</strong> dans l&apos;administration pour un
          sommaire éditorial complet.
        </div>
      )}

      <div className="space-y-5 px-1 py-4">
        {toc.coverEntry ? (
          <section className="overflow-hidden rounded-xl border border-ct-green/25 bg-gradient-to-br from-ct-green/8 to-transparent">
            <div className="border-b border-ct-green/15 px-3 py-2">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-ct-green">
                <Sparkles className="h-3.5 w-3.5" />
                À la une
              </div>
            </div>
            <div className="p-2">
              <TocArticleRow
                entry={toc.coverEntry}
                editionId={edition.id}
                onGoToPage={onGoToPage}
                showPreview={showEditorialPreview}
              />
            </div>
          </section>
        ) : null}

        {toc.entries.length === 0 && !toc.coverEntry ? (
          <div className="py-12 text-center">
            <FileText className="mx-auto mb-3 h-10 w-10 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">
              Le sommaire n&apos;est pas encore disponible pour cette édition.
            </p>
            <p className="mt-2 text-xs text-muted-foreground/80">
              Lancez le traitement IA depuis l&apos;administration pour enrichir le contenu.
            </p>
          </div>
        ) : (
          Array.from(grouped.entries()).map(([section, entries]) => {
            const isCollapsible = COLLAPSED_SECTIONS.has(section);
            const isOpen = !collapsed[section];

            return (
              <section key={section}>
                <button
                  type="button"
                  className="mb-2 flex w-full items-center gap-2"
                  onClick={() => {
                    if (!isCollapsible) return;
                    setCollapsed((prev) => ({ ...prev, [section]: !prev[section] }));
                  }}
                  aria-expanded={isCollapsible ? isOpen : true}
                >
                  <div className="h-px flex-1 bg-border/60" />
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-ct-green/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-ct-green">
                    {isCollapsible ? (
                      isOpen ? (
                        <ChevronDown className="h-3 w-3" />
                      ) : (
                        <ChevronRight className="h-3 w-3" />
                      )
                    ) : null}
                    {section}
                    <span className="font-normal text-muted-foreground">({entries.length})</span>
                  </span>
                  <div className="h-px flex-1 bg-border/60" />
                </button>

                <div
                  className={cn(
                    "space-y-1 transition-all",
                    isCollapsible && !isOpen && "hidden"
                  )}
                >
                  {entries.map((entry) => (
                    <TocArticleRow
                      key={entry.id}
                      entry={entry}
                      editionId={edition.id}
                      onGoToPage={onGoToPage}
                      showPreview={showEditorialPreview}
                    />
                  ))}
                </div>
              </section>
            );
          })
        )}
      </div>

      {(toc.entries.length > 0 || toc.coverEntry) && (
        <div className="border-t border-border/60 px-3 py-3 text-center text-[11px] text-muted-foreground">
          {(toc.coverEntry ? 1 : 0) + toc.entries.length} article
          {(toc.coverEntry ? 1 : 0) + toc.entries.length > 1 ? "s" : ""}
          {toc.primarySource === "editorial" ? " · sommaire éditorial IA" : ""}
          {toc.primarySource === "heuristic" ? " · sommaire automatique" : ""}
          {toc.pageCount > 0 ? ` · ${toc.pageCount} pages` : ""}
        </div>
      )}
    </>
  );

  if (variant === "panel") {
    if (!open) return null;
    return (
      <aside className="flex h-full w-full max-w-sm shrink-0 flex-col border-l border-border/60 bg-background">
        <div className="border-b border-border/60 px-4 py-3">
          <div className="flex items-center gap-2 text-base font-semibold">
            <Layers className="h-5 w-5 text-ct-green" />
            Sommaire
          </div>
          <div className="mt-1 truncate text-xs text-muted-foreground">
            {edition.title} — {edition.date}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">{body}</div>
      </aside>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b border-border/60 pb-4">
          <SheetTitle className="flex items-center gap-2 text-base">
            <Layers className="h-5 w-5 text-ct-green" />
            Sommaire intelligent
          </SheetTitle>
          <div className="mt-1 text-xs text-muted-foreground">
            {edition.title} — {edition.date}
          </div>
        </SheetHeader>
        {body}
      </SheetContent>
    </Sheet>
  );
}
