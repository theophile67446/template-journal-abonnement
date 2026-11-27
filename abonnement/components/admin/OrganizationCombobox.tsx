"use client";

import { useMemo, useState } from "react";
import { Building2, Check, ChevronsUpDown, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useApp } from "@/contexts/AppContext";
import {
  getOrganizationCategoryLabel,
  isInstitutionalSubscriberCategory,
} from "@/lib/organization";
import type { OrganizationCategory } from "@/lib/data";
import { saveAdminOrganization } from "@/lib/organizations-admin-client";
import { cn } from "@/lib/utils";

type OrganizationComboboxProps = {
  value: string | null;
  onChange: (organizationId: string | null, organizationName: string) => void;
  subscriberCategory?: string;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
};

const CATEGORY_OPTIONS: OrganizationCategory[] = [
  "entreprise",
  "institution",
  "organisation_internationale",
];

function defaultOrgCategory(subscriberCategory?: string): OrganizationCategory {
  if (subscriberCategory === "institution") return "institution";
  if (subscriberCategory === "organisation_internationale") {
    return "organisation_internationale";
  }
  return "entreprise";
}

export default function OrganizationCombobox({
  value,
  onChange,
  subscriberCategory,
  disabled,
  className,
  placeholder = "Rechercher une organisation…",
}: OrganizationComboboxProps) {
  const { organizations, refreshData, setData } = useApp();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    category: defaultOrgCategory(subscriberCategory) as OrganizationCategory,
    email: "",
    phone: "",
  });

  const activeOrganizations = useMemo(
    () => organizations.filter((org) => !org.deletedAt && org.isActive !== false),
    [organizations]
  );

  const selected = useMemo(
    () => activeOrganizations.find((org) => org.id === value) ?? null,
    [activeOrganizations, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeOrganizations.slice(0, 40);
    return activeOrganizations
      .filter(
        (org) =>
          org.name.toLowerCase().includes(q) ||
          org.legalName?.toLowerCase().includes(q) ||
          org.email?.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [activeOrganizations, query]);

  const showInstitutionalHint = isInstitutionalSubscriberCategory(subscriberCategory);

  async function handleCreate() {
    const name = createForm.name.trim();
    if (!name) {
      toast.error("Le nom de l'organisation est obligatoire.");
      return;
    }
    setCreating(true);
    try {
      const created = await saveAdminOrganization({
        name,
        category: createForm.category,
        email: createForm.email.trim() || undefined,
        phone: createForm.phone.trim() || undefined,
        isActive: true,
      });
      setData((prev) => {
        const without = prev.organizations.filter((entry) => entry.id !== created.id);
        return { ...prev, organizations: [...without, created] };
      });
      await refreshData().catch(() => null);
      onChange(created.id, created.name);
      setCreateOpen(false);
      setOpen(false);
      setCreateForm({
        name: "",
        category: defaultOrgCategory(subscriberCategory),
        email: "",
        phone: "",
      });
      toast.success("Organisation créée.");
    } catch (error) {
      console.error("[OrganizationCombobox][create]", error);
      toast.error("Impossible de créer l'organisation.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className="h-11 w-full justify-between font-normal"
          >
            <span className="flex min-w-0 items-center gap-2 truncate">
              <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
              {selected ? (
                <span className="truncate">
                  {selected.name}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {getOrganizationCategoryLabel(selected.category)}
                  </span>
                </span>
              ) : (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <div className="border-b border-border p-2">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filtrer par nom…"
              className="h-9"
            />
          </div>
          <div className="max-h-56 overflow-y-auto p-1">
            {value ? (
              <button
                type="button"
                className="flex w-full rounded-md px-2 py-2 text-left text-sm text-muted-foreground hover:bg-muted"
                onClick={() => {
                  onChange(null, "");
                  setOpen(false);
                }}
              >
                Aucune organisation
              </button>
            ) : null}
            {filtered.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-muted-foreground">
                Aucune organisation trouvée.
              </p>
            ) : (
              filtered.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-muted",
                    value === org.id && "bg-muted"
                  )}
                  onClick={() => {
                    onChange(org.id, org.name);
                    setOpen(false);
                    setQuery("");
                  }}
                >
                  <Check
                    className={cn(
                      "h-4 w-4 shrink-0",
                      value === org.id ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate font-medium">{org.name}</span>
                  <span className="shrink-0 text-[10px] uppercase text-muted-foreground">
                    {getOrganizationCategoryLabel(org.category)}
                  </span>
                </button>
              ))
            )}
          </div>
          <div className="border-t border-border p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-2"
              onClick={() => {
                setCreateForm((current) => ({
                  ...current,
                  name: query.trim(),
                  category: defaultOrgCategory(subscriberCategory),
                }));
                setCreateOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Créer une organisation
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {showInstitutionalHint && !value ? (
        <p className="text-[11px] text-amber-700 dark:text-amber-400">
          Une organisation est recommandée pour cette catégorie d&apos;abonné.
        </p>
      ) : null}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Nouvelle organisation</DialogTitle>
            <DialogDescription>
              Création rapide dans le référentiel B2B (entreprise ou institution).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nom *</Label>
              <Input
                value={createForm.name}
                onChange={(event) =>
                  setCreateForm((current) => ({ ...current, name: event.target.value }))
                }
                className="mt-1.5"
                placeholder="Raison sociale"
              />
            </div>
            <div>
              <Label>Catégorie</Label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((category) => (
                  <Button
                    key={category}
                    type="button"
                    size="sm"
                    variant={createForm.category === category ? "default" : "outline"}
                    onClick={() => setCreateForm((current) => ({ ...current, category }))}
                  >
                    {getOrganizationCategoryLabel(category)}
                  </Button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={createForm.email}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, email: event.target.value }))
                  }
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Téléphone</Label>
                <Input
                  value={createForm.phone}
                  onChange={(event) =>
                    setCreateForm((current) => ({ ...current, phone: event.target.value }))
                  }
                  className="mt-1.5"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={handleCreate} disabled={creating}>
              {creating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Création…
                </>
              ) : (
                "Créer et sélectionner"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
