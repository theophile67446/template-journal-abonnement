"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bookmark, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import EditionNumeriqueArticleRow from "@/components/pages/user/EditionNumeriqueArticleRow";
import EditionNumeriqueEmptyState from "@/components/pages/user/EditionNumeriqueEmptyState";
import {
  fetchArticlesMeta,
  fetchReaderFavorites,
  formatReaderDate,
  removeReaderFavorite,
  type CtArticleMetaClient,
  type ReaderFavoriteItem,
} from "@/lib/reader-client";

export default function EditionNumeriqueFavoris() {
  const [items, setItems] = useState<ReaderFavoriteItem[]>([]);
  const [meta, setMeta] = useState<Record<string, CtArticleMetaClient>>({});
  const [loading, setLoading] = useState(true);
  const [removingSlug, setRemovingSlug] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const favorites = await fetchReaderFavorites();
      setItems(favorites);
      const slugs = favorites.map((f) => f.articleSlug);
      const articlesMeta = await fetchArticlesMeta(slugs);
      setMeta(articlesMeta);
    } catch {
      toast.error("Impossible de charger vos favoris.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sortedItems = useMemo(
    () =>
      [...items].sort(
        (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
      ),
    [items]
  );

  async function handleRemove(slug: string) {
    setRemovingSlug(slug);
    const ok = await removeReaderFavorite(slug);
    setRemovingSlug(null);
    if (!ok) {
      toast.error("Échec de la suppression.");
      return;
    }
    setItems((prev) => prev.filter((item) => item.articleSlug !== slug));
    toast.success("Article retiré de vos favoris.");
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-ct-green" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Mes favoris</h1>
          <p className="text-sm text-muted-foreground">
            Articles sauvegardés sur Cameroon Tribune — synchronisés avec votre compte.
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={() => load()}>
          <RefreshCw className="h-4 w-4" />
          Actualiser
        </Button>
      </div>

      {sortedItems.length === 0 ? (
        <EditionNumeriqueEmptyState
          icon={Bookmark}
          title="Aucun favori pour le moment"
          description="Sauvegardez des articles sur le site Cameroon Tribune : ils apparaîtront ici automatiquement."
        />
      ) : (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="overflow-hidden border-border/60">
            <CardContent className="p-0">
              <div className="border-b border-border bg-secondary/30 px-4 py-3 sm:px-6">
                <p className="text-xs font-semibold text-muted-foreground">
                  {sortedItems.length} article{sortedItems.length > 1 ? "s" : ""} sauvegardé
                  {sortedItems.length > 1 ? "s" : ""}
                </p>
              </div>
              {sortedItems.map((item) => (
                <EditionNumeriqueArticleRow
                  key={item.articleSlug}
                  slug={item.articleSlug}
                  title={item.articleTitle}
                  rubricLabel={item.rubricSlug ?? undefined}
                  dateLabel={`Sauvegardé le ${formatReaderDate(item.savedAt)}`}
                  meta={meta[item.articleSlug]}
                  variant="favorite"
                  onRemove={() => handleRemove(item.articleSlug)}
                  removing={removingSlug === item.articleSlug}
                />
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
