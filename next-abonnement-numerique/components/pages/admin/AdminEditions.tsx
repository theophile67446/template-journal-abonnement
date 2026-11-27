"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import type { PageViewport } from "pdfjs-dist/types/src/display/display_utils";
import { getCachedClientIp } from "@/lib/client-ip";
import { updateBrowserFallback } from "@/lib/browser-fallback";
import {
  Lock,
  Archive,
  Calendar as CalendarIcon,
  Eye,
  FileUp,
  MoreVertical,
  Pencil,
  Plus,
  Save,
  Search,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { pdfjs } from "react-pdf";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { useApp } from "@/contexts/AppContext";
import { uploadDataUrl, uploadFile } from "@/lib/api";
import { cn } from "@/lib/utils";
import { PDFJS_CLIENT_OPTIONS, configurePdfjsClient } from "@/lib/pdfjs-client";
import {
  ASSETS,
  type Edition,
  type EditionReaderPage,
  generateEditionTitle,
  getAutomaticEditionPages,
  getEditionPublicationStatus,
  getEditionTypeShortLabel,
  formatFrDate,
  formatDateTime,
  parseFrDate,
  getStatusColor,
} from "@/lib/data";

type EditionForm = {
  id: string;
  title: string;
  date: string;
  type: string;
  summary: string;
  cover: string;
  pdfName: string;
  pdfUrl: string;
  processingStatus: Edition["processingStatus"];
  processingError: string;
  status: Edition["status"];
};

const EMPTY_FORM: EditionForm = {
  id: "",
  title: "",
  date: "",
  type: "CT",
  summary: "",
  cover: "",
  pdfName: "",
  pdfUrl: "",
  processingStatus: "missing",
  processingError: "",
  status: "published",
};

configurePdfjsClient();

const LEGACY_PDF_WORKER_SRC = new URL(
  "pdfjs-dist/legacy/build/pdf.worker.mjs",
  import.meta.url
).toString();

const PDFJS_COMPAT_OPTIONS = PDFJS_CLIENT_OPTIONS;

const COVER_TARGET_WIDTH = 1200;

type LegacyPdfjsModule = {
  getDocument: typeof pdfjs.getDocument;
  GlobalWorkerOptions: {
    workerSrc: string;
  };
};

type PdfCoverPage = {
  getViewport: (options: { scale: number }) => PageViewport;
};

async function getLegacyPdfjs(): Promise<LegacyPdfjsModule> {
  const legacyPdfjs = (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as LegacyPdfjsModule;
  legacyPdfjs.GlobalWorkerOptions.workerSrc ||= LEGACY_PDF_WORKER_SRC;
  return legacyPdfjs;
}

function getViewportCanvas(page: PdfCoverPage) {
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = Math.max(1, COVER_TARGET_WIDTH / Math.max(baseViewport.width, 1));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Impossible de preparer le rendu de la premiere page.");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);

  return { canvas, context, viewport };
}

async function extractFirstPdfPageAsCoverViaCanvas(file: File): Promise<string> {
  const legacyPdfjs = await getLegacyPdfjs();
  const buffer = await file.arrayBuffer();
  const loadingTask = legacyPdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    ...PDFJS_COMPAT_OPTIONS,
  });

  const pdfDocument = await loadingTask.promise;

  try {
    const firstPage = await pdfDocument.getPage(1);
    const { canvas, context, viewport } = getViewportCanvas(firstPage);

    await firstPage.render({
      canvas,
      canvasContext: context,
      viewport,
      intent: "display",
    }).promise;

    return canvas.toDataURL("image/jpeg", 0.9);
  } finally {
    await pdfDocument.destroy();
  }
}

async function extractFirstPdfPageAsCover(file: File): Promise<string> {
  return extractFirstPdfPageAsCoverViaCanvas(file);
}

function normalizePdfPageText(items: Array<{ str?: string; transform?: number[]; hasEOL?: boolean }>): EditionReaderPage["paragraphs"] {
  const lines: string[] = [];
  let currentLine = "";
  let currentY: number | null = null;

  for (const item of items) {
    const value = item.str?.replace(/\s+/g, " ").trim();
    if (!value) {
      continue;
    }

    const nextY = Array.isArray(item.transform) ? item.transform[5] ?? null : null;
    const lineBreak =
      currentLine.length > 0 &&
      ((typeof nextY === "number" && typeof currentY === "number" && Math.abs(nextY - currentY) > 4) ||
        item.hasEOL === true);

    if (lineBreak) {
      lines.push(currentLine.trim());
      currentLine = value;
    } else {
      currentLine = currentLine ? `${currentLine} ${value}` : value;
    }

    currentY = typeof nextY === "number" ? nextY : currentY;

    if (item.hasEOL && currentLine) {
      lines.push(currentLine.trim());
      currentLine = "";
      currentY = null;
    }
  }

  if (currentLine) {
    lines.push(currentLine.trim());
  }

  const paragraphs: string[] = [];
  let paragraph = "";

  for (const line of lines) {
    const normalizedLine = line.trim();
    if (!normalizedLine) {
      continue;
    }

    paragraph = paragraph ? `${paragraph} ${normalizedLine}` : normalizedLine;
    if (/[.!?;:]$/.test(normalizedLine) || paragraph.length >= 420) {
      paragraphs.push(paragraph);
      paragraph = "";
    }
  }

  if (paragraph) {
    paragraphs.push(paragraph);
  }

  return paragraphs.length > 0 ? paragraphs : lines.filter(Boolean);
}

async function extractPdfReaderPages(file: File): Promise<{ readerPages: EditionReaderPage[]; pageCount: number }> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    ...PDFJS_COMPAT_OPTIONS,
  });

  const pdfDocument = await loadingTask.promise;

  try {
    const pageCount = pdfDocument.numPages || 0;
    const readerPages: EditionReaderPage[] = [];

    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
      const page = await pdfDocument.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const paragraphs = normalizePdfPageText(
        textContent.items as Array<{ str?: string; transform?: number[]; hasEOL?: boolean }>
      );

      readerPages.push({
        pageNumber,
        text: paragraphs.join("\n\n"),
        paragraphs,
      });
    }

    return { readerPages, pageCount };
  } finally {
    await pdfDocument.destroy();
  }
}

export default function AdminEditions({ typeCode, trashMode }: { typeCode?: string; trashMode?: boolean }) {
  const {
    editions,
    editionTypes,
    adminEditionTypeFilter,
    setAdminEditionTypeFilter,
    settings,
    currentAdmin,
    persistEntity,
    refreshData,
    setReadingEdition,
  } = useApp();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<EditionForm>(EMPTY_FORM);
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStepLabel, setUploadStepLabel] = useState("");
  const [editionToDeleteId, setEditionToDeleteId] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState("");
  // Archive confirm
  const [editionToArchiveId, setEditionToArchiveId] = useState<string | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);

  const isSuperAdmin = currentAdmin?.role === "Super Admin";
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [isCancellingSave, setIsCancellingSave] = useState(false);
  const saveOperationController = useRef<AbortController | null>(null);

  const editionToDelete =
    editionToDeleteId === null
      ? null
      : editions.find((entry) => entry.id === editionToDeleteId) ?? null;

  const activeEditionTypes = editionTypes.filter((type) => type.active);
  const hasValidEditionType = activeEditionTypes.length > 0;
  const firstActiveEditionType = activeEditionTypes[0] ?? null;

  // Use URL typeCode if provided, otherwise fall back to sidebar filter
  const effectiveFilter = typeCode ?? adminEditionTypeFilter;

  // Sync sidebar filter state when navigating via URL
  useEffect(() => {
    if (typeCode && typeCode !== adminEditionTypeFilter) {
      setAdminEditionTypeFilter(typeCode);
    }
  }, [typeCode, adminEditionTypeFilter, setAdminEditionTypeFilter]);

  const filtered = useMemo(
    () =>
      editions
        .filter((edition) =>
          !edition.deletedAt &&
          (effectiveFilter === "all"
            ? edition.type === firstActiveEditionType?.code
            : edition.type === effectiveFilter) &&
          (edition.title ?? "").toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) => {
          const dateDiff = parseFrDate(b.date).getTime() - parseFrDate(a.date).getTime();
          if (dateDiff !== 0) return dateDiff;
          return b.id.localeCompare(a.id);
        }),
    [effectiveFilter, editions, firstActiveEditionType?.code, search]
  );



  const selectedEditionType =
    effectiveFilter === "all"
      ? firstActiveEditionType
      : editionTypes.find((type) => type.code === effectiveFilter) ?? firstActiveEditionType;
  const selectedType = activeEditionTypes.find((type) => type.code === form.type) ?? null;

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
      processingStatus: "missing",
    };
  }

  async function handlePdfUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (file.type !== "application/pdf") {
      toast.error("Veuillez importer un fichier PDF valide.");
      return;
    }

    setForm((previous) => ({
      ...previous,
      pdfName: file.name,
      processingStatus: "processing",
      processingError: "",
    }));
    setSelectedPdfFile(file);

    try {
      const generatedCover = await extractFirstPdfPageAsCover(file);
      setForm((previous) => ({
        ...previous,
        cover: generatedCover,
        processingStatus: "queued",
      }));
      toast.success("PDF importe. Une generee automatiquement.");
    } catch (error) {
      console.warn("[handlePdfUpload][cover-generation]", error);
      setForm((previous) => ({
        ...previous,
        processingStatus: "queued",
        processingError: "La generation automatique de la Une a echoue. Import poursuivi sans couverture.",
      }));
      toast.warning("PDF importe. Une indisponible pour ce fichier, import continue sans couverture.");
    }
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

      if (!previous.title.trim() || previous.title === previousGeneratedTitle || previous.id === "") {
        return { ...previous, title: generatedTitle };
      }

      return previous;
    });
  }, [editionTypes, form.date, form.type, selectedType]);

  function buildCoverUploadName() {
    const normalizedDate = (form.date || formatFrDate(new Date())).replace(/[^0-9]/g, "-");
    return `edition-cover-${form.type.toLowerCase()}-${normalizedDate}.jpg`;
  }

  function isAbortError(error: unknown) {
    return error instanceof Error && (error.name === "AbortError" || /abort|annul/i.test(error.message));
  }

  async function resolveUploadedAssets(signal?: AbortSignal) {
    let coverUrl = form.cover;
    let pdfFieldId: number | null = null;
    let pdfUrl = form.pdfUrl;
    let fileSize: number | undefined;
    let readerPages: EditionReaderPage[] | undefined;
    let pageCount: number | undefined;

    if (selectedPdfFile) {
      setUploadStepLabel("Upload du PDF...");
      setUploadProgress(20);
      const uploadedPdf = await uploadFile(selectedPdfFile, (ratio) => {
        const clamped = Math.max(0, Math.min(1, ratio));
        setUploadProgress(20 + Math.round(clamped * 60));
      }, signal);
      pdfFieldId = uploadedPdf.id;
      pdfUrl = uploadedPdf.url;
      fileSize = selectedPdfFile.size;

      setUploadStepLabel("Conversion lecture mobile...");
      setUploadProgress(78);
      const extractedReader = await extractPdfReaderPages(selectedPdfFile);
      readerPages = extractedReader.readerPages;
      pageCount = extractedReader.pageCount;

      if (form.cover.startsWith("data:")) {
        setUploadStepLabel("Upload de la Une...");
        const uploadedCover = await uploadDataUrl(form.cover, buildCoverUploadName(), undefined, signal);
        coverUrl = uploadedCover.url;
        setForm((previous) => ({ ...previous, cover: uploadedCover.url }));
      } else if (!coverUrl) {
        try {
          setUploadStepLabel("Generation de la Une...");
          const generatedCover = await extractFirstPdfPageAsCover(selectedPdfFile);
          setUploadStepLabel("Upload de la Une...");
          const uploadedCover = await uploadDataUrl(generatedCover, buildCoverUploadName(), undefined, signal);
          coverUrl = uploadedCover.url;
          setForm((previous) => ({ ...previous, cover: uploadedCover.url, processingError: "" }));
        } catch (error) {
          console.warn("[resolveUploadedAssets][cover-generation]", error);
          setForm((previous) => ({
            ...previous,
            processingError: "La Une n'a pas pu etre generee pour ce PDF. L'edition sera creee sans couverture.",
          }));
        }
      }

      setUploadProgress(90);
    } else if (form.cover.startsWith("data:")) {
      setUploadStepLabel("Upload de la Une...");
      setUploadProgress(90);
      const uploadedCover = await uploadDataUrl(form.cover, buildCoverUploadName(), undefined, signal);
      coverUrl = uploadedCover.url;
    }

    return {
      coverUrl,
      pdfFieldId,
      pdfUrl,
      fileSize,
      readerPages,
      pageCount,
    };
  }

  function getSelectedEditionDate() {
    const parsedDate = parseFrDate(form.date);
    return Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  }

  function updateFormDate(date: Date | undefined) {
    if (!date) {
      return;
    }

    setForm((value) => ({
      ...value,
      date: formatFrDate(date),
    }));
    setIsDatePickerOpen(false);
  }

  function editionHasPdf(edition: { pdfUrl?: string; processingStatus?: string }) {
    return Boolean(edition.pdfUrl?.trim()) || edition.processingStatus === "ready";
  }

  function renderReprocessAiMenuItem(_edition: (typeof editions)[number]) {
    // Traitement IA désactivé — conversion images gérée automatiquement à la publication
    return null;
  }

  async function saveEdition() {
    if (!hasValidEditionType) {
      toast.error("Creez d'abord un type d'edition actif avant d'ajouter une edition.");
      return;
    }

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

    const existing = editions.find((edition) => edition.id === form.id);
    if (existing?.deletedAt) {
      toast.error(
        "Cette édition est archivée. Modifiez son statut pour la republier avant de l'analyser."
      );
      return;
    }

    const hasPdfForEdition = Boolean(selectedPdfFile || form.pdfUrl || existing?.pdfUrl);
    if (!hasPdfForEdition) {
      toast.error("Veuillez d'abord importer le PDF de l'edition avant d'enregistrer.");
      return;
    }

    // Déclencher la conversion images dès qu'un PDF est présent (nouveau ou mise à jour)
    const shouldConvertImages = Boolean(selectedPdfFile) || Boolean(form.pdfUrl && !existing?.pdfUrl);

    const controller = new AbortController();
    saveOperationController.current = controller;
    setIsCancellingSave(false);

    try {
      setIsSaving(true);
      setUploadStepLabel("Preparation...");
      setUploadProgress(5);
      const { coverUrl, pdfFieldId, pdfUrl, fileSize, readerPages, pageCount } = await resolveUploadedAssets(controller.signal);
      if (controller.signal.aborted) {
        throw new Error("Operation annulée.");
      }
      setUploadStepLabel("Enregistrement de l'edition...");
      setUploadProgress(94);
      const resolvedPageCount =
        (pageCount ?? existing?.pages) || getAutomaticEditionPages(form.type);
      const editionPayload: Record<string, unknown> = {
        title: form.title.trim(),
        date: form.date,
        type: form.type,
        typeLabel: type.code,
        status: form.status,
        cover: coverUrl,
        views: existing?.views || 0,
        summary: form.summary.trim(),
        pages: resolvedPageCount,
        pageCount: resolvedPageCount,
        processingStatus: "ready",
        processingError: "",
        pdfUrl: pdfUrl || existing?.pdfUrl || "",
        fileSize: fileSize ?? existing?.fileSize,
        readerPages: readerPages,
      };

      if (pdfFieldId) {
        editionPayload.pdfFile = pdfFieldId;
      }

      const savedEdition = form.id
        ? await persistEntity("editions", "update", editionPayload, form.id, { signal: controller.signal })
        : await persistEntity("editions", "create", editionPayload, undefined, { signal: controller.signal });
      if (controller.signal.aborted) {
        throw new Error("Operation annulée.");
      }

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Editeur"})`,
        action: form.id ? "Mise a jour edition" : "Creation edition",
        target: editionPayload.title,
        date: formatDateTime(new Date()),
        ip: clientIp,
      }, undefined, { signal: controller.signal });
      if (controller.signal.aborted) {
        throw new Error("Operation annulée.");
      }

      // Conversion PDF → images (fire-and-forget : démarre immédiatement, ne bloque pas l'UI)
      if (savedEdition?.id && shouldConvertImages && !/^fallback-|^local-/.test(savedEdition.id)) {
        setUploadStepLabel("Conversion en images...");
        setUploadProgress(97);
        fetch(`/api/admin/editions/${savedEdition.id}/convert`, { method: "POST" })
          .then((res) => res.json())
          .then((payload) => console.info("[conversion] terminée:", payload))
          .catch((err) => console.warn("[conversion] erreur:", err));
      }

      await refreshData();
      if (controller.signal.aborted) {
        throw new Error("Operation annulée.");
      }
      setUploadProgress(100);
      if (!hasPdfForEdition) {
        setUploadStepLabel("Termine");
      }
      setForm(createNewEditionForm());
      setSelectedPdfFile(null);
      setShowForm(false);
      toast.success(form.id ? "Edition mise a jour." : "Edition creee.");
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error)) {
        toast.info("Operation annulee.");
        return;
      }
      console.error("[saveEdition]", error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de la sauvegarde.");
    } finally {
      if (saveOperationController.current === controller) {
        saveOperationController.current = null;
      }
      setIsSaving(false);
      setIsCancellingSave(false);
      setUploadStepLabel("");
      setUploadProgress(0);
    }
  }

  function cancelSaveEdition() {
    const controller = saveOperationController.current;
    if (!controller || !isSaving) {
      return;
    }

    setIsCancellingSave(true);
    setUploadStepLabel("Annulation...");
    controller.abort();
  }

  // ── Archiver ──────────────────────────────────────────────────────────────
  async function archiveEdition(editionId: string) {
    const edition = editions.find((e) => e.id === editionId);
    if (!edition) return;
    setIsArchiving(true);
    try {
      const res = await fetch(`/api/admin/editions/${encodeURIComponent(editionId)}/archive`, { method: "POST" });
      const body = await res.json().catch(() => null) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !body?.ok) throw new Error(body?.error || "Erreur lors de l'archivage.");
      // Mise à jour locale
      updateBrowserFallback<Edition>("ct.editions.fallback", editionId, { status: "archived" });
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Editeur"})`,
        action: "Archivage edition",
        target: edition.title,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      await refreshData();
      toast.success("Édition archivée. Elle n'est plus visible par les abonnés.");
    } catch (error) {
      console.error("[archiveEdition]", error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'archivage.");
    } finally {
      setIsArchiving(false);
      setEditionToArchiveId(null);
    }
  }

  // ── Suppression définitive ────────────────────────────────────────────────
  async function permanentDeleteEdition(editionId: string, adminPassword: string) {
    if (!isSuperAdmin) {
      toast.error("Seul le Super Admin peut supprimer définitivement une édition.");
      return;
    }
    const edition = editions.find((e) => e.id === editionId);
    if (!edition) return;
    try {
      const res = await fetch(
        `/api/admin/editions/${encodeURIComponent(editionId)}/permanent-delete`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ adminPassword }),
        }
      );
      const body = await res.json().catch(() => null) as { ok?: boolean; error?: string; warnings?: string[] } | null;
      if (!res.ok || !body?.ok) throw new Error(body?.error || "Erreur lors de la suppression.");
      if (body.warnings?.length) console.warn("[delete]", body.warnings);
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Editeur"})`,
        action: "Suppression définitive edition",
        target: edition.title,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      await refreshData();
      toast.success("Édition supprimée définitivement (images R2 + base de données).");
    } catch (error) {
      console.error("[permanentDeleteEdition]", error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de la suppression définitive.");
      throw error;
    }
  }

  function openDeleteDialog(editionId: string) {
    if (!isSuperAdmin) {
      toast.error("Seul le Super Admin peut supprimer définitivement une édition.");
      return;
    }
    setEditionToDeleteId(editionId);
    setDeletePassword("");
  }

  function closeDeleteDialog() {
    setEditionToDeleteId(null);
    setDeletePassword("");
    setIsDeleting(false);
  }

  async function confirmDeleteEdition() {
    if (!editionToDelete || !currentAdmin) return;
    if (!deletePassword.trim()) {
      toast.error("Veuillez saisir votre mot de passe.");
      return;
    }
    setIsDeleting(true);
    try {
      await permanentDeleteEdition(editionToDelete.id, deletePassword);
      closeDeleteDialog();
    } catch {
      // error already toasted in permanentDeleteEdition
    } finally {
      setIsDeleting(false);
    }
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
              autoComplete="off"
            />
          </div>
          <div className="flex gap-2">
            <Button
              className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light"
              disabled={!hasValidEditionType}
              onClick={() => {
                if (!hasValidEditionType) {
                  toast.error("Creez d'abord un type d'edition actif avant d'ajouter une edition.");
                  return;
                }
                setForm(createNewEditionForm());
                setShowForm((value) => !value);
              }}
              title={
                hasValidEditionType
                  ? "Ajouter une nouvelle edition"
                  : "Creez d'abord un type d'edition actif"
              }
            >
              {hasValidEditionType ? <Plus className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              Nouvelle edition
            </Button>
          </div>
        </div>

      {!hasValidEditionType ? (
        <Card className="border-amber-200 bg-amber-50/80">
          <CardContent className="flex items-start gap-3 p-5">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-amber-900">
                Ajout d'edition verrouille
              </p>
              <p className="text-sm text-amber-800">
                Creez d'abord un type d'edition actif dans "Types d'editions" avant d'enregistrer une nouvelle edition.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {showForm && (
        <Card className="border-border/60">
          <CardContent className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Titre</Label>
                <Input value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} className="mt-1.5" />
              </div>
              <div>
                <Label>Date de publication</Label>
                <Popover open={isDatePickerOpen} onOpenChange={setIsDatePickerOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className={cn(
                        "mt-1.5 w-full justify-start gap-2 text-left font-normal",
                        !form.date && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                      <span>{form.date || "Choisir une date"}</span>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={getSelectedEditionDate()}
                      onSelect={updateFormDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="flex items-end pb-1">
                <div className="flex items-center space-x-2 rounded-lg border border-border bg-secondary/10 px-3 py-2.5">
                  <Switch
                    id="edition-status-toggle"
                    checked={form.status === "published" || form.status === "archived"}
                    onCheckedChange={(checked) =>
                      setForm((prev) => ({
                        ...prev,
                        status: checked ? "published" : "draft",
                      }))
                    }
                  />
                  <Label htmlFor="edition-status-toggle" className="cursor-pointer font-semibold">
                    {form.status === "published" || form.status === "archived" ? "Publiée" : "Brouillon"}
                  </Label>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <Label>PDF de l'edition</Label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-secondary/15 px-4 py-3 text-sm text-muted-foreground hover:border-ct-green/40 hover:bg-secondary/25">
                <FileUp className="h-4 w-4" />
                <span>{form.pdfName ? `PDF selectionne: ${form.pdfName}` : "Importer le PDF"}</span>
                <input type="file" accept="application/pdf" className="hidden" onChange={handlePdfUpload} />
              </label>
              <p className="text-xs text-muted-foreground">
                La Une est generee automatiquement quand possible, sans bloquer l'import.
              </p>
              {form.cover ? (
                <div className="max-w-[220px] rounded-lg border border-border bg-white p-2">
                  <p className="mb-2 text-[11px] font-medium text-muted-foreground">Apercu de couverture</p>
                  <img
                    src={form.cover}
                    alt="Apercu couverture PDF"
                    className="h-auto w-full rounded object-cover"
                  />
                </div>
              ) : null}
              {form.processingError ? (
                <p className="text-xs text-amber-700">{form.processingError}</p>
              ) : null}
              {isSaving && (
                <div className="space-y-1.5 rounded-xl border border-border bg-secondary/15 p-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{uploadStepLabel || "Upload en cours..."}</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <Progress
                    value={uploadProgress}
                    className="h-2 bg-ct-green/15 [&_[data-slot=progress-indicator]]:bg-ct-green"
                  />
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <Button className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light" onClick={saveEdition} disabled={isSaving}>
                {form.id ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {isSaving ? "Traitement..." : form.id ? "Enregistrer" : "Creer l'edition"}
              </Button>
              <Button
                variant="outline"
                disabled={isSaving && isCancellingSave}
                onClick={() => {
                  if (isSaving) {
                    cancelSaveEdition();
                    return;
                  }
                  setForm(createNewEditionForm());
                  setSelectedPdfFile(null);
                  setShowForm(false);
                }}
              >
                {isSaving ? (isCancellingSave ? "Annulation..." : "Annuler l'opération") : "Annuler"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Dialog Archiver ───────────────────────────────────────────────── */}
      <Dialog open={editionToArchiveId !== null} onOpenChange={(open) => { if (!open) setEditionToArchiveId(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Archive className="h-5 w-5 text-amber-500" />
              Archiver l&apos;édition
            </DialogTitle>
            <DialogDescription>
              {(() => {
                const ed = editions.find((e) => e.id === editionToArchiveId);
                return ed
                  ? `« ${ed.title} » sera masquée des abonnés mais restera en base de données. Vous pourrez la republier en modifiant son statut.`
                  : "L'édition sera masquée des abonnés mais restera en base de données.";
              })()}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditionToArchiveId(null)} disabled={isArchiving}>
              Annuler
            </Button>
            <Button
              className="bg-amber-500 text-white hover:bg-amber-600"
              onClick={() => editionToArchiveId && archiveEdition(editionToArchiveId)}
              disabled={isArchiving}
            >
              {isArchiving ? "Archivage…" : "Archiver"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog Suppression définitive ─────────────────────────────────── */}
      <Dialog open={editionToDeleteId !== null} onOpenChange={(open) => !open && closeDeleteDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" />
              Suppression définitive
            </DialogTitle>
            <DialogDescription>
              {editionToDelete
                ? `Cette action est irréversible. L'édition « ${editionToDelete.title} » sera supprimée de la base de données, ses images R2 et son PDF seront également effacés.`
                : "Cette action est irréversible."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="delete-password">Mot de passe Super Admin</Label>
            <Input
              id="delete-password"
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Confirmer avec votre mot de passe"
              autoComplete="new-password"
              onKeyDown={(e) => e.key === "Enter" && confirmDeleteEdition()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDeleteDialog} disabled={isDeleting}>
              Annuler
            </Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={confirmDeleteEdition}
              disabled={isDeleting || !deletePassword.trim()}
            >
              {isDeleting ? "Suppression…" : "Supprimer définitivement"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border/60">
          <CardContent className="p-0">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-muted-foreground">
                <p className="text-sm">Aucune edition trouvee.</p>
              </div>
            ) : (
              <>
                {/* ── Mobile / tablet: card list ── */}
                <div className="md:hidden">
                  <ul className="divide-y divide-border">
                    {filtered.map((edition) => {
                      const openEdit = () => {
                        setForm({
                          id: edition.id,
                          title: edition.title,
                          date: edition.date,
                          type: edition.type,
                          summary: edition.summary || "",
                          cover: edition.cover || "",
                          pdfName: "",
                          pdfUrl: edition.pdfUrl || "",
                          processingStatus: edition.processingStatus || "missing",
                          processingError: edition.processingError || "",
                          status: edition.status || "published",
                        });
                        setShowForm(true);
                      };
                      return (
                        <li
                          key={edition.id}
                          className="flex gap-3 px-4 py-4"
                        >
                          <img
                            src={edition.cover || ASSETS.ctCover1}
                            alt=""
                            className="h-20 w-14 shrink-0 rounded object-cover"
                          />
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-semibold text-foreground">
                                  {edition.title}
                                </div>
                                {edition.summary && (
                                  <div className="truncate text-xs text-muted-foreground">
                                    {edition.summary}
                                  </div>
                                )}
                              </div>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 shrink-0 p-0 text-muted-foreground"
                                  >
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-52">
                                  <DropdownMenuItem onClick={() => setReadingEdition(edition.id)}>
                                    <Eye className="h-4 w-4" />
                                    Lire l&apos;édition
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={openEdit}>
                                    <Pencil className="h-4 w-4" />
                                    Modifier
                                  </DropdownMenuItem>
                                  {renderReprocessAiMenuItem(edition)}
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => setEditionToArchiveId(edition.id)}
                                  >
                                    <Archive className="h-4 w-4" />
                                    Archiver
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => openDeleteDialog(edition.id)}
                                    disabled={!isSuperAdmin}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Supprimer définitivement
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-ct-green/10 px-2 py-0.5 text-[10px] font-semibold text-ct-green">
                                {getEditionTypeShortLabel(edition.typeLabel)}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusColor(edition.status)}`}
                              >
                                {edition.status === "published"
                                  ? "Publiée"
                                  : edition.status === "draft"
                                    ? "Brouillon"
                                    : "Archivée"}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <CalendarIcon className="h-3 w-3" />
                                {edition.date}
                              </span>
                              <span>{edition.views} vues</span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* ── Desktop: full table ── */}
                <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-secondary/50">
                      <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Couverture</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Titre</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Type</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Date</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Statut</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Vues</th>
                      <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((edition) => {
                      return (
                        <tr key={edition.id} className="transition-colors hover:bg-secondary/30">
                          <td className="px-5 py-3">
                            <img src={edition.cover || ASSETS.ctCover1} alt="" className="h-14 w-10 rounded object-cover" />
                          </td>
                          <td className="px-5 py-3">
                            <div className="font-semibold text-foreground">{edition.title}</div>
                            {edition.summary && (
                              <div className="max-w-[240px] truncate text-xs text-muted-foreground">{edition.summary}</div>
                            )}
                          </td>
                          <td className="px-5 py-3">
                            <span className="rounded bg-ct-green/10 px-2 py-1 text-xs font-semibold text-ct-green">
                              {getEditionTypeShortLabel(edition.typeLabel)}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-muted-foreground">
                            <div className="flex items-center gap-1.5">
                              <CalendarIcon className="h-3.5 w-3.5" />
                              {edition.date}
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getStatusColor(edition.status)}`}>
                              {edition.status === "published" ? "Publiée" : edition.status === "draft" ? "Brouillon" : "Archivée"}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-muted-foreground">{edition.views}</td>
                          <td className="px-5 py-3 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuItem onClick={() => setReadingEdition(edition.id)}>
                                  <Eye className="h-4 w-4" />
                                  Lire l&apos;édition
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setForm({
                                      id: edition.id,
                                      title: edition.title,
                                      date: edition.date,
                                      type: edition.type,
                                      summary: edition.summary || "",
                                      cover: edition.cover || "",
                                      pdfName: "",
                                      pdfUrl: edition.pdfUrl || "",
                                      processingStatus: edition.processingStatus || "missing",
                                      processingError: edition.processingError || "",
                                      status: edition.status || "published",
                                    });
                                    setShowForm(true);
                                  }}
                                >
                                  <Pencil className="h-4 w-4" />
                                  Modifier
                                </DropdownMenuItem>
                                {renderReprocessAiMenuItem(edition)}
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => setEditionToArchiveId(edition.id)}
                                >
                                  <Archive className="h-4 w-4" />
                                  Archiver
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() => openDeleteDialog(edition.id)}
                                  disabled={!isSuperAdmin}
                                >
                                  <Trash2 className="h-4 w-4" />
                                  Supprimer définitivement
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
