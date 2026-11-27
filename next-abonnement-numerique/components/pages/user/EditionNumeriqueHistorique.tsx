"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Clock, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import EditionNumeriqueArticleRow from "@/components/pages/user/EditionNumeriqueArticleRow";
import EditionNumeriqueEmptyState from "@/components/pages/user/EditionNumeriqueEmptyState";
import {
  clearReaderHistory,
  fetchArticlesMeta,
  fetchReaderHistory,
  formatReaderDate,
  type CtArticleMetaClient,
  type ReaderHistoryItem,
} from "@/lib/reader-client";

export default function EditionNumeriqueHistorique() {
  const [items, setItems] = useState<ReaderHistoryItem[]>([]);
  const [meta, setMeta] = useState<Record<string, CtArticleMetaClient>>({});
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const history = await fetchReaderHistory();
      setItems(history);
      const slugs = history.map((h) => h.articleSlug);
      const articlesMeta = await fetchArticlesMeta(slugs);
      setMeta(articlesMeta);
    } catch {
      toast.error("Impossible de charger votre historique.");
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
        (a, b) => new Date(b.readAt).getTime() - new Date(a.readAt).getTime()
      ),
    [items]
  );

  async function handleClear() {
    setClearing(true);
    const ok = await clearReaderHistory();
    setClearing(false);
    if (!ok) {
      toast.error("Échec de l'effacement.");
      return;
    }
    setItems([]);
    setMeta({});
    toast.success("Historique effacé.");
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground">Mon historique de lecture</h1>
          <p className="text-sm text-muted-foreground">
            Articles récemment consultés sur Cameroon Tribune.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={() => load()}>
            <RefreshCw className="h-4 w-4" />
            Actualiser
          </Button>
          {sortedItems.length > 0 ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
                  Effacer tout
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Effacer l&apos;historique ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Cette action supprime définitivement la liste des articles lus sur votre compte.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700"
                    onClick={() => void handleClear()}
                    disabled={clearing}
                  >
                    {clearing ? "Effacement…" : "Confirmer"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>
      </div>

      {sortedItems.length === 0 ? (
        <EditionNumeriqueEmptyState
          icon={Clock}
          title="Aucune lecture enregistrée"
          description="Parcourez les articles sur Cameroon Tribune : votre historique s'affichera ici lorsque vous serez connecté."
        />
      ) : (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="overflow-hidden border-border/60">
            <CardContent className="p-0">
              <div className="border-b border-border bg-secondary/30 px-4 py-3 sm:px-6">
                <p className="text-xs font-semibold text-muted-foreground">
                  {sortedItems.length} lecture{sortedItems.length > 1 ? "s" : ""} récente
                  {sortedItems.length > 1 ? "s" : ""}
                </p>
              </div>
              {sortedItems.map((item) => (
                <EditionNumeriqueArticleRow
                  key={item.articleSlug}
                  slug={item.articleSlug}
                  title={item.articleTitle}
                  rubricLabel={item.rubricSlug ?? undefined}
                  dateLabel={`Lu le ${formatReaderDate(item.readAt)}`}
                  progress={item.progress}
                  meta={meta[item.articleSlug]}
                  variant="history"
                />
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
