import { useState } from "react";
import { motion } from "framer-motion";
import { BookOpen, Calendar, Eye, Filter, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/AppContext";
import { parseFrDate } from "@/lib/data";

export default function UserKiosk() {
  const {
    editions,
    editionTypes,
    currentSubscriber,
    currentSubscription,
    setData,
    setReadingEdition,
  } = useApp();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");

  const canRead = currentSubscriber?.status === "actif" && currentSubscription?.status === "actif";
  const today = new Date();
  const published = editions.filter((edition) => edition.status === "published");
  const filtered = published.filter((edition) => {
    const editionDate = parseFrDate(edition.date);
    const diffDays = Math.floor((today.getTime() - editionDate.getTime()) / 86400000);
    const matchesSearch =
      edition.title.toLowerCase().includes(search.toLowerCase()) ||
      edition.summary?.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || edition.type === typeFilter;
    const matchesPeriod =
      periodFilter === "all" ||
      (periodFilter === "today" && diffDays === 0) ||
      (periodFilter === "week" && diffDays >= 0 && diffDays <= 7) ||
      (periodFilter === "archives" && diffDays > 7);
    return matchesSearch && matchesType && matchesPeriod;
  });

  function handleRead(editionId: number) {
    if (!canRead) {
      toast.error("Votre abonnement doit etre actif pour acceder au kiosque.");
      return;
    }

    setData((previous) => ({
      ...previous,
      editions: previous.editions.map((edition) =>
        edition.id === editionId ? { ...edition, views: edition.views + 1 } : edition
      ),
    }));
    setReadingEdition(editionId);
  }



  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher une edition..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-10 bg-white pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={typeFilter === "all" ? "default" : "outline"}
            size="sm"
            onClick={() => setTypeFilter("all")}
            className={typeFilter === "all" ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
          >
            Tous
          </Button>
          {editionTypes
            .filter((type) => type.active)
            .sort((left, right) => left.displayOrder - right.displayOrder)
            .map((type) => (
              <Button
                key={type.id}
                variant={typeFilter === type.code ? "default" : "outline"}
                size="sm"
                onClick={() => setTypeFilter(type.code)}
                className={typeFilter === type.code ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
              >
                {type.name}
              </Button>
            ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: "Toutes" },
            { id: "today", label: "Aujourd'hui" },
            { id: "week", label: "Cette semaine" },
            { id: "archives", label: "Archives" },
          ].map((period) => (
            <Button
              key={period.id}
              variant={periodFilter === period.id ? "default" : "outline"}
              size="sm"
              onClick={() => setPeriodFilter(period.id)}
              className={periodFilter === period.id ? "bg-ct-gold text-ct-green-dark hover:bg-ct-gold-light" : ""}
            >
              {period.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="text-sm text-muted-foreground">
        {filtered.length} edition{filtered.length > 1 ? "s" : ""} trouvee{filtered.length > 1 ? "s" : ""}
      </div>

      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {filtered.map((edition, index) => (
          <motion.div
            key={edition.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
          >
            <Card className="group overflow-hidden border-border/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
              <div className="relative aspect-[3/4] overflow-hidden bg-secondary">
                <img
                  src={edition.cover}
                  alt={edition.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute left-2.5 top-2.5">
                  <span className="rounded-md bg-ct-green/90 px-2 py-1 text-[10px] font-bold text-white">
                    {edition.typeLabel}
                  </span>
                </div>
              </div>
              <CardContent className="p-3.5">
                <div className="mb-1 truncate text-sm font-semibold text-foreground">{edition.title}</div>
                {edition.summary && (
                  <p className="mb-2 line-clamp-2 text-xs text-muted-foreground">{edition.summary}</p>
                )}
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {edition.date}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      {edition.views}
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <Button
                    className="w-full bg-ct-green text-xs font-semibold text-white hover:bg-ct-green-light"
                    onClick={() => handleRead(edition.id)}
                  >
                    <BookOpen className="mr-1.5 h-3.5 w-3.5" />
                    Commencer la lecture
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="py-16 text-center">
          <Filter className="mx-auto mb-4 h-12 w-12 text-muted-foreground/30" />
          <div className="mb-2 text-lg font-semibold text-foreground">Aucune edition trouvee</div>
          <p className="text-sm text-muted-foreground">
            Essayez de modifier vos filtres ou votre recherche.
          </p>
        </div>
      )}
    </div>
  );
}
