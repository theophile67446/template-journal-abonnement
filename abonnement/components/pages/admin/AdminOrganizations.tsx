"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Building2, Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import {
  formatEmailDomainsForInput,
  getOrganizationCategoryLabel,
  parseEmailDomainsInput,
} from "@/lib/organization";
import { trashOrganizationRequest } from "@/lib/organization-trash";
import type { Organization, OrganizationCategory } from "@/lib/data";
import {
  fetchAdminOrganizations,
  saveAdminOrganization,
} from "@/lib/organizations-admin-client";

const EMPTY_FORM = {
  id: "",
  name: "",
  legalName: "",
  category: "entreprise" as OrganizationCategory,
  email: "",
  phone: "",
  address: "",
  taxId: "",
  notes: "",
  emailDomainsText: "",
  deviceLimit: "",
  samlEnabled: false,
  samlMetadataUrl: "",
  isActive: true,
};

export default function AdminOrganizations() {
  const { organizations, subscribers, setData, refreshData } = useApp();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [listLoading, setListLoading] = useState(false);

  const mergeOrganizations = useCallback(
    (list: Organization[], previous: Organization[]) => {
      if (!Array.isArray(list)) return Array.isArray(previous) ? previous : [];
      if (!Array.isArray(previous)) return list;
      if (list.length === 0) return previous;
      const byId = new Map<string, Organization>();
      for (const org of list) {
        if (org.id && org.name) byId.set(org.id, org);
      }
      for (const org of previous) {
        if (org.id && org.name && !org.deletedAt && !byId.has(org.id)) {
          byId.set(org.id, org);
        }
      }
      return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, "fr"));
    },
    []
  );

  const reloadOrganizations = useCallback(async () => {
    setListLoading(true);
    try {
      const list = await fetchAdminOrganizations();
      setData((prev) => ({
        ...prev,
        organizations: mergeOrganizations(list, prev.organizations),
      }));
      return list;
    } catch (error) {
      console.error("[AdminOrganizations][reload]", error);
      toast.error(
        error instanceof Error ? error.message : "Chargement des organisations impossible."
      );
      return null;
    } finally {
      setListLoading(false);
    }
  }, [mergeOrganizations, setData]);

  useEffect(() => {
    void reloadOrganizations();
  }, [reloadOrganizations]);

  const activeOrganizations = useMemo(
    () => organizations.filter((org) => !org.deletedAt && org.id && org.name),
    [organizations]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeOrganizations;
    return activeOrganizations.filter(
      (org) =>
        org.name.toLowerCase().includes(q) ||
        org.legalName?.toLowerCase().includes(q) ||
        org.email?.toLowerCase().includes(q)
    );
  }, [activeOrganizations, search]);

  const memberCountByOrg = useMemo(() => {
    const counts = new Map<string, number>();
    for (const subscriber of subscribers) {
      if (!subscriber.organizationId || subscriber.deletedAt) continue;
      counts.set(
        subscriber.organizationId,
        (counts.get(subscriber.organizationId) ?? 0) + 1
      );
    }
    return counts;
  }, [subscribers]);

  async function saveOrganization() {
    if (!form.name.trim()) {
      toast.error("Le nom est obligatoire.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        legalName: form.legalName.trim() || undefined,
        category: form.category,
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
        taxId: form.taxId.trim() || undefined,
        notes: form.notes.trim() || undefined,
        emailDomains: parseEmailDomainsInput(form.emailDomainsText),
        deviceLimit: form.deviceLimit.trim()
          ? Number(form.deviceLimit.replace(/[^\d]/g, "")) || null
          : null,
        samlEnabled: form.samlEnabled,
        samlMetadataUrl: form.samlMetadataUrl.trim() || undefined,
        isActive: form.isActive,
      };
      const saved = await saveAdminOrganization(payload, form.id || undefined);
      if (!saved.id || !saved.name) {
        throw new Error("Réponse serveur invalide (organisation sans identifiant).");
      }
      setData((prev) => {
        const without = prev.organizations.filter((entry) => entry.id !== saved.id);
        return {
          ...prev,
          organizations: [...without, saved].sort((a, b) =>
            a.name.localeCompare(b.name, "fr")
          ),
        };
      });
      const list = await reloadOrganizations();
      if (!list?.length && !form.id) {
        toast.message(
          "Organisation enregistrée. Si elle n'apparaît pas, vérifiez STRAPI_API_TOKEN sur le serveur.",
          { duration: 6000 }
        );
      } else {
        toast.success(form.id ? "Organisation mise à jour." : "Organisation créée.");
      }
      setForm(EMPTY_FORM);
    } catch (error) {
      console.error("[AdminOrganizations][save]", error);
      toast.error("Erreur lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  function editOrganization(org: Organization) {
    setForm({
      id: org.id,
      name: org.name,
      legalName: org.legalName ?? "",
      category: org.category,
      email: org.email ?? "",
      phone: org.phone ?? "",
      address: org.address ?? "",
      taxId: org.taxId ?? "",
      notes: org.notes ?? "",
      emailDomainsText: formatEmailDomainsForInput(org.emailDomains),
      deviceLimit: org.deviceLimit != null ? String(org.deviceLimit) : "",
      samlEnabled: org.samlEnabled === true,
      samlMetadataUrl: org.samlMetadataUrl ?? "",
      isActive: org.isActive !== false,
    });
  }

  function exportInvoices(org: Organization) {
    window.open(
      `/api/admin/organizations/${encodeURIComponent(org.id)}/invoices-export`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  async function runCompanyMigration(dryRun: boolean) {
    if (
      !dryRun &&
      !window.confirm(
        "Créer des organisations à partir des champs « entreprise » des abonnés et les lier ?"
      )
    ) {
      return;
    }
    setMigrating(true);
    try {
      const response = await fetch(
        `/api/admin/organizations/migrate-companies?dryRun=${dryRun ? "1" : "0"}`,
        { method: "POST" }
      );
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) {
        throw new Error(body?.error || "Migration impossible.");
      }
      const report = body.report;
      toast.success(
        dryRun
          ? `Simulation : ${report?.organizationsCreated ?? 0} org. à créer, ${report?.subscribersLinked ?? 0} liens.`
          : `Migration : ${report?.organizationsCreated ?? 0} org. créées, ${report?.subscribersLinked ?? 0} abonnés liés.`
      );
      if (!dryRun) await refreshData();
    } catch (error) {
      console.error("[AdminOrganizations][migrate]", error);
      toast.error(error instanceof Error ? error.message : "Migration impossible.");
    } finally {
      setMigrating(false);
    }
  }

  async function trashOrganization(org: Organization) {
    if (!window.confirm(`Mettre « ${org.name} » en corbeille ?`)) return;
    try {
      await trashOrganizationRequest(org.id);
      await refreshData();
      toast.success("Organisation mise en corbeille.");
      if (form.id === org.id) setForm(EMPTY_FORM);
    } catch (error) {
      console.error("[AdminOrganizations][trash]", error);
      toast.error(
        error instanceof Error ? error.message : "Mise en corbeille impossible."
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Organisations</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Référentiel entreprises et institutions liées aux abonnés B2B.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher…"
              className="pl-9"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={migrating}
            onClick={() => runCompanyMigration(true)}
          >
            Simuler migration
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={migrating}
            onClick={() => runCompanyMigration(false)}
          >
            {migrating ? "Migration…" : "Migrer depuis abonnés"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <Card className="border-border/60 xl:col-span-2">
          <CardContent className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {form.id ? "Modifier" : "Nouvelle organisation"}
              </h2>
              {form.id ? (
                <Button variant="outline" size="sm" onClick={() => setForm(EMPTY_FORM)}>
                  Annuler
                </Button>
              ) : null}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Nom *</Label>
                <Input
                  value={form.name}
                  onChange={(event) => setForm((v) => ({ ...v, name: event.target.value }))}
                  className="mt-1.5"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Dénomination légale</Label>
                <Input
                  value={form.legalName}
                  onChange={(event) => setForm((v) => ({ ...v, legalName: event.target.value }))}
                  className="mt-1.5"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Catégorie</Label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {(["entreprise", "institution", "organisation_internationale"] as const).map(
                    (category) => (
                      <Button
                        key={category}
                        type="button"
                        size="sm"
                        variant={form.category === category ? "default" : "outline"}
                        onClick={() => setForm((v) => ({ ...v, category }))}
                      >
                        {getOrganizationCategoryLabel(category)}
                      </Button>
                    )
                  )}
                </div>
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm((v) => ({ ...v, email: event.target.value }))}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Téléphone</Label>
                <Input
                  value={form.phone}
                  onChange={(event) => setForm((v) => ({ ...v, phone: event.target.value }))}
                  className="mt-1.5"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Adresse</Label>
                <Input
                  value={form.address}
                  onChange={(event) => setForm((v) => ({ ...v, address: event.target.value }))}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>NIF / RCCM</Label>
                <Input
                  value={form.taxId}
                  onChange={(event) => setForm((v) => ({ ...v, taxId: event.target.value }))}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Notes internes</Label>
                <Input
                  value={form.notes}
                  onChange={(event) => setForm((v) => ({ ...v, notes: event.target.value }))}
                  className="mt-1.5"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Domaines e-mail (SSO léger)</Label>
                <textarea
                  value={form.emailDomainsText}
                  onChange={(event) =>
                    setForm((v) => ({ ...v, emailDomainsText: event.target.value }))
                  }
                  placeholder={"exemple.cm\nminfi.gov.cm"}
                  rows={3}
                  className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  À l&apos;inscription, un e-mail @{`{domaine}`} est rattaché automatiquement à
                  cette organisation.
                </p>
              </div>
              <div>
                <Label>Quota appareils (organisation)</Label>
                <Input
                  inputMode="numeric"
                  value={form.deviceLimit}
                  onChange={(event) =>
                    setForm((v) => ({ ...v, deviceLimit: event.target.value }))
                  }
                  placeholder="Vide = limite plateforme / personne"
                  className="mt-1.5"
                />
              </div>
              <div className="sm:col-span-2 rounded-lg border border-dashed border-border/70 bg-muted/20 p-3">
                <div className="flex items-center gap-2">
                  <input
                    id="org-saml-enabled"
                    type="checkbox"
                    checked={form.samlEnabled}
                    onChange={(event) =>
                      setForm((v) => ({ ...v, samlEnabled: event.target.checked }))
                    }
                  />
                  <Label htmlFor="org-saml-enabled" className="cursor-pointer">
                    SAML (grandes institutions) — configuration avancée
                  </Label>
                </div>
                {form.samlEnabled ? (
                  <Input
                    value={form.samlMetadataUrl}
                    onChange={(event) =>
                      setForm((v) => ({ ...v, samlMetadataUrl: event.target.value }))
                    }
                    placeholder="URL métadonnées IdP SAML"
                    className="mt-2"
                  />
                ) : null}
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Connexion SAML complète : contactez l&apos;équipe technique Tribune.
                </p>
              </div>
            </div>
            <Button onClick={saveOrganization} disabled={saving} className="w-full sm:w-auto">
              {saving ? "Enregistrement…" : form.id ? "Mettre à jour" : "Créer"}
            </Button>
          </CardContent>
        </Card>

        <Card className="border-border/60 xl:col-span-3">
          <CardContent className="p-0">
            <div className="border-b border-border px-5 py-4 text-sm font-semibold text-muted-foreground">
              {listLoading
                ? "Chargement…"
                : `${filtered.length} organisation${filtered.length > 1 ? "s" : ""}`}
            </div>
            <div className="max-h-[520px] overflow-y-auto divide-y divide-border">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-6 py-16 text-center text-muted-foreground">
                  <Building2 className="h-8 w-8 opacity-40" />
                  <p className="text-sm">Aucune organisation.</p>
                  <Button size="sm" variant="outline" onClick={() => setForm(EMPTY_FORM)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Créer la première
                  </Button>
                </div>
              ) : (
                filtered.map((org, index) => (
                  <motion.div
                    key={org.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.02, 0.2) }}
                    className="flex items-start gap-3 px-5 py-4 hover:bg-muted/30"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ct-green/10 text-ct-green">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-foreground">{org.name}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {getOrganizationCategoryLabel(org.category)}
                        {org.email ? ` · ${org.email}` : ""}
                      </div>
                      <div className="mt-1 text-[11px] text-muted-foreground">
                        {memberCountByOrg.get(org.id) ?? 0} abonné
                        {(memberCountByOrg.get(org.id) ?? 0) > 1 ? "s" : ""} lié
                        {(memberCountByOrg.get(org.id) ?? 0) !== 1 ? "s" : ""}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => exportInvoices(org)}
                        aria-label="Exporter factures"
                        title="Export CSV factures"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => editOrganization(org)}
                        aria-label="Modifier"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        onClick={() => trashOrganization(org)}
                        aria-label="Corbeille"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
