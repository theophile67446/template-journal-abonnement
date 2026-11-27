"use client";

import { Bookmark, Clock, Crown, ExternalLink, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCtArticleUrl } from "@/lib/ct-links";
import type { CtArticleMetaClient } from "@/lib/reader-client";

type EditionNumeriqueArticleRowProps = {
  slug: string;
  title: string;
  rubricLabel?: string;
  dateLabel?: string;
  progress?: number;
  meta?: CtArticleMetaClient;
  onRemove?: () => void;
  removing?: boolean;
  variant: "favorite" | "history";
};

export default function EditionNumeriqueArticleRow({
  slug,
  title,
  rubricLabel,
  dateLabel,
  progress,
  meta,
  onRemove,
  removing,
  variant,
}: EditionNumeriqueArticleRowProps) {
  const displayTitle = meta?.title || title || slug;
  const displayRubric = meta?.rubric || rubricLabel;
  const href = getCtArticleUrl(slug);
  const imageUrl = meta?.imageUrl;

  return (
    <div className="flex gap-4 border-b border-border px-4 py-4 last:border-b-0 sm:px-6">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-secondary">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            {variant === "favorite" ? (
              <Bookmark className="h-5 w-5" />
            ) : (
              <Clock className="h-5 w-5" />
            )}
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-2">
          {displayRubric ? (
            <span className="text-[10px] font-bold uppercase tracking-wider text-ct-green">
              {displayRubric}
            </span>
          ) : null}
          {meta?.isPremium ? (
            <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-700">
              <Crown className="h-2.5 w-2.5" /> Premium
            </span>
          ) : null}
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="line-clamp-2 text-sm font-semibold text-foreground transition-colors hover:text-ct-green"
        >
          {displayTitle}
        </a>
        {dateLabel ? (
          <p className="mt-1 text-xs text-muted-foreground">{dateLabel}</p>
        ) : null}
        {typeof progress === "number" && variant === "history" ? (
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 flex-1 max-w-[120px] overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-ct-gold-500"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold text-muted-foreground">
              {progress >= 100 ? "Lu" : `${Math.round(progress)} %`}
            </span>
          </div>
        ) : null}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-2">
        <Button asChild variant="ghost" size="sm" className="h-8 gap-1 text-ct-green">
          <a href={href} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Lire</span>
          </a>
        </Button>
        {onRemove ? (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={onRemove}
            disabled={removing}
            title={variant === "favorite" ? "Retirer des favoris" : "Retirer"}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
