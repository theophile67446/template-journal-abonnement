"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { getCachedClientIp } from "@/lib/client-ip";
import {
  Bell,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronDown,
  KeyRound,
  Layers,
  Loader2,
  Mail,
  RotateCcw,
  Search,
  Settings,
  Settings2,
  Shield,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  UserPlus,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useApp } from "@/contexts/AppContext";
import { formatDateTime } from "@/lib/data";
import { cn } from "@/lib/utils";
import type { AiProviderTestResult } from "@/app/api/admin/ai-providers/test/route";
import { ApiHelpDialog } from "@/components/admin/ApiHelpDialog";
import {
  OPENAI_DOC,
  GOOGLE_VISION_DOC,
  XAI_DOC,
  GMAIL_DOC,
  RESEND_DOC,
  MAILERSEND_DOC,
  FIREBASE_DOC,
} from "@/components/admin/api-docs";
import AdminFinances from "@/components/pages/admin/AdminFinances";

type SettingsTab = "general" | "finances" | "api" | "security";

const TABS: Array<{
  value: SettingsTab;
  icon: React.ElementType;
  label: string;
  description: string;
}> = [
    {
      value: "general",
      icon: Settings2,
      label: "Général",
      description: "Identité de la plateforme, notifications et fonctionnalités",
    },
    {
      value: "finances",
      icon: Wallet,
      label: "Finances",
      description: "Modes de paiement et fournisseurs",
    },
    {
      value: "api",
      icon: Zap,
      label: "API",
      description: "Fournisseurs IA et services d'envoi d'emails",
    },
    {
      value: "security",
      icon: Shield,
      label: "Sécurité",
      description: "Limites, 2FA et protection des contenus",
    },
  ];

export default function AdminSettings() {
  const { settings, editionTypes, currentAdmin, persistEntity, refreshData, setAdminSection, logout } =
    useApp();
  const searchParams = useSearchParams();
  const initialTab = (searchParams?.get("tab") as SettingsTab | null) ?? "general";
  const [activeTab, setActiveTab] = useState<SettingsTab>(
    initialTab === "api" || initialTab === "security" || initialTab === "finances"
      ? initialTab
      : "general"
  );
  const [form, setForm] = useState(settings);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [twoFALoading, setTwoFALoading] = useState(false);
  const [twoFASetup, setTwoFASetup] = useState<{ secret: string; qrCode: string } | null>(null);
  const [twoFAConfirmCode, setTwoFAConfirmCode] = useState("");
  const is2FAEnabled = currentAdmin?.twoFactorEnabled === true;

  type TestState = { status: "idle" | "testing" | "ok" | "error"; result?: AiProviderTestResult };
  const [aiTests, setAiTests] = useState<Record<string, TestState>>({
    openai: { status: "idle" },
    "google-vision": { status: "idle" },
    xai: { status: "idle" },
  });
  const [emailTests, setEmailTests] = useState<Record<string, any>>({
    gmail: { status: "idle" },
    mailersend: { status: "idle" },
    resend: { status: "idle" },
  });
  const [keyInputs, setKeyInputs] = useState({
    openai: "",
    googleVision: "",
    xai: "",
    mailersendApiKey: "",
    resendApiKey: "",
    gmailPassword: "",
  });
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testRecipientEmail, setTestRecipientEmail] = useState("");
  const [testingProvider, setTestingProvider] = useState<"gmail" | "mailersend" | "resend" | null>(
    null
  );

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(settings),
    [form, settings]
  );

  const aiProvidersDirty = useMemo(
    () =>
      form.editionOcrProvider !== settings.editionOcrProvider ||
      form.editionAnalysisProvider !== settings.editionAnalysisProvider ||
      form.mailProvider !== settings.mailProvider ||
      form.editionAudioEnabled !== settings.editionAudioEnabled ||
      form.editionAudioModel !== settings.editionAudioModel ||
      form.editionAudioVoice !== settings.editionAudioVoice ||
      form.editionAiSearchEnabled !== settings.editionAiSearchEnabled,
    [form, settings]
  );

  async function initiate2FASetup() {
    if (!currentAdmin?.email) return;
    setTwoFALoading(true);
    try {
      const res = await fetch("/api/strapi/api/auth/2fa/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: currentAdmin.email }),
      });
      const data = await res.json();
      if (data.ok) setTwoFASetup({ secret: data.secret, qrCode: data.qrCode });
      else toast.error(data.error || "Erreur lors de la configuration 2FA.");
    } catch {
      toast.error("Erreur de connexion au serveur.");
    } finally {
      setTwoFALoading(false);
    }
  }

  async function confirm2FA() {
    if (!currentAdmin?.email || twoFAConfirmCode.length !== 6) return;
    setTwoFALoading(true);
    try {
      const res = await fetch("/api/strapi/api/auth/2fa/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: currentAdmin.email, code: twoFAConfirmCode }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Authentification 2FA activée avec succès !");
        setTwoFASetup(null);
        setTwoFAConfirmCode("");
        await refreshData();
      } else toast.error(data.error || "Code incorrect.");
    } catch {
      toast.error("Erreur de vérification.");
    } finally {
      setTwoFALoading(false);
    }
  }

  async function disable2FA() {
    if (!currentAdmin?.email) return;
    setTwoFALoading(true);
    try {
      const res = await fetch("/api/strapi/api/auth/2fa/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: currentAdmin.email }),
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("2FA désactivé.");
        await refreshData();
      } else toast.error(data.error || "Erreur lors de la désactivation.");
    } catch {
      toast.error("Erreur de connexion.");
    } finally {
      setTwoFALoading(false);
    }
  }

  async function saveSettings() {
    const mergedForm = {
      ...form,
      aiProviders: {
        ...(form.aiProviders ?? {}),
        openai: {
          ...(form.aiProviders?.openai ?? {}),
          ...(keyInputs.openai.trim() ? { apiKey: keyInputs.openai.trim() } : {}),
        },
        googleVision: {
          ...(form.aiProviders?.googleVision ?? {}),
          ...(keyInputs.googleVision.trim() ? { apiKey: keyInputs.googleVision.trim() } : {}),
        },
        xai: {
          ...(form.aiProviders?.xai ?? {}),
          ...(keyInputs.xai.trim() ? { apiKey: keyInputs.xai.trim() } : {}),
        },
      },
      ...(keyInputs.mailersendApiKey.trim() ? { mailersendApiKey: keyInputs.mailersendApiKey.trim() } : {}),
      ...(keyInputs.resendApiKey.trim() ? { resendApiKey: keyInputs.resendApiKey.trim() } : {}),
      ...(keyInputs.gmailPassword.trim() ? { gmailPassword: keyInputs.gmailPassword.trim() } : {}),
    };
    setSaveStatus("saving");
    try {
      await persistEntity("settings", "update", mergedForm);
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
        action: "Mise à jour paramètres",
        target: form.platformName,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      setKeyInputs({
        openai: "",
        googleVision: "",
        xai: "",
        mailersendApiKey: "",
        resendApiKey: "",
        gmailPassword: "",
      });
      setEditingKey(null);
      await refreshData();
      setSaveStatus("saved");
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSaveStatus("idle"), 1800);
      toast.success("Les paramètres ont été sauvegardés.");
    } catch (error) {
      console.error("[saveSettings]", error);
      setSaveStatus("error");
      toast.error("Erreur lors de la sauvegarde.");
    }
  }

  async function saveImmediate(patchedForm: typeof form) {
    setSaveStatus("saving");
    try {
      await persistEntity("settings", "update", patchedForm);
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
        action: "Mise à jour paramètres",
        target: patchedForm.platformName,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      await refreshData();
      setSaveStatus("saved");
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
      savedTimerRef.current = setTimeout(() => setSaveStatus("idle"), 1800);
    } catch (error) {
      console.error("[saveImmediate]", error);
      setSaveStatus("error");
      toast.error("Erreur lors de la sauvegarde.");
    }
  }

  async function testProvider(provider: "openai" | "google-vision" | "xai") {
    setAiTests((prev) => ({ ...prev, [provider]: { status: "testing" } }));
    try {
      const sessionRes = await fetch("/api/auth/session", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });

      if (!sessionRes.ok) {
        const sessionError =
          "Session administrateur expirée. Reconnectez-vous puis relancez le test.";
        setAiTests((prev) => ({
          ...prev,
          [provider]: {
            status: "error",
            result: {
              ok: false,
              provider,
              latencyMs: 0,
              error: sessionError,
              testedAt: new Date().toISOString(),
            },
          },
        }));
        toast.error(sessionError);
        logout();
        return;
      }

      const res = await fetch("/api/admin/ai-providers/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ provider }),
      });
      const data = (await res.json()) as AiProviderTestResult & { error?: string };
      if (!res.ok) {
        if (res.status === 401) {
          const sessionError =
            "Session administrateur expirée. Reconnectez-vous puis relancez le test.";
          setAiTests((prev) => ({
            ...prev,
            [provider]: {
              status: "error",
              result: {
                ok: false,
                provider,
                latencyMs: 0,
                error: sessionError,
                testedAt: new Date().toISOString(),
              },
            },
          }));
          toast.error(sessionError);
          logout();
          return;
        }
        setAiTests((prev) => ({
          ...prev,
          [provider]: {
            status: "error",
            result: {
              ok: false,
              provider,
              latencyMs: 0,
              error: data.error ?? "Erreur inconnue",
              testedAt: new Date().toISOString(),
            },
          },
        }));
        return;
      }
      setAiTests((prev) => ({
        ...prev,
        [provider]: { status: data.ok ? "ok" : "error", result: data },
      }));
    } catch {
      setAiTests((prev) => ({
        ...prev,
        [provider]: {
          status: "error",
          result: {
            ok: false,
            provider,
            latencyMs: 0,
            error: "Connexion impossible",
            testedAt: new Date().toISOString(),
          },
        },
      }));
    }
  }

  async function testEmailProvider() {
    if (!testingProvider || !testRecipientEmail) return;
    const provider = testingProvider;
    const recipient = testRecipientEmail;
    setTestModalOpen(false);
    setEmailTests((prev) => ({ ...prev, [provider]: { status: "testing" } }));
    try {
      const res = await fetch("/api/strapi/api/email-tester/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: recipient, provider }),
      });
      const data = await res.json();
      if (data.ok) {
        setEmailTests((prev) => ({ ...prev, [provider]: { status: "ok", latencyMs: data.latencyMs } }));
        toast.success(`Email envoyé à ${recipient} via ${provider}.`);
      } else {
        setEmailTests((prev) => ({ ...prev, [provider]: { status: "error", error: data.error } }));
        toast.error(data.error || "Erreur lors de l'envoi.");
      }
    } catch {
      setEmailTests((prev) => ({ ...prev, [provider]: { status: "error", error: "Erreur de connexion" } }));
      toast.error("Erreur de connexion au serveur.");
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* ── Header ── */}
      <header className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Paramètres</h1>
          <p className="text-sm text-muted-foreground">
            Configurez la plateforme, les fournisseurs API et la sécurité.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            aria-live="polite"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-opacity",
              saveStatus === "saving" && "bg-secondary text-muted-foreground",
              saveStatus === "saved" && "bg-emerald-50 text-emerald-700",
              saveStatus === "error" && "bg-rose-50 text-rose-700",
              saveStatus === "idle" && "opacity-0 pointer-events-none"
            )}
          >
            {saveStatus === "saving" && (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                Enregistrement...
              </>
            )}
            {saveStatus === "saved" && (
              <>
                <Check className="h-3 w-3" />
                Enregistré
              </>
            )}
            {saveStatus === "error" && (
              <>
                <XCircle className="h-3 w-3" />
                Erreur
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => {
              setForm(settings);
              setKeyInputs({
                openai: "",
                googleVision: "",
                xai: "",
                mailersendApiKey: "",
                resendApiKey: "",
                gmailPassword: "",
              });
              setEditingKey(null);
              toast.success("Modifications restaurées.");
            }}
            disabled={!isDirty}
            title="Restaurer les valeurs enregistrées"
            aria-label="Restaurer les valeurs enregistrées"
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors",
              "hover:bg-secondary hover:text-foreground",
              "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-card disabled:hover:text-muted-foreground"
            )}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        {/* ── Side nav ── */}
        <nav className="lg:sticky lg:top-6 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 lg:flex-col lg:overflow-visible">
            {TABS.map((tab) => (
              <li key={tab.value} className="shrink-0 lg:w-full">
                <button
                  type="button"
                  onClick={() => setActiveTab(tab.value)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
                    activeTab === tab.value
                      ? "bg-ct-green/10 text-ct-green"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <tab.icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      activeTab === tab.value ? "text-ct-green" : "text-muted-foreground"
                    )}
                  />
                  <div className="min-w-0">
                    <div>{tab.label}</div>
                    <div className="hidden truncate text-[11px] font-normal text-muted-foreground/80 lg:block">
                      {tab.description}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* ── Content ── */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-6"
        >
          {activeTab === "general" && (
            <>
              <Section icon={Settings} title="Paramètres généraux" description="Identité et coordonnées de la plateforme.">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field label="Nom de la plateforme">
                    <Input
                      value={form.platformName}
                      onChange={(e) => setForm((v) => ({ ...v, platformName: e.target.value }))}
                      className="h-10"
                    />
                  </Field>
                  <Field label="Email de contact">
                    <Input
                      value={form.contactEmail}
                      onChange={(e) => setForm((v) => ({ ...v, contactEmail: e.target.value }))}
                      className="h-10"
                    />
                  </Field>
                  <Field label="Téléphone">
                    <Input
                      value={form.phone}
                      onChange={(e) => setForm((v) => ({ ...v, phone: e.target.value }))}
                      className="h-10"
                    />
                  </Field>
                  <Field label="Adresse">
                    <Input
                      value={form.address}
                      onChange={(e) => setForm((v) => ({ ...v, address: e.target.value }))}
                      className="h-10"
                    />
                  </Field>
                  <Field
                    label="Seuil d'archivage des éditions"
                    hint="Toute édition antérieure à cette date est archivée automatiquement."
                  >
                    <Input
                      value={form.archiveBeforeDate}
                      onChange={(e) => setForm((v) => ({ ...v, archiveBeforeDate: e.target.value }))}
                      placeholder="01/01/2026"
                      className="h-10"
                    />
                  </Field>
                </div>
                <div className="flex justify-end pt-2">
                  <Button
                    className="bg-ct-green font-semibold text-white hover:bg-ct-green-light"
                    onClick={() => saveSettings()}
                  >
                    Valider
                  </Button>
                </div>
              </Section>

              <Section icon={Bell} title="Notifications automatiques" description="Choisissez les événements qui déclenchent un envoi.">
                <div className="divide-y divide-border">
                  {[
                    { key: "reminder30", label: "Rappel avant expiration", hint: "30 jours avant la fin" },
                    { key: "reminder7", label: "Rappel avant expiration", hint: "7 jours avant la fin" },
                    { key: "newEdition", label: "Nouvelle édition", hint: "Notification de publication" },
                    { key: "paymentConfirmation", label: "Confirmation de paiement", hint: "Reçu envoyé après paiement" },
                    { key: "deviceOverflow", label: "Dépassement d'appareils", hint: "Alerte limite atteinte" },
                  ].map((n) => (
                    <ToggleRow
                      key={n.key}
                      label={n.label}
                      hint={n.hint}
                      checked={form.notifications[n.key as keyof typeof form.notifications]}
                      onChange={(checked) => {
                        const newNotifications = { ...form.notifications, [n.key as keyof typeof form.notifications]: checked };
                        const newForm = { ...form, notifications: newNotifications };
                        setForm(newForm);
                        void saveImmediate(newForm);
                      }}
                    />
                  ))}
                </div>
              </Section>

              <Section icon={BookOpen} title="Indexation éditoriale" description="Fonctionnalités d'exploration de contenu.">
                <div className="divide-y divide-border">
                  <ToggleRow
                    label="Sommaire intelligent"
                    hint="Visualiser la structure d'une édition depuis le kiosque"
                    checked={form.enableStructuredView}
                    onChange={(checked) => {
                      const newForm = { ...form, enableStructuredView: checked };
                      setForm(newForm);
                      void saveImmediate(newForm);
                    }}
                  />
                  <ToggleRow
                    label="Recherche avancée"
                    hint="Recherche plein texte dans toutes les éditions"
                    checked={form.enableAdvancedSearch}
                    onChange={(checked) => {
                      const newForm = { ...form, enableAdvancedSearch: checked };
                      setForm(newForm);
                      void saveImmediate(newForm);
                    }}
                  />
                </div>
              </Section>

              <Section
                icon={UserPlus}
                title="Interface abonnés"
                description="Options appliquées à l'ensemble de l'espace abonné."
              >
                <div className="divide-y divide-border">
                  <ToggleRow
                    label="Inscription autorisée"
                    hint="Affiche le bouton « Créer un compte » sur la page de connexion. Les abonnés inscrits eux-mêmes n'ont pas d'abonnement actif et seront invités à en souscrire un."
                    checked={!!form.subscriberRegistrationEnabled}
                    onChange={(checked) => {
                      const newForm = { ...form, subscriberRegistrationEnabled: checked };
                      setForm(newForm);
                      void saveImmediate(newForm);
                    }}
                  />
                  <ToggleRow
                    label="Abonnement autorisé"
                    hint="Permet aux abonnés de souscrire ou renouveler une formule depuis leur espace. Désactivé, la page « Mon abonnement » affiche uniquement l'abonnement courant et invite à contacter le support."
                    checked={form.subscriberSubscriptionEnabled !== false}
                    onChange={(checked) => {
                      const newForm = { ...form, subscriberSubscriptionEnabled: checked };
                      setForm(newForm);
                      void saveImmediate(newForm);
                    }}
                  />
                </div>
              </Section>

              <Section icon={Layers} title="Types d'éditions" description="Formats et nomenclature des éditions.">
                <div className="flex items-center justify-between gap-4">
                  <div className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{editionTypes.length}</span> type(s) configuré(s).
                  </div>
                  <Button variant="outline" onClick={() => setAdminSection("edition-types")}>
                    Gérer les types
                  </Button>
                </div>
              </Section>

              <Section icon={Sparkles} title="Fournisseur de fonctionnalités" description="Activez les capacités IA appliquées au traitement des éditions.">
                <div className="space-y-5">
                  <Field label="Fournisseur OCR" hint="Moteur d'extraction du texte des PDFs">
                    <Select
                      value={form.editionOcrProvider}
                      onValueChange={(val) =>
                        setForm((prev) => ({
                          ...prev,
                          editionOcrProvider: val as typeof prev.editionOcrProvider,
                        }))
                      }
                    >
                      <SelectTrigger className="h-10 max-w-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Désactivé</SelectItem>
                        <SelectItem value="google-vision">Google Vision</SelectItem>
                        <SelectItem value="openai">OpenAI Vision</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field label="Fournisseur d'analyse" hint="LLM pour analyse sémantique et résumé">
                    <Select
                      value={form.editionAnalysisProvider}
                      onValueChange={(val) =>
                        setForm((prev) => ({
                          ...prev,
                          editionAnalysisProvider: val as typeof prev.editionAnalysisProvider,
                        }))
                      }
                    >
                      <SelectTrigger className="h-10 max-w-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Désactivé</SelectItem>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="xai">xAI / Grok</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field label="Fournisseur d'email actif" hint="Service utilisé pour l'envoi des emails transactionnels">
                    <Select
                      value={form.mailProvider}
                      onValueChange={(val) =>
                        setForm((prev) => ({ ...prev, mailProvider: val as typeof prev.mailProvider }))
                      }
                    >
                      <SelectTrigger className="h-10 max-w-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gmail">Gmail (SMTP)</SelectItem>
                        <SelectItem value="mailersend">MailerSend</SelectItem>
                        <SelectItem value="resend">Resend</SelectItem>
                      </SelectContent>
                    </Select>
                  </Field>

                  <div className="rounded-xl border border-border/60 bg-secondary/20 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-medium text-foreground">Lecture audio (TTS)</div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Synthèse vocale des éditions via OpenAI TTS.
                        </p>
                      </div>
                      <Switch
                        checked={form.editionAudioEnabled}
                        onCheckedChange={(checked) => {
                          const newForm = { ...form, editionAudioEnabled: checked };
                          setForm(newForm);
                          void saveImmediate(newForm);
                        }}
                      />
                    </div>
                    {form.editionAudioEnabled && (
                      <>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <Field label="Modèle TTS">
                            <Input
                              className="h-9 text-sm"
                              placeholder="tts-1-hd"
                              value={form.editionAudioModel}
                              onChange={(e) =>
                                setForm((prev) => ({ ...prev, editionAudioModel: e.target.value }))
                              }
                            />
                          </Field>
                          <Field label="Voix">
                            <Input
                              className="h-9 text-sm"
                              placeholder="alloy, nova, shimmer"
                              value={form.editionAudioVoice}
                              onChange={(e) =>
                                setForm((prev) => ({ ...prev, editionAudioVoice: e.target.value }))
                              }
                            />
                          </Field>
                        </div>
                        <div className="flex justify-end pt-1">
                          <Button
                            size="sm"
                            className="bg-ct-green text-white hover:bg-ct-green-light"
                            onClick={() => saveSettings()}
                          >
                            Valider
                          </Button>
                        </div>
                      </>
                    )}
                  </div>

                  <ToggleRow
                    label="Recherche IA (sémantique)"
                    hint="Recherche par sens plutôt que par mots-clés"
                    checked={form.editionAiSearchEnabled}
                    onChange={(checked) => {
                      const newForm = { ...form, editionAiSearchEnabled: checked };
                      setForm(newForm);
                      void saveImmediate(newForm);
                    }}
                    icon={Search}
                  />

                  {aiProvidersDirty && (
                    <div className="flex justify-end pt-2">
                      <Button
                        size="sm"
                        className="bg-ct-green text-white hover:bg-ct-green-light"
                        disabled={saveStatus === "saving"}
                        onClick={() => saveSettings()}
                      >
                        {saveStatus === "saving" ? "Enregistrement…" : "Enregistrer"}
                      </Button>
                    </div>
                  )}
                </div>
              </Section>
            </>
          )}

          {activeTab === "finances" && <AdminFinances embedded />}

          {activeTab === "api" && (
            <>
              <Section icon={Brain} title="Fournisseurs IA" description="Clés API et tests de connectivité.">
                <div className="space-y-3">
                  {(
                    [
                      { key: "openai", label: "OpenAI", description: "GPT, Whisper, TTS, DALL·E" },
                      {
                        key: "google-vision",
                        keyInput: "googleVision" as const,
                        label: "Google Vision",
                        description: "OCR et analyse d'images",
                      },
                      { key: "xai", label: "xAI / Grok", description: "Grok LLM par xAI" },
                    ] as Array<{
                      key: "openai" | "google-vision" | "xai";
                      keyInput?: keyof typeof keyInputs;
                      label: string;
                      description: string;
                    }>
                  ).map(({ key, keyInput, label, description }) => {
                    const inputKey = (keyInput ?? key) as keyof typeof keyInputs;
                    const providerKey = key === "google-vision" ? "googleVision" : key;
                    const cfg = form.aiProviders?.[providerKey as keyof typeof form.aiProviders] ?? { enabled: false, keyConfigured: false };
                    const test = aiTests[key];
                    const helpDoc =
                      key === "openai"
                        ? OPENAI_DOC
                        : key === "google-vision"
                          ? GOOGLE_VISION_DOC
                          : XAI_DOC;
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-border/80"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-foreground">{label}</span>
                              <ApiHelpDialog doc={helpDoc} />
                              {cfg.keyConfigured ? (
                                <Badge
                                  variant="outline"
                                  className="gap-1 border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                                >
                                  <CheckCircle2 className="h-3 w-3" /> Configuré
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="gap-1 border-amber-200 bg-amber-50 text-[10px] text-amber-700"
                                >
                                  <XCircle className="h-3 w-3" /> Clé manquante
                                </Badge>
                              )}
                            </div>
                            <div className="mt-0.5 text-xs text-muted-foreground">{description}</div>
                            {test.status === "ok" && test.result && (
                              <div className="mt-2 flex items-center gap-1 text-xs text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" />
                                Connexion OK · {test.result.latencyMs} ms
                                {test.result.model ? ` · ${test.result.model}` : ""}
                              </div>
                            )}
                            {test.status === "error" && test.result && (
                              <div className="mt-2 flex items-center gap-1 text-xs text-rose-600">
                                <XCircle className="h-3 w-3" />
                                {test.result.error}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <Switch
                              checked={cfg.enabled}
                              onCheckedChange={(checked) => {
                                const newProviders = { ...(form.aiProviders ?? {}), [providerKey]: { ...cfg, enabled: checked } };
                                const newForm = { ...form, aiProviders: newProviders };
                                setForm(newForm);
                                void saveImmediate(newForm);
                              }}
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              disabled={test.status === "testing"}
                              onClick={() => testProvider(key)}
                            >
                              {test.status === "testing" ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                "Tester"
                              )}
                            </Button>
                          </div>
                        </div>

                        {editingKey === key ? (
                          <div className="mt-3 flex gap-2">
                            <Input
                              type="password"
                              placeholder={`Nouvelle clé API ${label}`}
                              className="h-9 text-xs"
                              value={keyInputs[inputKey]}
                              onChange={(e) =>
                                setKeyInputs((prev) => ({ ...prev, [inputKey]: e.target.value }))
                              }
                              autoFocus
                              autoComplete="new-password"
                              data-1p-ignore
                              data-lpignore="true"
                              spellCheck={false}
                            />
                            <Button
                              size="sm"
                              className="h-9 bg-ct-green text-white hover:bg-ct-green-light"
                              onClick={() => saveSettings()}
                            >
                              Valider
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-9 text-xs"
                              onClick={() => setEditingKey(null)}
                            >
                              Annuler
                            </Button>
                          </div>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="mt-2 h-7 gap-1 text-xs text-muted-foreground hover:text-foreground"
                            onClick={() => setEditingKey(key)}
                          >
                            <KeyRound className="h-3 w-3" />
                            {cfg.keyConfigured ? "Modifier la clé API" : "Ajouter une clé API"}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Section>

              <Section icon={Mail} title="Fournisseurs d'email" description="Services d'envoi d'emails transactionnels.">
                <div className="space-y-3">
                  <EmailProviderCard
                    title="MailerSend"
                    providerKey="mailersend"
                    isActive={form.mailProvider === "mailersend"}
                    test={emailTests.mailersend}
                    isEditing={editingKey === "mailersend"}
                    onEdit={() => setEditingKey("mailersend")}
                    onCancel={() => setEditingKey(null)}
                    onSave={saveSettings}
                    onTest={() => {
                      setTestingProvider("mailersend");
                      setTestRecipientEmail(currentAdmin?.email || "");
                      setTestModalOpen(true);
                    }}
                    hasConfig={Boolean(settings.mailersendApiKey)}
                    helpDoc={MAILERSEND_DOC}
                  >
                    <Field label="Clé API MailerSend">
                      <Input
                        type="password"
                        className="h-9 text-sm"
                        value={keyInputs.mailersendApiKey}
                        onChange={(e) =>
                          setKeyInputs((prev) => ({ ...prev, mailersendApiKey: e.target.value }))
                        }
                        placeholder="mlsn.xxxxx"
                        autoComplete="new-password"
                      />
                    </Field>
                    <Field label="Email d'expédition">
                      <Input
                        className="h-9 text-sm"
                        value={form.mailersendSenderEmail || ""}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, mailersendSenderEmail: e.target.value }))
                        }
                        placeholder="noreply@cameroontribune.cm"
                      />
                    </Field>
                    <Field label="Nom d'expédition">
                      <Input
                        className="h-9 text-sm"
                        value={form.mailersendSenderName || ""}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, mailersendSenderName: e.target.value }))
                        }
                        placeholder="Cameroon Tribune"
                      />
                    </Field>
                  </EmailProviderCard>

                  <EmailProviderCard
                    title="Resend"
                    providerKey="resend"
                    isActive={form.mailProvider === "resend"}
                    test={emailTests.resend}
                    isEditing={editingKey === "resend"}
                    onEdit={() => setEditingKey("resend")}
                    onCancel={() => setEditingKey(null)}
                    onSave={saveSettings}
                    onTest={() => {
                      setTestingProvider("resend");
                      setTestRecipientEmail(currentAdmin?.email || "");
                      setTestModalOpen(true);
                    }}
                    hasConfig={Boolean(settings.resendApiKey)}
                    helpDoc={RESEND_DOC}
                  >
                    <Field label="Clé API Resend">
                      <Input
                        type="password"
                        className="h-9 text-sm"
                        value={keyInputs.resendApiKey}
                        onChange={(e) =>
                          setKeyInputs((prev) => ({ ...prev, resendApiKey: e.target.value }))
                        }
                        placeholder="re_xxxxx"
                        autoComplete="new-password"
                      />
                    </Field>
                    <Field label="Email d'expédition">
                      <Input
                        className="h-9 text-sm"
                        value={form.resendSenderEmail || ""}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, resendSenderEmail: e.target.value }))
                        }
                        placeholder="noreply@resend.dev"
                      />
                    </Field>
                    <Field label="Nom d'expédition">
                      <Input
                        className="h-9 text-sm"
                        value={form.resendSenderName || ""}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, resendSenderName: e.target.value }))
                        }
                        placeholder="Cameroon Tribune"
                      />
                    </Field>
                  </EmailProviderCard>

                  <EmailProviderCard
                    title="Gmail (SMTP)"
                    providerKey="gmail"
                    isActive={form.mailProvider === "gmail"}
                    test={emailTests.gmail}
                    isEditing={editingKey === "gmail"}
                    onEdit={() => setEditingKey("gmail")}
                    onCancel={() => setEditingKey(null)}
                    onSave={saveSettings}
                    onTest={() => {
                      setTestingProvider("gmail");
                      setTestRecipientEmail(currentAdmin?.email || "");
                      setTestModalOpen(true);
                    }}
                    hasConfig={Boolean(settings.gmailUser)}
                    helpDoc={GMAIL_DOC}
                  >
                    <Field label="Adresse email">
                      <Input
                        className="h-9 text-sm"
                        value={form.gmailUser || ""}
                        onChange={(e) =>
                          setForm((prev) => ({ ...prev, gmailUser: e.target.value }))
                        }
                        placeholder="example@gmail.com"
                      />
                    </Field>
                    <Field label="Mot de passe d'application">
                      <Input
                        type="password"
                        className="h-9 text-sm"
                        value={keyInputs.gmailPassword}
                        onChange={(e) =>
                          setKeyInputs((prev) => ({ ...prev, gmailPassword: e.target.value }))
                        }
                        placeholder="xxxx xxxx xxxx xxxx"
                        autoComplete="new-password"
                      />
                    </Field>
                  </EmailProviderCard>
                </div>
              </Section>

              <Section
                icon={Bell}
                title="Notifications push (Firebase)"
                titleAccessory={<ApiHelpDialog doc={FIREBASE_DOC} size="md" />}
                description="Envoyez les mêmes notifications que par email vers le web (PWA), Android et iOS via Firebase Cloud Messaging."
              >
                <div className="space-y-4">
                  <div
                    className={cn(
                      "flex items-start justify-between gap-4 rounded-xl border p-4 transition-colors",
                      form.pushNotificationsEnabled
                        ? "border-ct-green/40 bg-ct-green/[0.04]"
                        : "border-border bg-card"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground">
                        Activer les notifications push
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Toute notification email envoyée déclenchera également une notification push
                        si l&apos;abonné a enregistré un appareil compatible.
                      </p>
                    </div>
                    <Switch
                      checked={Boolean(form.pushNotificationsEnabled)}
                      onCheckedChange={(checked) => {
                        const newForm = { ...form, pushNotificationsEnabled: checked };
                        setForm(newForm);
                        void saveImmediate(newForm);
                      }}
                    />
                  </div>

                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        Compte de service Firebase Admin (serveur)
                      </span>
                      <Badge
                        variant="outline"
                        className="gap-1 border-amber-200 bg-amber-50 text-[10px] text-amber-700"
                      >
                        Privé
                      </Badge>
                    </div>
                    <p className="mb-4 text-xs text-muted-foreground">
                      Issu du JSON téléchargé via Project settings → Service accounts → Generate
                      private key.
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="Project ID">
                        <Input
                          className="h-9 text-sm"
                          value={form.firebaseProjectId || ""}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, firebaseProjectId: e.target.value }))
                          }
                          placeholder="cameroon-tribune"
                        />
                      </Field>
                      <Field label="Client Email">
                        <Input
                          className="h-9 text-sm"
                          value={form.firebaseClientEmail || ""}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, firebaseClientEmail: e.target.value }))
                          }
                          placeholder="firebase-adminsdk-xxx@projet.iam.gserviceaccount.com"
                        />
                      </Field>
                      <div className="sm:col-span-2">
                        <Field
                          label="Private Key"
                          hint="Conservez les retours à la ligne (\n) tels qu'ils sont dans le JSON."
                        >
                          <textarea
                            className="min-h-[110px] w-full resize-y rounded-md border border-input bg-background px-3 py-2 font-mono text-[11px] leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                            value={form.firebasePrivateKey || ""}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                firebasePrivateKey: e.target.value,
                              }))
                            }
                            placeholder={"-----BEGIN PRIVATE KEY-----\\nMIIEv..."}
                            spellCheck={false}
                            autoComplete="off"
                          />
                        </Field>
                      </div>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <Button
                        size="sm"
                        className="bg-ct-green text-white hover:bg-ct-green-light"
                        onClick={() => saveSettings()}
                      >
                        Valider
                      </Button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        Configuration Web (firebaseConfig)
                      </span>
                      <Badge
                        variant="outline"
                        className="gap-1 border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                      >
                        Public
                      </Badge>
                    </div>
                    <p className="mb-4 text-xs text-muted-foreground">
                      Project settings → onglet General → Your apps → app Web → copiez l&apos;objet
                      firebaseConfig.
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="apiKey (Web)">
                        <Input
                          className="h-9 text-sm"
                          value={form.firebaseWebApiKey || ""}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, firebaseWebApiKey: e.target.value }))
                          }
                          placeholder="AIzaSy..."
                          autoComplete="off"
                        />
                      </Field>
                      <Field label="authDomain">
                        <Input
                          className="h-9 text-sm"
                          value={form.firebaseAuthDomain || ""}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, firebaseAuthDomain: e.target.value }))
                          }
                          placeholder="projet.firebaseapp.com"
                        />
                      </Field>
                      <Field label="appId">
                        <Input
                          className="h-9 text-sm"
                          value={form.firebaseAppId || ""}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, firebaseAppId: e.target.value }))
                          }
                          placeholder="1:123456789:web:abcdef"
                        />
                      </Field>
                      <Field label="messagingSenderId">
                        <Input
                          className="h-9 text-sm"
                          value={form.firebaseMessagingSenderId || ""}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              firebaseMessagingSenderId: e.target.value,
                            }))
                          }
                          placeholder="123456789"
                        />
                      </Field>
                      <Field label="storageBucket">
                        <Input
                          className="h-9 text-sm"
                          value={form.firebaseStorageBucket || ""}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              firebaseStorageBucket: e.target.value,
                            }))
                          }
                          placeholder="projet.appspot.com"
                        />
                      </Field>
                      <Field
                        label="VAPID Key (Web Push)"
                        hint="Project settings → Cloud Messaging → Web Push certificates → Generate."
                      >
                        <Input
                          className="h-9 text-sm"
                          value={form.firebaseVapidKey || ""}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, firebaseVapidKey: e.target.value }))
                          }
                          placeholder="BNxXxxXXxxXXxxXX..."
                          autoComplete="off"
                        />
                      </Field>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <Button
                        size="sm"
                        className="bg-ct-green text-white hover:bg-ct-green-light"
                        onClick={() => saveSettings()}
                      >
                        Valider
                      </Button>
                    </div>
                  </div>
                </div>
              </Section>

              <div id="payment-providers" className="scroll-mt-24">
                <Section
                  icon={Wallet}
                  title="Fournisseurs de paiement"
                  description="Identifiants API des passerelles utilisées sur la page d'achat des éditions."
                >
                  <PaymentProvidersConfig
                    form={form}
                    setForm={setForm}
                    onSave={() => saveSettings()}
                  />
                </Section>
              </div>
            </>
          )}

          {activeTab === "security" && (
            <>
              <Section icon={Shield} title="Sécurité & limites" description="Contrôle d'accès et politiques.">
                <div className="divide-y divide-border">
                  <div className="flex items-center justify-between py-3">
                    <div>
                      <div className="text-sm font-medium text-foreground">
                        Limite d&apos;appareils par abonné
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Nombre maximum d&apos;appareils actifs simultanément
                      </div>
                    </div>
                    <Input
                      value={String(form.deviceLimit)}
                      onChange={(e) =>
                        setForm((v) => ({
                          ...v,
                          deviceLimit: Number(e.target.value.replace(/[^\d]/g, "")) || 0,
                        }))
                      }
                      className="h-9 w-20 text-center"
                    />
                    <Button
                      size="sm"
                      className="ml-2 bg-ct-green text-white hover:bg-ct-green-light"
                      onClick={() => saveSettings()}
                    >
                      Valider
                    </Button>
                  </div>
                  <ToggleRow
                    label="Blocage automatique"
                    hint="Bloquer le compte si la limite est dépassée"
                    checked={form.autoBlock}
                    onChange={(checked) => {
                      const newForm = { ...form, autoBlock: checked };
                      setForm(newForm);
                      void saveImmediate(newForm);
                    }}
                  />
                  <ToggleRow
                    label="2FA obligatoire pour les administrateurs"
                    hint="Tous les comptes admin doivent activer le 2FA"
                    checked={form.twoFactorForAdmins}
                    onChange={(checked) => {
                      const newForm = { ...form, twoFactorForAdmins: checked };
                      setForm(newForm);
                      void saveImmediate(newForm);
                    }}
                  />
                  <ToggleRow
                    label="Watermarking PDF"
                    hint="Filigrane de sécurité ajouté lors de la lecture"
                    checked={form.watermarkPdf}
                    onChange={(checked) => {
                      const newForm = { ...form, watermarkPdf: checked };
                      setForm(newForm);
                      void saveImmediate(newForm);
                    }}
                  />
                </div>
              </Section>

              <Section icon={KeyRound} title="Authentification à deux facteurs (2FA)" description="Protection supplémentaire pour votre compte.">
                {is2FAEnabled ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                      <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
                      <div>
                        <div className="text-sm font-semibold text-emerald-800">2FA activé</div>
                        <div className="text-xs text-emerald-700">
                          Votre compte est protégé par l&apos;authentification à deux facteurs.
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      onClick={disable2FA}
                      disabled={twoFALoading}
                      className="border-rose-200 text-rose-600 hover:bg-rose-50"
                    >
                      {twoFALoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <ShieldOff className="mr-2 h-4 w-4" />
                      )}
                      Désactiver le 2FA
                    </Button>
                  </div>
                ) : twoFASetup ? (
                  <div className="space-y-5">
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                      Scannez ce QR code avec votre application d&apos;authentification (Google Authenticator,
                      Authy, etc.).
                    </div>
                    <div className="flex justify-center">
                      <img
                        src={twoFASetup.qrCode}
                        alt="QR Code 2FA"
                        className="h-48 w-48 rounded-xl border border-border bg-white p-2"
                      />
                    </div>
                    <div className="rounded-xl bg-secondary/40 p-3">
                      <p className="mb-1 text-xs text-muted-foreground">Clé secrète (saisie manuelle)&nbsp;:</p>
                      <code className="select-all font-mono text-sm font-semibold text-foreground">
                        {twoFASetup.secret}
                      </code>
                    </div>
                    <Field label="Code de vérification">
                      <div className="flex gap-2">
                        <Input
                          value={twoFAConfirmCode}
                          onChange={(e) =>
                            setTwoFAConfirmCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                          placeholder="000000"
                          className="h-10 w-32 text-center font-mono text-lg tracking-widest"
                          maxLength={6}
                        />
                        <Button
                          onClick={confirm2FA}
                          disabled={twoFALoading || twoFAConfirmCode.length !== 6}
                          className="bg-ct-green font-semibold text-white hover:bg-ct-green-light"
                        >
                          {twoFALoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Activer
                        </Button>
                      </div>
                    </Field>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setTwoFASetup(null);
                        setTwoFAConfirmCode("");
                      }}
                    >
                      Annuler
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Ajoutez une couche de sécurité supplémentaire à votre compte administrateur.
                    </p>
                    <Button onClick={initiate2FASetup} disabled={twoFALoading} variant="outline">
                      {twoFALoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Shield className="mr-2 h-4 w-4" />
                      )}
                      Configurer le 2FA
                    </Button>
                  </div>
                )}
              </Section>
            </>
          )}
        </motion.div>
      </div>

      <Dialog open={testModalOpen} onOpenChange={setTestModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tester la configuration</DialogTitle>
            <DialogDescription>
              Un email de test sera envoyé via{" "}
              {testingProvider === "gmail"
                ? "Gmail"
                : testingProvider === "resend"
                  ? "Resend"
                  : "MailerSend"}
              .
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <Field label="Adresse email de réception">
              <Input
                type="email"
                placeholder="votre@email.com"
                value={testRecipientEmail}
                onChange={(e) => setTestRecipientEmail(e.target.value)}
                autoComplete="off"
                className="h-10"
              />
            </Field>
          </div>
          <DialogFooter className="gap-2 sm:justify-end">
            <Button variant="ghost" onClick={() => setTestModalOpen(false)}>
              Annuler
            </Button>
            <Button
              className="bg-ct-green text-white hover:bg-ct-green-light"
              onClick={testEmailProvider}
              disabled={!testRecipientEmail || !testRecipientEmail.includes("@")}
            >
              Envoyer le test
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  description,
  titleAccessory,
  children,
  defaultOpen = false,
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
  titleAccessory?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();
  return (
    <Card className="border-border/60 shadow-sm">
      <CardContent className="p-0">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={contentId}
          className="flex w-full items-start gap-3 px-6 py-4 text-left transition-colors hover:bg-muted/30"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ct-green/10 text-ct-green">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">{title}</h2>
              {titleAccessory}
            </div>
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
          <ChevronDown
            className={cn(
              "mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </button>
        <div
          id={contentId}
          className={cn(
            "grid transition-[grid-template-rows] duration-200 ease-out",
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          )}
        >
          <div className="overflow-hidden">
            <div className="border-t border-border/60 px-6 pb-5 pt-4">{children}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-foreground">{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
  icon: Icon,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon?: React.ElementType;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
          {label}
        </div>
        {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function PaymentProvidersConfig({
  form,
  setForm,
  onSave,
}: {
  form: import("@/lib/data").PlatformSettings;
  setForm: React.Dispatch<React.SetStateAction<import("@/lib/data").PlatformSettings>>;
  onSave: () => void;
}) {
  const DEFAULT_PAYMENT_CONFIGS: import("@/lib/data").PaymentProviderConfigs = {
    intouch: { apiKey: "", merchantId: "" },
    smobilePay: { apiKey: "", merchantId: "" },
    orangeMoneyApi: { apiKey: "", merchantId: "" },
    mtnMomoApi: { apiKey: "", subscriptionKey: "", userId: "" },
    stripe: { publishableKey: "", secretKey: "" },
  };
  const cfg: import("@/lib/data").PaymentProviderConfigs = {
    ...DEFAULT_PAYMENT_CONFIGS,
    ...(form.paymentProviderConfigs ?? {}),
    intouch: { ...DEFAULT_PAYMENT_CONFIGS.intouch, ...(form.paymentProviderConfigs?.intouch ?? {}) },
    smobilePay: { ...DEFAULT_PAYMENT_CONFIGS.smobilePay, ...(form.paymentProviderConfigs?.smobilePay ?? {}) },
    orangeMoneyApi: { ...DEFAULT_PAYMENT_CONFIGS.orangeMoneyApi, ...(form.paymentProviderConfigs?.orangeMoneyApi ?? {}) },
    mtnMomoApi: { ...DEFAULT_PAYMENT_CONFIGS.mtnMomoApi, ...(form.paymentProviderConfigs?.mtnMomoApi ?? {}) },
    stripe: { ...DEFAULT_PAYMENT_CONFIGS.stripe, ...(form.paymentProviderConfigs?.stripe ?? {}) },
  };

  function update<P extends keyof import("@/lib/data").PaymentProviderConfigs>(
    provider: P,
    patch: Partial<import("@/lib/data").PaymentProviderConfigs[P]>
  ) {
    setForm((prev) => {
      const base: import("@/lib/data").PaymentProviderConfigs = {
        ...DEFAULT_PAYMENT_CONFIGS,
        ...(prev.paymentProviderConfigs ?? {}),
        intouch: { ...DEFAULT_PAYMENT_CONFIGS.intouch, ...(prev.paymentProviderConfigs?.intouch ?? {}) },
        smobilePay: { ...DEFAULT_PAYMENT_CONFIGS.smobilePay, ...(prev.paymentProviderConfigs?.smobilePay ?? {}) },
        orangeMoneyApi: { ...DEFAULT_PAYMENT_CONFIGS.orangeMoneyApi, ...(prev.paymentProviderConfigs?.orangeMoneyApi ?? {}) },
        mtnMomoApi: { ...DEFAULT_PAYMENT_CONFIGS.mtnMomoApi, ...(prev.paymentProviderConfigs?.mtnMomoApi ?? {}) },
        stripe: { ...DEFAULT_PAYMENT_CONFIGS.stripe, ...(prev.paymentProviderConfigs?.stripe ?? {}) },
      };
      return {
        ...prev,
        paymentProviderConfigs: {
          ...base,
          [provider]: { ...base[provider], ...patch },
        },
      };
    });
  }

  const cards: Array<{
    title: string;
    badge?: string;
    children: React.ReactNode;
  }> = [
      {
        title: "S-Money / SmobilePay (Maviance)",
        badge: "Orange Money · MTN MoMo",
        children: (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="API Key">
              <Input
                className="h-9 text-sm"
                value={cfg.smobilePay.apiKey}
                onChange={(e) => update("smobilePay", { apiKey: e.target.value })}
                placeholder="sk_smb_..."
                autoComplete="off"
              />
            </Field>
            <Field label="Merchant ID">
              <Input
                className="h-9 text-sm"
                value={cfg.smobilePay.merchantId}
                onChange={(e) => update("smobilePay", { merchantId: e.target.value })}
                placeholder="MERCHANT_ID"
              />
            </Field>
          </div>
        ),
      },
      {
        title: "InTouch",
        badge: "Orange Money · MTN MoMo",
        children: (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="API Key">
              <Input
                className="h-9 text-sm"
                value={cfg.intouch.apiKey}
                onChange={(e) => update("intouch", { apiKey: e.target.value })}
                placeholder="sk_intouch_..."
                autoComplete="off"
              />
            </Field>
            <Field label="Merchant ID">
              <Input
                className="h-9 text-sm"
                value={cfg.intouch.merchantId}
                onChange={(e) => update("intouch", { merchantId: e.target.value })}
                placeholder="MERCHANT_ID"
              />
            </Field>
          </div>
        ),
      },
      {
        title: "Orange Money API",
        badge: "Orange Money",
        children: (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="API Key">
              <Input
                className="h-9 text-sm"
                value={cfg.orangeMoneyApi.apiKey}
                onChange={(e) => update("orangeMoneyApi", { apiKey: e.target.value })}
                placeholder="om_live_..."
                autoComplete="off"
              />
            </Field>
            <Field label="Merchant ID">
              <Input
                className="h-9 text-sm"
                value={cfg.orangeMoneyApi.merchantId}
                onChange={(e) => update("orangeMoneyApi", { merchantId: e.target.value })}
                placeholder="MERCHANT_ID"
              />
            </Field>
          </div>
        ),
      },
      {
        title: "MTN Mobile Money API",
        badge: "MTN MoMo",
        children: (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="API Key">
              <Input
                className="h-9 text-sm"
                value={cfg.mtnMomoApi.apiKey}
                onChange={(e) => update("mtnMomoApi", { apiKey: e.target.value })}
                placeholder="mtn_live_..."
                autoComplete="off"
              />
            </Field>
            <Field label="Subscription Key">
              <Input
                className="h-9 text-sm"
                value={cfg.mtnMomoApi.subscriptionKey}
                onChange={(e) => update("mtnMomoApi", { subscriptionKey: e.target.value })}
                placeholder="abcdef123456..."
                autoComplete="off"
              />
            </Field>
            <Field label="User ID">
              <Input
                className="h-9 text-sm"
                value={cfg.mtnMomoApi.userId}
                onChange={(e) => update("mtnMomoApi", { userId: e.target.value })}
                placeholder="uuid"
              />
            </Field>
          </div>
        ),
      },
      {
        title: "Stripe",
        badge: "Carte bancaire",
        children: (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Publishable Key">
              <Input
                className="h-9 text-sm"
                value={cfg.stripe.publishableKey}
                onChange={(e) => update("stripe", { publishableKey: e.target.value })}
                placeholder="pk_live_..."
                autoComplete="off"
              />
            </Field>
            <Field label="Secret Key">
              <Input
                className="h-9 text-sm"
                type="password"
                value={cfg.stripe.secretKey}
                onChange={(e) => update("stripe", { secretKey: e.target.value })}
                placeholder="sk_live_..."
                autoComplete="off"
              />
            </Field>
          </div>
        ),
      },
    ];

  return (
    <div className="space-y-4">
      {cards.map((c) => (
        <div key={c.title} className="rounded-xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-foreground">{c.title}</span>
            {c.badge && (
              <Badge
                variant="outline"
                className="gap-1 border-slate-200 bg-slate-50 text-[10px] text-slate-600"
              >
                {c.badge}
              </Badge>
            )}
          </div>
          {c.children}
          <div className="mt-3 flex justify-end">
            <Button
              size="sm"
              className="bg-ct-green text-white hover:bg-ct-green-light"
              onClick={onSave}
            >
              Valider
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function EmailProviderCard({
  title,
  providerKey,
  isActive,
  test,
  isEditing,
  onEdit,
  onCancel,
  onSave,
  onTest,
  hasConfig,
  helpDoc,
  children,
}: {
  title: string;
  providerKey: "gmail" | "mailersend" | "resend";
  isActive: boolean;
  test: any;
  isEditing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  onTest: () => void;
  hasConfig: boolean;
  helpDoc?: import("@/components/admin/ApiHelpDialog").ApiDocContent;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-4 transition-colors",
        isActive ? "border-ct-green/60 bg-ct-green/[0.04]" : "border-border"
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">{title}</span>
          {helpDoc && <ApiHelpDialog doc={helpDoc} />}
          {isActive && (
            <Badge
              variant="outline"
              className="border-ct-green/40 bg-ct-green/10 text-[10px] text-ct-green"
            >
              Actif
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {test?.status === "ok" && (
            <span className="flex items-center gap-1 text-[11px] text-emerald-700">
              <CheckCircle2 className="h-3 w-3" /> OK · {test.latencyMs}&nbsp;ms
            </span>
          )}
          {test?.status === "error" && (
            <span className="flex items-center gap-1 text-[11px] text-rose-600">
              <XCircle className="h-3 w-3" /> Erreur
            </span>
          )}
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            disabled={test?.status === "testing"}
            onClick={onTest}
          >
            {test?.status === "testing" ? <Loader2 className="h-3 w-3 animate-spin" /> : "Tester"}
          </Button>
        </div>
      </div>

      {isEditing ? (
        <div className="mt-4 space-y-3">
          {children}
          <div className="flex gap-2 pt-1">
            <Button
              size="sm"
              className="h-9 bg-ct-green text-white hover:bg-ct-green-light"
              onClick={onSave}
            >
              Valider
            </Button>
            <Button size="sm" variant="ghost" className="h-9 text-xs" onClick={onCancel}>
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        <Button
          size="sm"
          variant="ghost"
          className="mt-2 h-7 gap-1 text-xs text-muted-foreground hover:text-foreground"
          onClick={onEdit}
        >
          <KeyRound className="h-3 w-3" />
          {hasConfig ? "Modifier la configuration" : "Ajouter une configuration"}
        </Button>
      )}
    </div>
  );
}
