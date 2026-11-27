"use client";

import { useMemo, useState, type ClipboardEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import * as XLSX from "xlsx";
import { getCachedClientIp } from "@/lib/client-ip";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Circle,
  Copy,
  FileUp,
  Loader2,
  Plus,
  X,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import OrganizationCombobox from "@/components/admin/OrganizationCombobox";
import {
  INSTITUTIONAL_ORG_FIELD_HINT,
  INSTITUTIONAL_ORG_FIELD_LABEL,
  isInstitutionalSubscriberCategory,
  PERSONAL_EMPLOYER_FIELD_HINT,
  PERSONAL_EMPLOYER_FIELD_LABEL,
  PERSONAL_EMPLOYER_FIELD_PLACEHOLDER,
} from "@/lib/organization";
import { useApp } from "@/contexts/AppContext";
import { sendWelcomeEmailRequest } from "@/lib/welcome-email";
import {
  addMonthsToDate,
  formatDateTime,
  formatFrDate,
  getCategoryLabel,
  getNextInvoiceId,
  resolveSubscriptionStatus,
  type SubscriberStatus,
  type SubscriptionStatus,
} from "@/lib/data";

type SubscriberFormData = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  organizationId: string | null;
  category: string;
  status: SubscriberStatus;
  isActive: boolean;
  notificationChannel: "email" | "whatsapp";
};

type BulkRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  category: string;
  offerId: string;
  startDate: string;
  notificationChannel?: "email" | "whatsapp";
};

type CreationMode = "single" | "import";

type ImportRow = {
  name: string;
  email: string;
  phone?: string;
  category?: string;
  company?: string;
  notificationChannel?: "email" | "whatsapp";
};

const EMPTY_FORM: SubscriberFormData = {
  id: "",
  name: "",
  email: "",
  phone: "",
  company: "",
  organizationId: null,
    category: "personnel",
    status: "actif",
    isActive: true,
    notificationChannel: "email",
  };

const CATEGORY_OPTIONS = [
  "personnel",
  "institution",
  "entreprise",
  "organisation_internationale",
  "diaspora",
  "VIP",
] as const;

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function createBulkRow(company = ""): BulkRow {
  return {
    id: Math.random().toString(36).slice(2),
    name: "",
    email: "",
    phone: "",
    company,
    category: "personnel",
    offerId: "",
    startDate: todayIso(),
  };
}

function createInitialBulkRows(): BulkRow[] {
  return [createBulkRow(), createBulkRow(), createBulkRow()];
}

function generateDefaultPassword() {
  return String(Math.floor(10000 + Math.random() * 90000));
}

function normalizeBulkCategory(value: string): string {
  const normalized = value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (normalized === "vip") return "VIP";
  if (["company", "societe", "société", "enterprise", "entreprises"].includes(normalized)) {
    return "entreprise";
  }
  if (["organisation internationale", "organisationinternationale", "orgint", "ong"].includes(normalized)) {
    return "organisation_internationale";
  }
  const match = CATEGORY_OPTIONS.find((o) => o.toLowerCase() === normalized);
  return match ?? (normalized.replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "personnel");
}

function normalizePhone(value: string | undefined) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  const onlyDigits = digits.replace(/[^\d]/g, "");
  if (onlyDigits.length === 9 && onlyDigits.startsWith("6")) return `+237${onlyDigits}`;
  if (onlyDigits.length === 12 && onlyDigits.startsWith("237")) return `+${onlyDigits}`;
  return raw;
}

interface AdminSubscriberFormProps {
  subscriberId?: string;
}

export default function AdminSubscriberForm({ subscriberId }: AdminSubscriberFormProps) {
  const router = useRouter();
  const {
    subscribers,
    subscriptions,
    offers,
    invoices,
    settings,
    currentAdmin,
    persistEntity,
    refreshData,
  } = useApp();

  const categoryOptions = settings.subscriberCategories?.length
    ? settings.subscriberCategories
    : CATEGORY_OPTIONS.map((value) => ({ value, label: getCategoryLabel(value) }));
  const activeOffers = offers.filter((offer) => offer.active !== false);

  const existing = subscriberId
    ? subscribers.find((s) => s.id === subscriberId)
    : null;

  const [form, setForm] = useState<SubscriberFormData>(() => {
    if (existing) {
      return {
        id: existing.id,
        name: existing.name,
        email: existing.email,
        phone: existing.phone,
        company: existing.company ?? "",
        organizationId: existing.organizationId ?? null,
        category: existing.category,
        status: existing.status,
        isActive: existing.isActive,
        notificationChannel: (existing as any).newEditionNotificationChannel ?? "email",
      };
    }
    return { ...EMPTY_FORM };
  });

  const isEditing = !!form.id;
  const [creationMode, setCreationMode] = useState<CreationMode>("single");
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkRows, setBulkRows] = useState<BulkRow[]>(createInitialBulkRows());
  const [defaultPassword, setDefaultPassword] = useState(generateDefaultPassword);
  const [saving, setSaving] = useState(false);

  /* ---- single-mode subscription fields ---- */
  const [selectedOfferId, setSelectedOfferId] = useState("");
  const [customMonths, setCustomMonths] = useState("");
  const [singleStartDate, setSingleStartDate] = useState(todayIso());

  /* ---- bulk-mode shared subscription fields (fallback) ---- */
  const [bulkOfferId, setBulkOfferId] = useState("");
  const [bulkCustomMonths, setBulkCustomMonths] = useState("");
  const [bulkStartDate, setBulkStartDate] = useState(todayIso());
  const [bulkGlobalCompany, setBulkGlobalCompany] = useState("");

  const knownCompanies = useMemo(() => {
    const names = new Set<string>();
    for (const subscriber of subscribers) {
      const label = subscriber.company?.trim();
      if (label) names.add(label);
    }
    return [...names].sort((a, b) => a.localeCompare(b, "fr"));
  }, [subscribers]);

  /* ---- CSV import wizard (creation only) ---- */
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importParsedRows, setImportParsedRows] = useState<ImportRow[]>([]);
  const [importPreview, setImportPreview] = useState<{ source: string; rows: number; valid: number; duplicates: number; errors: number } | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importGlobalCategory, setImportGlobalCategory] = useState("entreprise");
  const [importUseFileCategory, setImportUseFileCategory] = useState(false);
  const [importGlobalCompany, setImportGlobalCompany] = useState("");
  const [importUseFileCompany, setImportUseFileCompany] = useState(true);
  const [importCreateSubscription, setImportCreateSubscription] = useState(false);
  const [importOfferId, setImportOfferId] = useState("");
  const [importCustomMonths, setImportCustomMonths] = useState("");
  const [importStartDate, setImportStartDate] = useState(todayIso());
  // Indices (within importParsedRows) of rows that the admin chose to exclude
  const [importDisabled, setImportDisabled] = useState<Set<number>>(new Set());
  // Final report shown above the card after the import completes
  const [importReport, setImportReport] = useState<
    | { kind: "success" | "warning" | "error"; created: number; duplicates: number; errors: number; sample: string; fileName: string }
    | null
  >(null);
  // Inline parse error displayed directly inside the import card
  const [importError, setImportError] = useState<{ message: string; headers?: string[]; fileName?: string } | null>(null);

  function mapImportRecords(records: string[][]): { rows: ImportRow[]; reason?: string; headers?: string[] } {
    const nonEmpty = records.filter((row) => row.some((cell) => String(cell ?? "").trim().length > 0));
    if (nonEmpty.length < 2) {
      return { rows: [], reason: "Aucune ligne de données détectée (au moins 1 en-tête + 1 ligne requis)." };
    }

    const norm = (s: string) =>
      String(s ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/gi, "")
        .trim()
        .toLowerCase();

    const headers = nonEmpty[0].map(norm);
    const rawHeaders = nonEmpty[0].map((cell) => String(cell ?? ""));
    const nameIdx = headers.findIndex((h) => ["nom", "name", "fullname", "nomcomplet", "noms", "prenomnom"].includes(h));
    const emailIdx = headers.findIndex((h) => ["email", "mail", "courriel", "adresseemail", "adressemail"].includes(h));
    const phoneIdx = headers.findIndex((h) => ["telephone", "phone", "tel", "mobile", "numero", "numerotelephone", "contact"].includes(h));
    const catIdx = headers.findIndex((h) => ["categorie", "category", "type", "profil"].includes(h));
    const companyIdx = headers.findIndex((h) => ["entreprise", "societe", "company", "organisation", "institution"].includes(h));
    const notifChannelIdx = headers.findIndex((h) =>
      ["canalnotification", "canal", "notificationchannel", "canaldenotification", "notification", "notifchannel", "channel"].includes(h)
    );

    if (emailIdx === -1) {
      return {
        rows: [],
        headers: rawHeaders,
        reason: "Le fichier ne contient pas de colonne « email ». En-têtes attendus : Nom, Email, Téléphone.",
      };
    }

    const parsed = nonEmpty
      .slice(1)
      .map((cols) => {
        const email = String(cols[emailIdx] ?? "").trim().toLowerCase();
        let name = nameIdx >= 0 ? String(cols[nameIdx] ?? "").trim() : "";
        if (!name && email.includes("@")) {
          name = email.split("@")[0].replace(/[._-]+/g, " ").trim();
        }
        const rawCategory = catIdx >= 0 ? String(cols[catIdx] ?? "").trim() : "";
        const rawNotifChannel = notifChannelIdx >= 0 ? String(cols[notifChannelIdx] ?? "").trim().toLowerCase() : "";

        return {
          name,
          email,
          phone: phoneIdx >= 0 ? normalizePhone(String(cols[phoneIdx] ?? "")) : "",
          category: rawCategory ? normalizeBulkCategory(rawCategory) : "",
          company: companyIdx >= 0 ? String(cols[companyIdx] ?? "").trim() : "",
          notificationChannel:
            rawNotifChannel && (rawNotifChannel === "whatsapp" || rawNotifChannel === "email")
              ? (rawNotifChannel as "email" | "whatsapp")
              : undefined,
        };
      })
      .filter((row) => row.email);

    if (parsed.length === 0) {
      return { rows: [], headers: rawHeaders, reason: "Aucune ligne avec un email valide." };
    }

    return { rows: parsed };
  }

  function parseCsvText(text: string): { rows: ImportRow[]; reason?: string; headers?: string[] } {
    // Strip UTF-8 BOM if present
    let clean = text.replace(/^\uFEFF/, "");
    if (!clean.trim()) return { rows: [], reason: "Fichier vide." };

    // ── Pre-pass: handle Excel "row-wrapped" CSVs where each whole line
    // is a single quoted field with internal quotes doubled (e.g.
    //   "Name;""email@x.com"";""+237...""\r\n)
    // We detect lines that start AND end with `"` and contain `""`, then
    // unwrap them into proper CSV.
    {
        const physicalLines = clean.split(/\r?\n/);
        let didUnwrap = false;
        const fixed = physicalLines.map((line) => {
            const t = line.trimEnd();
            if (
                t.length >= 4 &&
                t.startsWith('"') &&
                t.endsWith('"') &&
                t.includes('""')
            ) {
                didUnwrap = true;
                return t.slice(1, -1).replace(/""/g, '"');
            }
            return line;
        });
        if (didUnwrap) clean = fixed.join("\n");
    }

    // Detect delimiter on the header line
    const firstLine = clean.split(/\r?\n/).find(l => l.trim()) ?? "";
    const delim = firstLine.includes(";") ? ";" : firstLine.includes("\t") ? "\t" : ",";

    // Proper CSV parsing supporting quoted fields with embedded delimiters
    // and escaped quotes ("").
    const records: string[][] = [];
    let field = "";
    let row: string[] = [];
    let inQuotes = false;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delim) {
          row.push(field);
          field = "";
        } else if (ch === "\r") {
          // ignore, handled by \n
        } else if (ch === "\n") {
          row.push(field);
          field = "";
          records.push(row);
          row = [];
        } else {
          field += ch;
        }
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      records.push(row);
    }

    return mapImportRecords(records);
  }

  async function parseImportFile(file: File): Promise<{ rows: ImportRow[]; reason?: string; headers?: string[] }> {
    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) return { rows: [], reason: "Le fichier Excel ne contient aucune feuille." };
      const worksheet = workbook.Sheets[firstSheetName];
      const records = XLSX.utils.sheet_to_json<string[]>(worksheet, { header: 1, defval: "" });
      return mapImportRecords(records.map((row) => row.map((cell) => String(cell ?? ""))));
    }

    const text = await file.text();
    return parseCsvText(text);
  }

  async function handleImportFile(file: File) {
    setImportFile(file);
    setImportLoading(true);
    setImportReport(null);
    setImportError(null);
    setImportDisabled(new Set());
    try {
      const parseResult = await parseImportFile(file);
      const rows = parseResult.rows;
      if (rows.length === 0) {
        const reason = parseResult.reason ?? "Fichier invalide.";
        console.warn("[subscriber import] Parse failed", { reason, headers: parseResult.headers });
        setImportError({ message: reason, headers: parseResult.headers, fileName: file.name });
        setImportParsedRows([]);
        setImportPreview(null);
        setImportLoading(false);
        return;
      }
      setImportParsedRows(rows);
      const response = await fetch("/api/import/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows, globalCategory: importGlobalCategory, overrideCategory: importUseFileCategory }),
      });
      const result = await response.json();
      if (result.ok) {
        setImportPreview({
          source: file.name,
          rows: result.total,
          valid: result.valid,
          duplicates: result.duplicates,
          errors: result.errors,
        });
      } else {
        toast.error("Erreur lors de l'analyse du fichier.");
      }
    } catch (error) {
      console.error("[handleImportFile]", error);
      toast.error("Erreur de lecture du fichier.");
    }
    setImportLoading(false);
  }

  async function executeImport() {
    if (importParsedRows.length === 0) return;
    const rowsToSend = importParsedRows
      .filter((_, idx) => !importDisabled.has(idx))
      .map((row) => ({
        ...row,
        phone: normalizePhone(row.phone),
        category: importUseFileCategory && row.category ? normalizeBulkCategory(row.category) : importGlobalCategory,
        company:
          importUseFileCompany && row.company?.trim()
            ? row.company.trim()
            : importGlobalCompany.trim() || row.company?.trim() || "",
      }));
    if (rowsToSend.length === 0) {
      toast.warning("Toutes les lignes sont désactivées.");
      return;
    }
    const subscriptionPayload = buildImportSubscriptionPayload();
    if (importCreateSubscription && !subscriptionPayload) return;
    setImportLoading(true);
    setImportReport(null);
    try {
      const response = await fetch("/api/import/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: rowsToSend,
          globalCategory: importGlobalCategory,
          overrideCategory: importUseFileCategory,
          subscription: subscriptionPayload,
        }),
      });
      const result = await response.json();
      if (result.ok) {
        const errorList: Array<{ row: number; email: string; reason: string }> = Array.isArray(result.errors)
          ? result.errors
          : [];
        const clientIpImport = await getCachedClientIp();
        await persistEntity("activityLogs", "create", {
          actor: `Admin (${currentAdmin?.role || "Support"})`,
          action: "Import abonnes",
          target: `${result.created} cree(s), ${result.subscriptionsCreated ?? 0} abonnement(s), ${result.duplicates} doublon(s), ${errorList.length} erreur(s)`,
          date: formatDateTime(new Date()),
          ip: clientIpImport,
        });
        await refreshData();

        // Build the inline report shown above the card
        const sample = errorList
          .slice(0, 3)
          .map((e) => `Ligne ${e.row} (${e.email || "?"}) : ${e.reason}`)
          .join(" | ");
        const more = errorList.length > 3 ? ` (+${errorList.length - 3} autre(s))` : "";
        const sampleText = errorList.length > 0 ? sample + more : "";
        const created = Number(result.created) || 0;
        const duplicates = Number(result.duplicates) || 0;
        const errors = errorList.length;
        const kind: "success" | "warning" | "error" =
            created > 0 && errors === 0 ? "success"
            : created === 0 && errors > 0 ? "error"
            : "warning";

        setImportReport({
          kind,
          created,
          duplicates,
          errors,
          sample: sampleText,
          fileName: importFile?.name ?? "",
        });

        // Light toast notification (no redirect — user stays on page)
        if (created > 0 && errors === 0) {
          toast.success(`Import terminé : ${created} abonné(s) créé(s).`);
        } else if (errors > 0) {
          toast.error(`${errors} ligne(s) en erreur. Voir le résumé ci-dessus.`, { duration: 8000 });
        } else if (created === 0 && duplicates > 0) {
          toast.info(`${duplicates} doublon(s) ignoré(s).`);
        } else if (created === 0) {
          toast.warning("Aucun abonné créé.");
        }

        // Clear the working state but keep the report visible
        setImportFile(null);
        setImportParsedRows([]);
        setImportPreview(null);
        setImportDisabled(new Set());
      } else {
        const reason = result?.message || result?.error || "Erreur inconnue.";
        toast.error(`Erreur lors de l'import : ${reason}`, { duration: 10000 });
        console.error("[executeImport] response error:", result);
      }
    } catch (error) {
      console.error("[executeImport]", error);
      toast.error("Erreur serveur lors de l'import.");
    }
    setImportLoading(false);
  }

  function buildImportSubscriptionPayload() {
    if (!importCreateSubscription) return undefined;
    const isCustom = importOfferId === "custom";
    const offer = isCustom ? null : activeOffers.find((entry) => String(entry.id) === importOfferId);
    const durationMonths = isCustom ? parseInt(importCustomMonths, 10) : offer?.durationMonths;
    if (!durationMonths || durationMonths < 1) {
      toast.error("Choisissez une période d'abonnement commune valide.");
      return undefined;
    }
    if (!isCustom && !offer) {
      toast.error("Choisissez une offre d'abonnement commune.");
      return undefined;
    }

    return {
      offerId: isCustom ? "custom" : String(offer!.id),
      offer: isCustom ? `${durationMonths} mois` : offer!.duration,
      durationMonths,
      amount: isCustom ? "-" : offer!.price,
      startDate: formatFrDate(new Date(importStartDate)),
      paymentMethod: "Manuel",
    };
  }

  const validBulkCount = bulkRows.filter(
    (row) => row.name.trim() && row.email.trim() && row.phone.trim()
  ).length;

  function setBulkField(index: number, field: keyof Omit<BulkRow, "id">, value: string) {
    setBulkRows((prev) =>
      prev.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row
      )
    );
  }

  function addBulkRow() {
    setBulkRows((prev) => [...prev, createBulkRow(bulkGlobalCompany)]);
  }

  function removeBulkRow(index: number) {
    setBulkRows((prev) => prev.filter((_row, rowIndex) => rowIndex !== index));
  }

  function handleBulkPaste(event: ClipboardEvent<HTMLInputElement>, startRowIndex: number) {
    const text = event.clipboardData.getData("text");
    if (!text.includes("\t") && !text.includes("\n")) return;
    event.preventDefault();
    const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
    setBulkRows((prev) => {
      const next = [...prev];
      lines.forEach((line, lineIndex) => {
        const columns = line.split("\t");
        const targetIndex = startRowIndex + lineIndex;
        while (targetIndex >= next.length) next.push(createBulkRow());
        const current = next[targetIndex];
        next[targetIndex] = {
          ...current,
          name: columns[0]?.trim() ?? current.name,
          email: columns[1]?.trim() ?? current.email,
          phone: columns[2] !== undefined ? normalizePhone(columns[2]) : current.phone,
          company: columns[3]?.trim() ?? current.company,
          category: columns[4] !== undefined ? normalizeBulkCategory(columns[4]) : current.category,
          notificationChannel:
            columns[5] !== undefined
              ? String(columns[5] ?? "").trim().toLowerCase() === "whatsapp"
                ? "whatsapp"
                : "email"
              : current.notificationChannel,
        };
      });
      return next;
    });
  }

  async function saveSubscriber() {
    if (saving) return;

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      toast.error("Le nom, l'e-mail et le telephone sont obligatoires.");
      return;
    }

    const emailAlreadyUsed = subscribers.some(
      (s) => s.id !== form.id && (s.email ?? "").toLowerCase() === form.email.trim().toLowerCase()
    );
    if (emailAlreadyUsed) {
      toast.error("Cette adresse e-mail est deja utilisee.");
      return;
    }

    if (!isEditing && !/^\d{5}$/.test(defaultPassword.trim())) {
      toast.error("Le mot de passe par defaut doit contenir exactement 5 chiffres.");
      return;
    }

    let endDate = existing?.expiry || "";
    let subscriptionStatus: SubscriptionStatus = (existing?.status as SubscriptionStatus) || "actif";
    let subLabel = existing?.subscription || "";
    let offerPrice = "-";

    const hasNewSubscription = !!selectedOfferId;

    if (hasNewSubscription || !isEditing) {
      const isCustom = selectedOfferId === "custom";
      const offer = isCustom ? null : activeOffers.find((entry) => String(entry.id) === selectedOfferId);
      
      if (!isCustom && !offer) {
        toast.error("Veuillez choisir une periode d'abonnement.");
        return;
      }
      
      const durationMonths = isCustom ? parseInt(customMonths, 10) : offer!.durationMonths;
      if (!durationMonths || durationMonths < 1) {
        toast.error("La duree personnalisee doit etre au moins 1 mois.");
        return;
      }

      const sd = new Date(singleStartDate);
      const startDate = formatFrDate(sd);
      endDate = addMonthsToDate(startDate, durationMonths);
      const paymentStatus = "Payée" as const;
      subscriptionStatus = resolveSubscriptionStatus({
        startDate,
        endDate,
        paymentStatus,
        currentStatus: form.status === "suspendu" ? "suspendu" : undefined,
      });
      subLabel = isCustom ? `${durationMonths} mois` : offer!.duration;
      offerPrice = isCustom ? "-" : offer!.price;
    }

    try {
      setSaving(true);
      if (form.id) {
        await persistEntity(
          "subscribers",
          "update",
          {
            name: form.name.trim(),
            email: form.email.trim().toLowerCase(),
            phone: form.phone.trim(),
            company: form.company.trim(),
            organizationId: form.organizationId,
            category: form.category,
            status: form.status,
            isActive: form.isActive,
            newEditionNotificationChannel: form.notificationChannel,
            ...(hasNewSubscription ? {
              subscription: subLabel,
              expiry: endDate,
            } : {})
          },
          form.id
        );

        const relatedSubs = subscriptions.filter((s) => s.subscriberId === form.id);
        for (const subscription of relatedSubs) {
          await persistEntity(
            "subscriptions",
            "update",
            {
              subscriberName: form.name.trim(),
              ...(hasNewSubscription ? {
                offerId: selectedOfferId === "custom" ? "custom" : selectedOfferId,
                offer: subLabel,
                amount: offerPrice,
                endDate,
                status: subscriptionStatus,
              } : {})
            },
            subscription.id
          );
        }
      } else {
        const sd = new Date(singleStartDate);
        const startDateFr = formatFrDate(sd);

        const newSubscriber = await persistEntity("subscribers", "create", {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          company: form.company.trim(),
          organizationId: form.organizationId,
          category: form.category,
          status: form.status,
          isActive: form.isActive,
          subscription: subLabel,
          expiry: endDate,
          createdAt: startDateFr,
          lastAccess: formatDateTime(new Date()),
          defaultPassword: defaultPassword.trim(),
          password: defaultPassword.trim(),
          mustChangePassword: true,
          preferredResetChannel: "email",
          newEditionNotificationChannel: form.notificationChannel,
        });

        const newSubscription = await persistEntity("subscriptions", "create", {
          subscriberId: newSubscriber.id,
          subscriberName: form.name.trim(),
          offerId: selectedOfferId === "custom" ? "custom" : selectedOfferId,
          offer: subLabel,
          startDate: startDateFr,
          endDate,
          status: subscriptionStatus,
          amount: offerPrice,
          paymentMethod: "Virement",
        });

        await persistEntity("invoices", "create", {
          reference: getNextInvoiceId(invoices),
          subscriberId: newSubscriber.id,
          subscriptionId: newSubscription.id,
          date: startDateFr,
          period: `${startDateFr} - ${endDate}`,
          amount: offerPrice,
          status: "Payée",
        });

        try {
          await sendWelcomeEmailRequest({
            to: form.email.trim().toLowerCase(),
            subscriberName: form.name.trim(),
            subscription: {
              offerName: subLabel,
              duration: subLabel,
              price: offerPrice === "-" ? 0 : parseInt(offerPrice.replace(/[^0-9]/g, ""), 10),
              startDate: startDateFr,
              endDate,
            },
            defaultPassword: defaultPassword.trim(),
          });
        } catch (error) {
          console.error("[welcome-email]", error);
          toast.error(
            error instanceof Error
              ? `Abonne cree, mais email non envoye: ${error.message}`
              : "Abonne cree, mais l'email de bienvenue n'a pas pu etre envoye."
          );
        }
      }

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: form.id ? "Mise a jour abonne" : "Creation abonne",
        target: form.email.trim().toLowerCase(),
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success(form.id ? "Profil abonne mis a jour." : "Nouvel abonne cree.");
      router.push("/admin/abonnes");
    } catch (error) {
      console.error("[saveSubscriber]", error);
      const msg = error instanceof Error ? error.message : "";
      if (msg.toLowerCase().includes("must be unique")) {
        toast.error("Cette adresse e-mail est deja utilisee dans le systeme.");
      } else {
        toast.error(msg || "Erreur lors de la sauvegarde.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function saveBulkSubscribers() {
    if (saving) return;

    /* Resolve bulk subscription settings */
    const bIsCustom = bulkOfferId === "custom";
    const bOffer = bIsCustom ? null : activeOffers.find((o) => String(o.id) === bulkOfferId);
    const bDuration = bIsCustom ? parseInt(bulkCustomMonths, 10) : bOffer?.durationMonths ?? 0;
    const hasSubscription = bulkOfferId !== "" && bDuration > 0;

    if (bulkOfferId && !hasSubscription) {
      toast.error("La duree personnalisee doit etre au moins 1 mois.");
      return;
    }

    const preparedRows = bulkRows
      .map((row) => ({
        ...row,
        name: row.name.trim(),
        email: row.email.trim().toLowerCase(),
        phone: row.phone.trim(),
      }))
      .filter((row) => row.name && row.email && row.phone);

    if (preparedRows.length === 0) {
      toast.error("Aucune ligne valide. Nom, email et telephone sont obligatoires.");
      return;
    }

    const existingEmails = new Set(subscribers.map((s) => (s.email ?? "").toLowerCase()));
    const batchEmails = new Set<string>();
    const now = new Date();
    let created = 0;
    let skipped = 0;

    try {
      setSaving(true);
      for (const row of preparedRows) {
        if (existingEmails.has(row.email) || batchEmails.has(row.email)) {
          skipped += 1;
          continue;
        }

        const sd = new Date(bulkStartDate);
        const startDate = formatFrDate(sd);
        const endDate = hasSubscription ? addMonthsToDate(startDate, bDuration) : "-";
        const subLabel = hasSubscription
          ? bIsCustom ? `${bDuration} mois` : bOffer!.duration
          : "Aucun abonnement";
        const rowDefaultPassword = generateDefaultPassword();

        const rowCompany = row.company.trim() || bulkGlobalCompany.trim();

        const newSubscriber = await persistEntity("subscribers", "create", {
          name: row.name,
          email: row.email,
          phone: row.phone,
          company: rowCompany,
          category: row.category,
          status: "actif",
          isActive: true,
          subscription: subLabel,
          expiry: endDate,
          createdAt: startDate,
          lastAccess: formatDateTime(now),
          defaultPassword: rowDefaultPassword,
          password: rowDefaultPassword,
          mustChangePassword: true,
          preferredResetChannel: "email",
          newEditionNotificationChannel: row.notificationChannel ?? "email",
        });

        if (hasSubscription) {
          const paymentStatus = "Payée" as const;
          const subscriptionStatus = resolveSubscriptionStatus({
            startDate,
            endDate,
            paymentStatus,
          });
          const newSub = await persistEntity("subscriptions", "create", {
            subscriberId: newSubscriber.id,
            subscriberName: row.name,
            offerId: bIsCustom ? "custom" : String(bOffer!.id),
            offer: subLabel,
            startDate,
            endDate,
            status: subscriptionStatus,
            amount: bIsCustom ? "-" : bOffer!.price,
            paymentMethod: "Virement",
          });
          await persistEntity("invoices", "create", {
            reference: getNextInvoiceId(invoices),
            subscriberId: newSubscriber.id,
            subscriptionId: newSub.id,
            date: startDate,
            period: `${startDate} - ${endDate}`,
            amount: bIsCustom ? "-" : bOffer!.price,
            status: paymentStatus,
          });
        }

        // Send Welcome Email
        try {
          await sendWelcomeEmailRequest({
            to: row.email,
            subscriberName: row.name,
            subscription: hasSubscription ? {
              offerName: subLabel,
              duration: subLabel,
              price: bIsCustom ? 0 : parseInt(String(bOffer!.price).replace(/[^0-9]/g, ""), 10),
              startDate,
              endDate,
            } : undefined,
            defaultPassword: rowDefaultPassword,
          });
        } catch (error) {
          console.error(`[bulk-welcome-email] Failed for ${row.email}`, error);
        }

        batchEmails.add(row.email);
        created += 1;
      }

      const clientIpBulk = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Creation en masse abonnes",
        target: `${created} cree(s), ${skipped} ignore(s)`,
        date: formatDateTime(new Date()),
        ip: clientIpBulk,
      });

      await refreshData();

      if (skipped > 0) {
        toast.warning(`${created} abonne(s) crees. ${skipped} ligne(s) ignorees (doublons).`);
      } else {
        toast.success(`${created} abonne(s) crees avec succes.`);
      }
      router.push("/admin/abonnes");
    } catch (error) {
      console.error("[saveBulkSubscribers]", error);
      toast.error("Erreur lors de la creation en masse.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 border-b border-border/50 pb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push("/admin/abonnes")}
          className="h-10 w-10 rounded-full border border-border/50 bg-background shadow-sm hover:bg-secondary"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEditing ? "Modifier l'abonné" : "Nouvel abonné"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEditing
              ? "Modifiez les informations personnelles et le profil de l'abonné."
              : "Créez un nouveau compte abonné sur la plateforme."}
          </p>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        {/* Final import status banner (above the card) */}
        {!isEditing && importReport && (
          <div
            className={[
              "mb-4 rounded-2xl border p-4 shadow-sm",
              importReport.kind === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : importReport.kind === "warning"
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-rose-200 bg-rose-50 text-rose-900",
            ].join(" ")}
            role="status"
            aria-live="polite"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold">
                  {importReport.kind === "success"
                    ? "Import réussi"
                    : importReport.kind === "error"
                    ? "Import en échec"
                    : "Import partiel"}
                  {importReport.fileName ? ` — ${importReport.fileName}` : ""}
                </div>
                <div className="mt-1 text-sm">
                  <span className="font-semibold">{importReport.created}</span> créé(s) ·{" "}
                  <span className="font-semibold">{importReport.duplicates}</span> doublon(s) ·{" "}
                  <span className="font-semibold">{importReport.errors}</span> erreur(s)
                </div>
                {importReport.sample && (
                  <div className="mt-2 break-words text-xs opacity-90">{importReport.sample}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setImportReport(null)}
                className="rounded p-1 hover:bg-black/5"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Mode toggle (create only) */}
        {!isEditing && (
          <div className="mb-6 grid gap-2 rounded-2xl border border-border bg-secondary/30 p-1 sm:grid-cols-2">
            <button
              type="button"
              className={`rounded-xl px-4 py-3 text-left text-sm font-medium transition ${creationMode === "single" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"}`}
              onClick={() => {
                setCreationMode("single");
                setBulkMode(false);
              }}
            >
              <span className="block font-semibold">Créer un abonné</span>
              <span className="block text-xs font-normal">Saisie simple pour un nouvel abonné.</span>
            </button>
            <button
              type="button"
              className={`rounded-xl px-4 py-3 text-left text-sm font-medium transition ${creationMode === "import" ? "bg-white text-foreground shadow-sm" : "text-muted-foreground"}`}
              onClick={() => {
                setCreationMode("import");
                setBulkMode(false);
              }}
            >
              <span className="block font-semibold">Importer un fichier</span>
              <span className="block text-xs font-normal">Excel ou CSV, avec catégorie globale.</span>
            </button>
          </div>
        )}

        {/* Assistant d'import fichier (creation only) */}
        {!isEditing && creationMode === "import" && !bulkMode && (
          <Card className="mb-6 border-border/60 bg-gradient-to-br from-ct-green/[0.04] to-secondary/30">
            <CardContent className="p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="max-w-2xl">
                  <div className="mb-2 flex items-center gap-2 text-sm font-bold text-foreground">
                    <FileUp className="h-4 w-4 text-ct-green" />
                    Assistant d&apos;import abonnés
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Sélectionnez un fichier Excel ou CSV pour créer plusieurs abonnés en une seule opération.
                    Colonnes&nbsp;: <span className="font-mono text-xs">nom, email, telephone</span> (obligatoires),{" "}
                    <span className="font-mono text-xs">entreprise, categorie</span> (optionnelles).
                    Colonne entreprise : texte libre pour le personnel ; pour Entreprise / Institution,
                    rattachement ou création dans le référentiel organisations.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setBulkMode(true)}>
                    Coller un tableau
                  </Button>
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        if (file) {
                          handleImportFile(file);
                        }
                      }}
                    />
                    <span className="inline-flex h-9 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-accent">
                      <FileUp className="h-4 w-4" /> Choisir un fichier
                    </span>
                  </label>
                </div>
              </div>

              <div className="mt-4 grid gap-4 rounded-2xl border border-border/70 bg-white p-4 md:grid-cols-2">
                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Catégorie appliquée à tout le fichier
                  </Label>
                  <select
                    value={importGlobalCategory}
                    onChange={(e) => setImportGlobalCategory(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    {categoryOptions.map((category) => (
                      <option key={category.value} value={category.value}>
                        {category.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Recommandé pour les listes fournies par une même organisation.
                  </p>
                </div>
                <div>
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Entreprise pour tout le fichier
                  </Label>
                  <Input
                    value={importGlobalCompany}
                    onChange={(e) => setImportGlobalCompany(e.target.value)}
                    placeholder="Nom de l'entreprise (saisie libre)"
                    className="mt-1.5"
                    list="import-companies-datalist"
                  />
                  {knownCompanies.length > 0 && (
                    <datalist id="import-companies-datalist">
                      {knownCompanies.map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    Choisissez une entreprise existante ou saisissez un nouveau nom (création automatique).
                  </p>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-xl border border-dashed border-border px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Respecter la colonne catégorie</div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Si le fichier contient une colonne catégorie, elle remplace le choix global.
                    </p>
                  </div>
                  <Switch checked={importUseFileCategory} onCheckedChange={setImportUseFileCategory} />
                </div>
                <div className="flex items-center justify-between gap-4 rounded-xl border border-dashed border-border px-4 py-3">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Respecter la colonne entreprise</div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Si le fichier contient une colonne entreprise, elle remplace l&apos;entreprise globale ci-dessus.
                    </p>
                  </div>
                  <Switch checked={importUseFileCompany} onCheckedChange={setImportUseFileCompany} />
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-border/70 bg-white p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Créer aussi un abonnement commun</div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Par défaut, l'import crée seulement les comptes. Activez ceci uniquement si tous les abonnés du fichier ont payé la même formule.
                    </p>
                  </div>
                  <Switch checked={importCreateSubscription} onCheckedChange={setImportCreateSubscription} />
                </div>
                {importCreateSubscription && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Période</Label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {activeOffers.map((offer) => (
                          <Button
                            key={offer.id}
                            type="button"
                            variant={importOfferId === String(offer.id) ? "default" : "outline"}
                            size="sm"
                            className={importOfferId === String(offer.id) ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                            onClick={() => setImportOfferId(String(offer.id))}
                          >
                            {offer.duration}
                          </Button>
                        ))}
                        <Button
                          type="button"
                          variant={importOfferId === "custom" ? "default" : "outline"}
                          size="sm"
                          className={importOfferId === "custom" ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                          onClick={() => setImportOfferId("custom")}
                        >
                          Personnalisée
                        </Button>
                      </div>
                      {importOfferId === "custom" && (
                        <Input
                          type="number"
                          min={1}
                          value={importCustomMonths}
                          onChange={(e) => setImportCustomMonths(e.target.value)}
                          placeholder="Nombre de mois"
                          className="mt-2 max-w-[180px]"
                        />
                      )}
                    </div>
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Date de début</Label>
                      <Input
                        type="date"
                        value={importStartDate}
                        onChange={(e) => setImportStartDate(e.target.value)}
                        className="mt-1.5"
                      />
                    </div>
                  </div>
                )}
              </div>

              {importError && (
                <div
                  role="alert"
                  className="mt-4 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-800"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-600" />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-red-900">Fichier invalide</div>
                      {importError.fileName && (
                        <div className="mt-0.5 break-all text-xs text-red-700/80">{importError.fileName}</div>
                      )}
                      <p className="mt-1 text-red-800">{importError.message}</p>
                      {importError.headers && importError.headers.length > 0 && (
                        <details className="mt-2 text-xs text-red-700">
                          <summary className="cursor-pointer font-medium hover:underline">
                            Voir les en-têtes détectés ({importError.headers.length})
                          </summary>
                          <ul className="mt-1 max-h-28 list-disc overflow-auto rounded-md bg-red-100/60 px-5 py-2">
                            {importError.headers.slice(0, 12).map((h, i) => (
                              <li key={i} className="break-all">
                                <span className="font-mono">{h.length > 80 ? h.slice(0, 80) + "…" : h || "(vide)"}</span>
                              </li>
                            ))}
                            {importError.headers.length > 12 && (
                              <li className="italic text-red-600">
                                … {importError.headers.length - 12} autre(s) en-tête(s)
                              </li>
                            )}
                          </ul>
                        </details>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {importPreview && (
                <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                  {[
                    { label: "Fichier", value: importPreview.source },
                    { label: "Lignes analysées", value: String(importPreview.rows) },
                    { label: "Lignes valides", value: String(importPreview.valid) },
                    {
                      label: "Doublons / erreurs",
                      value: `${importPreview.duplicates} / ${importPreview.errors}`,
                    },
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-border bg-white p-3 sm:p-4">
                      <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground sm:text-xs">
                        {item.label}
                      </div>
                      <div className="mt-1 truncate text-sm font-semibold text-foreground sm:mt-2">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Per-row preview with disable toggles */}
              {importParsedRows.length > 0 && (() => {
                const enabledCount = importParsedRows.length - importDisabled.size;
                const allEnabled = importDisabled.size === 0;
                const toggleAll = () => {
                  if (allEnabled) {
                    setImportDisabled(new Set(importParsedRows.map((_, i) => i)));
                  } else {
                    setImportDisabled(new Set());
                  }
                };
                const toggleOne = (idx: number) => {
                  setImportDisabled(prev => {
                    const next = new Set(prev);
                    if (next.has(idx)) next.delete(idx);
                    else next.add(idx);
                    return next;
                  });
                };
                return (
                  <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/40 px-4 py-2.5 text-sm">
                      <div className="font-medium text-foreground">
                        {enabledCount} / {importParsedRows.length} ligne(s) sélectionnée(s)
                      </div>
                      <button
                        type="button"
                        onClick={toggleAll}
                        className="text-xs font-medium text-ct-green hover:underline"
                      >
                        {allEnabled ? "Tout désactiver" : "Tout activer"}
                      </button>
                    </div>

                    {/* Desktop table */}
                    <div className="hidden md:block">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                          <tr>
                            <th className="w-12 px-3 py-2 text-left">#</th>
                            <th className="px-3 py-2 text-left">Nom</th>
                            <th className="px-3 py-2 text-left">Email</th>
                            <th className="px-3 py-2 text-left">Téléphone</th>
                            <th className="px-3 py-2 text-left">Entreprise</th>
                            <th className="px-3 py-2 text-left">Catégorie</th>
                            <th className="w-24 px-3 py-2 text-right">Inclure</th>
                          </tr>
                        </thead>
                        <tbody>
                          {importParsedRows.map((row, idx) => {
                            const enabled = !importDisabled.has(idx);
                            return (
                              <tr
                                key={idx}
                                className={[
                                  "border-t border-border/60",
                                  enabled ? "" : "bg-muted/30 text-muted-foreground line-through opacity-70",
                                ].join(" ")}
                              >
                                <td className="px-3 py-2 text-muted-foreground">{idx + 1}</td>
                                <td className="px-3 py-2 font-medium">{row.name || <span className="italic text-muted-foreground">(auto: {row.email.split("@")[0]})</span>}</td>
                                <td className="px-3 py-2 break-all">{row.email}</td>
                                <td className="px-3 py-2">{row.phone || "—"}</td>
                                <td className="px-3 py-2">
                                  {importUseFileCompany && row.company?.trim()
                                    ? row.company
                                    : importGlobalCompany.trim() || row.company?.trim() || "—"}
                                </td>
                                <td className="px-3 py-2">{getCategoryLabel(importUseFileCategory && row.category ? row.category : importGlobalCategory)}</td>
                                <td className="px-3 py-2 text-right">
                                  <Switch checked={enabled} onCheckedChange={() => toggleOne(idx)} />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile cards */}
                    <ul className="divide-y divide-border md:hidden">
                      {importParsedRows.map((row, idx) => {
                        const enabled = !importDisabled.has(idx);
                        return (
                          <li
                            key={idx}
                            className={[
                              "px-4 py-3",
                              enabled ? "" : "bg-muted/30 opacity-70",
                            ].join(" ")}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className={["min-w-0 flex-1 text-sm", enabled ? "" : "line-through"].join(" ")}>
                                <div className="font-semibold text-foreground">
                                  {row.name || <span className="italic text-muted-foreground">(auto: {row.email.split("@")[0]})</span>}
                                </div>
                                <div className="mt-0.5 break-all text-muted-foreground">{row.email}</div>
                                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                                  {row.phone && <span>{row.phone}</span>}
                                  {(importUseFileCompany && row.company?.trim()) ||
                                  importGlobalCompany.trim() ||
                                  row.company?.trim() ? (
                                    <span>
                                      {importUseFileCompany && row.company?.trim()
                                        ? row.company
                                        : importGlobalCompany.trim() || row.company}
                                    </span>
                                  ) : null}
                                  <span className="font-medium">{getCategoryLabel(importUseFileCategory && row.category ? row.category : importGlobalCategory)}</span>
                                </div>
                              </div>
                              <Switch checked={enabled} onCheckedChange={() => toggleOne(idx)} />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })()}

              {/* Action bar: Validate button bottom-right */}
              {importFile && importPreview && importParsedRows.length > 0 && (
                <div className="mt-4 flex justify-end">
                  <Button
                    className="bg-ct-green text-white hover:bg-ct-green-light"
                    disabled={importLoading || importParsedRows.length - importDisabled.size === 0}
                    onClick={executeImport}
                  >
                    {importLoading ? (
                      <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Import en cours...</>
                    ) : (
                      `Valider l'import (${importParsedRows.length - importDisabled.size})`
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {creationMode === "single" || isEditing ? (
          <div className="space-y-5">
            {/* Profile — catégorie en premier pour adapter le champ organisation / employeur */}
            <Card>
              <CardContent className="p-6">
                <div className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Profil
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Categorie</Label>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {categoryOptions.map((category) => (
                        <Button
                          key={category.value}
                          variant={form.category === category.value ? "default" : "outline"}
                          size="sm"
                          className={form.category === category.value ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                          onClick={() =>
                            setForm((v) => ({
                              ...v,
                              category: category.value,
                              ...(!isInstitutionalSubscriberCategory(category.value)
                                ? { organizationId: null }
                                : {}),
                            }))
                          }
                        >
                          {category.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Etat du compte</Label>
                    <div className="mt-2 flex items-center space-x-3 rounded-lg border border-border bg-secondary/10 px-4 py-3">
                      <div className="flex-1 space-y-0.5">
                        <Label htmlFor="subscriber-active-toggle" className="cursor-pointer font-bold">
                          {form.isActive ? "Compte actif" : "Compte inactif"}
                        </Label>
                        <p className="text-[10px] text-muted-foreground">
                          {form.isActive 
                            ? "L'abonne peut se connecter et acceder au kiosque." 
                            : "L'abonne ne peut plus se connecter a la plateforme."}
                        </p>
                      </div>
                      <Switch
                        id="subscriber-active-toggle"
                        checked={form.isActive}
                        onCheckedChange={(checked) => setForm((v) => ({ ...v, isActive: checked }))}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Personal info */}
            <Card>
              <CardContent className="p-6">
                <div className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Informations personnelles
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nom complet *</Label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))}
                      className="mt-1.5"
                      placeholder="Ex: Jean Mballa"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Email *</Label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((v) => ({ ...v, email: e.target.value }))}
                      className="mt-1.5"
                      placeholder="exemple@domaine.cm"
                    />
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Téléphone *</Label>
                    <Input
                      value={form.phone}
                      onChange={(e) => setForm((v) => ({ ...v, phone: e.target.value }))}
                      className="mt-1.5"
                      placeholder="+237 6XX XXX XXX"
                    />
                  </div>
                  {isInstitutionalSubscriberCategory(form.category) ? (
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {INSTITUTIONAL_ORG_FIELD_LABEL}
                      </Label>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {INSTITUTIONAL_ORG_FIELD_HINT}
                      </p>
                      <div className="mt-1.5">
                        <OrganizationCombobox
                          value={form.organizationId}
                          subscriberCategory={form.category}
                          placeholder="Sélectionner une organisation…"
                          onChange={(organizationId, organizationName) =>
                            setForm((v) => ({
                              ...v,
                              organizationId,
                              company: organizationName,
                            }))
                          }
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {PERSONAL_EMPLOYER_FIELD_LABEL}
                      </Label>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {PERSONAL_EMPLOYER_FIELD_HINT}
                      </p>
                      <Input
                        value={form.company}
                        onChange={(e) =>
                          setForm((v) => ({
                            ...v,
                            company: e.target.value,
                            organizationId: null,
                          }))
                        }
                        className="mt-1.5"
                        placeholder={PERSONAL_EMPLOYER_FIELD_PLACEHOLDER}
                      />
                    </div>
                  )}
                </div>

                {/* Canal de notification */}
                <div className="mt-4">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Canal de notification nouvelle édition
                  </Label>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Comment l'abonné sera notifié lors de la parution d'une nouvelle édition.
                  </p>
                  <div className="mt-2 flex gap-2">
                    {(["email", "whatsapp"] as const).map((channel) => {
                      const isSelected = form.notificationChannel === channel;
                      return (
                        <Button
                          key={channel}
                          variant={isSelected ? "default" : "outline"}
                          size="sm"
                          className={
                            isSelected
                              ? "bg-ct-green text-white hover:bg-ct-green-light"
                              : ""
                          }
                          onClick={() =>
                            setForm((v) => ({ ...v, notificationChannel: channel }))
                          }
                        >
                          {isSelected ? (
                            <CheckCircle2 className="w-4 h-4 mr-1.5" />
                          ) : (
                            <Circle className="w-4 h-4 mr-1.5" />
                          )}
                          {channel === "email" ? "Email" : "WhatsApp"}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Subscription */}
            {!isEditing && (
              <Card>
                <CardContent className="p-6">
                  <div className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Abonnement
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Periode *</Label>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {activeOffers.map((o) => (
                          <Button
                            key={o.id}
                            variant={selectedOfferId === String(o.id) ? "default" : "outline"}
                            size="sm"
                            className={selectedOfferId === String(o.id) ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                            onClick={() => setSelectedOfferId(String(o.id))}
                          >
                            {o.duration}
                          </Button>
                        ))}
                        <Button
                          variant={selectedOfferId === "custom" ? "default" : "outline"}
                          size="sm"
                          className={selectedOfferId === "custom" ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                          onClick={() => setSelectedOfferId("custom")}
                        >
                          Personnalisee
                        </Button>
                      </div>
                      {selectedOfferId === "custom" && (
                        <div className="mt-2">
                          <Input
                            type="number"
                            min={1}
                            value={customMonths}
                            onChange={(e) => setCustomMonths(e.target.value)}
                            placeholder="Nombre de mois"
                            className="max-w-[180px]"
                          />
                        </div>
                      )}
                    </div>
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Date de debut</Label>
                      <div className="relative mt-1.5">
                        <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          type="date"
                          value={singleStartDate}
                          onChange={(e) => setSingleStartDate(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Temp password (create only) */}
            {!isEditing && (
              <Card className="border-dashed">
                <CardContent className="p-6">
                  <p className="text-sm text-muted-foreground">
                    Un email de bienvenue sera envoye a l'abonne avec ses identifiants, les details de son abonnement et ce mot de passe par defaut.
                  </p>
                  <div className="mt-3">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Mot de passe temporaire</Label>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Input
                        value={defaultPassword}
                        onChange={(e) => setDefaultPassword(e.target.value.replace(/\D/g, "").slice(0, 5))}
                        placeholder="5 chiffres"
                        className="max-w-xs font-mono"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          navigator.clipboard.writeText(defaultPassword);
                          toast.success("Mot de passe copie.");
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setDefaultPassword(generateDefaultPassword())}
                      >
                        Generer
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Cette valeur est propre a cet abonne. Il peut se connecter sur la page Connexion avec son e-mail et ce code,
                      puis definira son mot de passe personnel. Le flux de reinitialisation par lien ou code admin reste inchange.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => router.push("/admin/abonnes")}>
                Annuler
              </Button>
              <Button
                className="gap-2 bg-ct-green text-white hover:bg-ct-green-light"
                onClick={saveSubscriber}
                disabled={saving}
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Enregistrement..." : isEditing ? "Mettre a jour" : "Enregistrer"}
              </Button>
            </div>
          </div>
        ) : (
          /* Bulk mode */
          <div className="space-y-5">
            <Card>
              <CardContent className="p-6">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Entreprise (appliquee a tous)
                </div>
                <Label className="text-xs text-muted-foreground">Nom commun ou saisie par ligne</Label>
                <Input
                  value={bulkGlobalCompany}
                  onChange={(e) => setBulkGlobalCompany(e.target.value)}
                  placeholder="Ex. Societe Generale Cameroun"
                  className="mt-1.5 max-w-md"
                  list="bulk-companies-datalist"
                />
                {knownCompanies.length > 0 && (
                  <datalist id="bulk-companies-datalist">
                    {knownCompanies.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                )}
                <p className="mt-2 text-xs text-muted-foreground">
                  Choisissez une entreprise existante ou tapez un nouveau nom. La colonne Entreprise du tableau prevaut si remplie.
                </p>
              </CardContent>
            </Card>

            {/* Bulk subscription settings */}
            <Card>
              <CardContent className="p-6">
                <div className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Abonnement (applique a tous)
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Periode</Label>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {activeOffers.map((o) => (
                        <Button
                          key={o.id}
                          variant={bulkOfferId === String(o.id) ? "default" : "outline"}
                          size="sm"
                          className={bulkOfferId === String(o.id) ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                          onClick={() => setBulkOfferId(bulkOfferId === String(o.id) ? "" : String(o.id))}
                        >
                          {o.duration}
                        </Button>
                      ))}
                      <Button
                        variant={bulkOfferId === "custom" ? "default" : "outline"}
                        size="sm"
                        className={bulkOfferId === "custom" ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                        onClick={() => setBulkOfferId(bulkOfferId === "custom" ? "" : "custom")}
                      >
                        Personnalisee
                      </Button>
                    </div>
                    {bulkOfferId === "custom" && (
                      <div className="mt-2">
                        <Input
                          type="number"
                          min={1}
                          value={bulkCustomMonths}
                          onChange={(e) => setBulkCustomMonths(e.target.value)}
                          placeholder="Nombre de mois"
                          className="max-w-[180px]"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Date de debut</Label>
                    <div className="relative mt-1.5">
                      <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="date"
                        value={bulkStartDate}
                        onChange={(e) => setBulkStartDate(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Bulk table */}
            <Card>
              <CardContent className="p-6">
                <p className="mb-4 text-sm text-muted-foreground">
                  Ajoutez plusieurs abonnes en une fois. Collez depuis Excel&nbsp;: Nom, Email, Telephone, Entreprise, Categorie, Canal (tabulations).
                </p>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-secondary/50">
                        <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Nom *</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Email *</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Telephone *</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Entreprise</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Categorie</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">Canal notif.</th>
                        <th className="w-10 px-2 py-2" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {bulkRows.map((row, index) => (
                        <tr key={row.id} className="group hover:bg-secondary/20">
                          <td className="px-2 py-1.5">
                            <Input
                              value={row.name}
                              onChange={(e) => setBulkField(index, "name", e.target.value)}
                              onPaste={(e) => handleBulkPaste(e, index)}
                              placeholder="Nom"
                              className="h-8 border-0 shadow-none"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <Input
                              value={row.email}
                              onChange={(e) => setBulkField(index, "email", e.target.value)}
                              placeholder="email@domaine.cm"
                              className="h-8 border-0 shadow-none"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <Input
                              value={row.phone}
                              onChange={(e) => setBulkField(index, "phone", e.target.value)}
                              placeholder="+237 6XX XXX"
                              className="h-8 border-0 shadow-none"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <Input
                              value={row.company}
                              onChange={(e) => setBulkField(index, "company", e.target.value)}
                              onPaste={(e) => handleBulkPaste(e, index)}
                              placeholder={bulkGlobalCompany || "Entreprise"}
                              className="h-8 border-0 shadow-none"
                              list="bulk-companies-datalist"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <select
                              value={row.category}
                              onChange={(e) => setBulkField(index, "category", e.target.value)}
                              className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                            >
                              {categoryOptions.map((cat) => (
                                <option key={cat.value} value={cat.value}>{cat.label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-1.5">
                            <select
                              value={row.notificationChannel ?? "email"}
                              onChange={(e) => setBulkField(index, "notificationChannel", e.target.value)}
                              className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                            >
                              <option value="email">📧 Email</option>
                              <option value="whatsapp">💬 WhatsApp</option>
                            </select>
                          </td>
                          <td className="px-2 py-1.5 text-center">
                            {bulkRows.length > 1 && (
                              <button
                                type="button"
                                className="rounded p-1 text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:bg-red-50 hover:text-red-500"
                                onClick={() => removeBulkRow(index)}
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <Button type="button" variant="outline" size="sm" onClick={addBulkRow} className="gap-1.5">
                    <Plus className="h-4 w-4" />
                    Ajouter une ligne
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    {validBulkCount} / {bulkRows.length} lignes valides
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => router.push("/admin/abonnes")}>
                Annuler
              </Button>
              <Button
                className="gap-2 bg-ct-green text-white hover:bg-ct-green-light"
                onClick={saveBulkSubscribers}
                disabled={saving}
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Creation..." : `Creer ${validBulkCount} abonne(s)`}
              </Button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
