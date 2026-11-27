import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  Eye,
  FileUp,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/contexts/AppContext";
import {
  ASSETS,
  generateEditionTitle,
  getAutomaticEditionPages,
  getEditionNamingPatternLabel,
  getEditionPublicationStatus,
  formatFrDate,
  formatDateTime,
  getNextNumericId,
  getStatusColor,
  prependActivityLog,
} from "@/lib/data";

type EditionForm = {
  id: number;
  title: string;
  date: string;
  type: string;
  summary: string;
  cover: string;
  pdfName: string;
};

const EMPTY_FORM: EditionForm = {
  id: 0,
  title: "",
  date: "",
  type: "CT",
  summary: "",
  cover: ASSETS.ctCover1,
  pdfName: "",
};

function buildGeneratedEditionCover(params: {
  title: string;
  date: string;
  typeLabel: string;
}): string {
  const canvas = document.createElement("canvas");
  canvas.width = 540;
  canvas.height = 760;
  const context = canvas.getContext("2d");

  if (!context) {
    return ASSETS.ctCover1;
  }

  const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#0f4d34");
  gradient.addColorStop(1, "#083424");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "rgba(255, 255, 255, 0.1)";
  context.fillRect(32, 32, canvas.width - 64, canvas.height - 64);

  context.fillStyle = "#d9b251";
  context.font = "700 22px Manrope, sans-serif";
  context.fillText("CAMEROON TRIBUNE", 48, 80);

  context.fillStyle = "#f4f0e6";
  context.font = "600 36px Cormorant Garamond, serif";
  context.fillText(params.typeLabel.toUpperCase(), 48, 150);

  context.fillStyle = "#f4f0e6";
  context.font = "700 28px Manrope, sans-serif";
  context.fillText("UNE AUTO-GENEREE", 48, 215);

  context.fillStyle = "rgba(255, 255, 255, 0.9)";
  context.font = "600 18px Manrope, sans-serif";
  context.fillText(params.date, 48, 252);

  context.fillStyle = "rgba(244, 240, 230, 0.95)";
  context.font = "600 38px Cormorant Garamond, serif";
  const title = params.title.trim() || "Nouvelle edition";
  const maxWidth = canvas.width - 96;
  const words = title.split(" ");
  let line = "";
  let y = 330;

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (context.measureText(testLine).width > maxWidth && line) {
      context.fillText(line, 48, y);
      line = word;
      y += 46;
    } else {
      line = testLine;
    }
  }
  if (line) {
    context.fillText(line, 48, y);
  }

  return canvas.toDataURL("image/png");
}

export default function AdminEditions() {
  const {
    editions,
    editionTypes,
    adminEditionTypeFilter,
    settings,
    currentAdmin,
    setData,
    setReadingEdition,
  } = useApp();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<EditionForm>(EMPTY_FORM);
  const [editionToDeleteId, setEditionToDeleteId] = useState<number | null>(null);
  const [deletePassword, setDeletePassword] = useState("");

  const isSuperAdmin = currentAdmin?.role === "Super Admin";
  const editionToDelete =
    editionToDeleteId === null
      ? null
      : editions.find((entry) => entry.id === editionToDeleteId) ?? null;

  const firstActiveEditionType =
    editionTypes.find((type) => type.active) ?? editionTypes[0] ?? null;

  const filtered = useMemo(
    () =>
      editions.filter((edition) =>
        (adminEditionTypeFilter === "all"
          ? edition.type === firstActiveEditionType?.code
          : edition.type === adminEditionTypeFilter) &&
        edition.title.toLowerCase().includes(search.toLowerCase())
      ),
    [adminEditionTypeFilter, editions, firstActiveEditionType?.code, search]
  );

  const selectedEditionType =
    adminEditionTypeFilter === "all"
      ? firstActiveEditionType
      : editionTypes.find((type) => type.code === adminEditionTypeFilter) ?? firstActiveEditionType;
  const selectedType = editionTypes.find((type) => type.code === form.type) ?? null;

  function createNewEditionForm(): EditionForm {
    const defaultType = selectedEditionType;
    const today = formatFrDate(new Date());

    if (!defaultType) {
      return { ...EMPTY_FORM, date: today };
    }

    return {
      ...EMPTY_FORM,
      date: today,
      type: defaultType.code,
      title: generateEditionTitle(defaultType, today),
      pdfName: "",
    };
  }

  function handlePdfUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (file.type !== "application/pdf") {
      toast.error("Veuillez importer un fichier PDF valide.");
      return;
    }

    const typeLabel = selectedType?.name ?? selectedEditionType?.name ?? "Cameroon Tribune";
    const generatedCover = buildGeneratedEditionCover({
      title: form.title,
      date: form.date || formatFrDate(new Date()),
      typeLabel,
    });

    setForm((previous) => ({
      ...previous,
      cover: generatedCover,
      pdfName: file.name,
    }));

    toast.success("PDF importe. La Une a ete generee automatiquement.");
  }

  useEffect(() => {
    if (!selectedType || !form.date.trim()) {
      return;
    }

    setForm((previous) => {
      const generatedTitle = generateEditionTitle(selectedType, previous.date);
      if (generatedTitle === previous.title) {
        return previous;
      }

      const previousType = editionTypes.find((type) => type.code === previous.type);
      const previousGeneratedTitle = previousType
        ? generateEditionTitle(previousType, previous.date)
        : "";

      if (!previous.title.trim() || previous.title === previousGeneratedTitle || previous.id === 0) {
        return { ...previous, title: generatedTitle };
      }

      return previous;
    });
  }, [editionTypes, form.date, form.type, selectedType]);

  function saveEdition() {
    if (!form.title.trim() || !form.date.trim()) {
      toast.error("Le titre et la date sont obligatoires.");
      return;
    }

    const duplicate = editions.some(
      (edition) =>
        edition.id !== form.id && edition.type === form.type && edition.date === form.date
    );
    if (duplicate) {
      toast.error("Une edition existe deja pour cette combinaison type + date.");
      return;
    }

    const type = editionTypes.find((entry) => entry.code === form.type);
    if (!type) {
      toast.error("Le type selectionne est invalide.");
      return;
    }

    setData((previous) => {
      const nextEdition = {
        id: form.id || getNextNumericId(previous.editions),
        title: form.title.trim(),
        date: form.date,
        type: form.type,
        typeLabel: type.name,
        status: getEditionPublicationStatus(form.date, previous.settings.archiveBeforeDate),
        cover: form.cover,
        views: previous.editions.find((edition) => edition.id === form.id)?.views || 0,
        summary: form.summary.trim(),
        pages:
          previous.editions.find((edition) => edition.id === form.id)?.pages ||
          getAutomaticEditionPages(form.type),
      };

      return {
        ...previous,
        editions: form.id
          ? previous.editions.map((edition) => (edition.id === form.id ? nextEdition : edition))
          : [nextEdition, ...previous.editions],
        activityLogs: prependActivityLog(previous.activityLogs, {
          actor: `Admin (${currentAdmin?.role || "Editeur"})`,
          action: form.id ? "Mise a jour edition" : "Creation edition",
          target: nextEdition.title,
          date: formatDateTime(new Date()),
          ip: "154.72.168.12",
        }),
      };
    });

    setForm(createNewEditionForm());
    setShowForm(false);
    toast.success(form.id ? "Edition mise a jour." : "Edition creee.");
  }

  function deleteEdition(editionId: number) {
    if (!isSuperAdmin) {
      toast.error("Seul le Super Admin peut supprimer une edition.");
      return;
    }

    const edition = editions.find((entry) => entry.id === editionId);
    if (!edition) {
      return;
    }

    setData((previous) => ({
      ...previous,
      editions: previous.editions.filter((entry) => entry.id !== editionId),
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `Admin (${currentAdmin?.role || "Editeur"})`,
        action: "Suppression edition",
        target: edition.title,
        date: formatDateTime(new Date()),
        ip: "154.72.168.12",
      }),
    }));
    toast.success("Edition supprimee.");
  }

  function openDeleteDialog(editionId: number) {
    if (!isSuperAdmin) {
      toast.error("Seul le Super Admin peut supprimer une edition.");
      return;
    }

    setEditionToDeleteId(editionId);
    setDeletePassword("");
  }

  function closeDeleteDialog() {
    setEditionToDeleteId(null);
    setDeletePassword("");
  }

  function confirmDeleteEdition() {
    if (!editionToDelete || !currentAdmin) {
      return;
    }

    if (!currentAdmin.password) {
      toast.error("Aucun mot de passe Super Admin n'est defini.");
      return;
    }

    if (deletePassword !== currentAdmin.password) {
      toast.error("Mot de passe Super Admin incorrect.");
      return;
    }

    deleteEdition(editionToDelete.id);
    closeDeleteDialog();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={selectedEditionType ? `Rechercher dans ${selectedEditionType.name}...` : "Rechercher une edition..."}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-10 bg-white pl-10"
          />
        </div>
        <Button
          className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light"
          onClick={() => {
            setForm(createNewEditionForm());
            setShowForm((value) => !value);
          }}
        >
          <Plus className="h-4 w-4" />
          Nouvelle edition
        </Button>
      </div>

      {showForm && (
        <Card className="border-border/60">
          <CardContent className="space-y-4 p-5">
            {selectedEditionType ? (
              <div className="rounded-2xl border border-ct-green/15 bg-ct-green/[0.03] px-4 py-3 text-sm text-muted-foreground">
                Cette edition sera rattachee a <span className="font-semibold text-foreground">{selectedEditionType.name}</span>. Le type est defini depuis la navigation pour alleger la saisie.
              </div>
            ) : null}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Titre</Label>
                <Input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} className="mt-1.5" />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Le titre est propose automatiquement selon la nomenclature du type d'edition et reste ajustable si besoin.
                </p>
              </div>
              <div>
                <Label>Date de publication</Label>
                <Input value={form.date} onChange={(event) => setForm((value) => ({ ...value, date: event.target.value }))} placeholder="01/04/2026" className="mt-1.5" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {selectedEditionType ? (
                <div>
                  <Label>Type</Label>
                  <div className="mt-1.5 rounded-xl border border-border bg-secondary/20 px-4 py-3 text-sm font-semibold text-foreground">
                    {selectedEditionType.name}
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    Format actif: {getEditionNamingPatternLabel(selectedEditionType.namingPattern)}
                  </p>
                </div>
              ) : (
                <div>
                  <Label>Type</Label>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {editionTypes.filter((type) => type.active).map((type) => (
                      <Button
                        key={type.id}
                        variant={form.type === type.code ? "default" : "outline"}
                        size="sm"
                        className={form.type === type.code ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                        onClick={() => setForm((value) => ({ ...value, type: type.code }))}
                      >
                        {type.name}
                      </Button>
                    ))}
                  </div>
                  {selectedType ? (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Format actif: {getEditionNamingPatternLabel(selectedType.namingPattern)}
                    </p>
                  ) : null}
                </div>
              )}
              <div className="sm:col-span-2">
                <Label>Publication & archivage</Label>
                <div className="mt-1.5 rounded-xl border border-border bg-secondary/20 px-4 py-3 text-sm text-muted-foreground">
                  La publication est validee automatiquement a l'enregistrement. L'edition passe en archive si sa date est anterieure au seuil systeme (<span className="font-semibold text-foreground">{settings.archiveBeforeDate || "non configure"}</span>).
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Le nombre de pages est detecte automatiquement par le systeme et n'est plus saisi manuellement.
                </p>
              </div>
            </div>
            <div>
              <Label>Resume</Label>
              <Textarea value={form.summary} onChange={(event) => setForm((value) => ({ ...value, summary: event.target.value }))} className="mt-1.5 min-h-24 resize-none" />
            </div>
            <div className="space-y-3">
              <Label>PDF de l'edition</Label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-secondary/15 px-4 py-3 text-sm text-muted-foreground hover:border-ct-green/40 hover:bg-secondary/25">
                <FileUp className="h-4 w-4" />
                <span>{form.pdfName ? `PDF selectionne: ${form.pdfName}` : "Importer le PDF"}</span>
                <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} />
              </label>
              <p className="text-xs text-muted-foreground">
                Apres import du PDF, la Une est generee automatiquement. Vous pouvez ensuite enregistrer l'edition.
              </p>
              <div className="inline-flex overflow-hidden rounded-xl border border-border">
                <img src={form.cover} alt="Une generee" className="h-28 w-20 object-cover" />
              </div>
            </div>
            <div className="flex gap-3">
              <Button className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light" onClick={saveEdition}>
                {form.id ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {form.id ? "Enregistrer" : "Creer l'edition"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setForm(createNewEditionForm());
                  setShowForm(false);
                }}
              >
                Annuler
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={editionToDeleteId !== null} onOpenChange={(open) => !open && closeDeleteDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suppression verrouillee</DialogTitle>
            <DialogDescription>
              La suppression d'une edition est reservee au Super Admin. Saisissez le mot de passe pour confirmer
              {editionToDelete ? ` la suppression de ${editionToDelete.title}.` : "."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="super-admin-delete-password">Mot de passe Super Admin</Label>
            <Input
              id="super-admin-delete-password"
              type="password"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
              placeholder="Saisissez le mot de passe"
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDeleteDialog}>
              Annuler
            </Button>
            <Button className="bg-red-600 text-white hover:bg-red-700" onClick={confirmDeleteEdition}>
              Confirmer la suppression
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border/60">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Couverture</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Titre</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Type</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Date</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Statut</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Vues</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((edition) => (
                    <tr key={edition.id} className="transition-colors hover:bg-secondary/30">
                      <td className="px-5 py-3">
                        <img src={edition.cover} alt="" className="h-14 w-10 rounded object-cover" />
                      </td>
                      <td className="px-5 py-3">
                        <div className="font-semibold text-foreground">{edition.title}</div>
                        {edition.summary && (
                          <div className="max-w-[240px] truncate text-xs text-muted-foreground">{edition.summary}</div>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded bg-ct-green/10 px-2 py-1 text-xs font-semibold text-ct-green">
                          {edition.typeLabel}
                        </span>
                      </td>
                      <td className="flex items-center gap-1.5 px-5 py-3 text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5" />
                        {edition.date}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getStatusColor(edition.status)}`}>
                          {edition.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{edition.views}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-ct-green"
                            onClick={() => setReadingEdition(edition.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-blue-600"
                            onClick={() => {
                              setForm({
                                id: edition.id,
                                title: edition.title,
                                date: edition.date,
                                type: edition.type,
                                summary: edition.summary || "",
                                cover: edition.cover,
                                pdfName: "",
                              });
                              setShowForm(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                            onClick={() => openDeleteDialog(edition.id)}
                            disabled={!isSuperAdmin}
                            title={isSuperAdmin ? "Supprimer l'edition" : "Suppression reservee au Super Admin"}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>

                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
