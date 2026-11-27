"use client";

import React, { useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { getCachedClientIp } from "@/lib/client-ip";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  Cpu,
  Globe,
  Info,
  Loader2,
  MapPin,
  Monitor,
  RefreshCcw,
  Smartphone,
  Tablet,
  Trash2,
  User,
  Wifi,
  WifiOff,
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
import { useApp } from "@/contexts/AppContext";
import { formatDateTime, getInitials } from "@/lib/data";
import type { Device } from "@/lib/data";

type Props = { subscriberId: string };

type PendingAction =
  | { type: "delete"; device: Device }
  | { type: "reset-all" }
  | null;

export default function AdminSubscriberDevices({ subscriberId }: Props) {
  const router = useRouter();
  const { subscribers, devices, settings, currentAdmin, persistEntity, refreshData } = useApp();

  const subscriber = useMemo(
    () => subscribers.find((s) => s.id === subscriberId) ?? null,
    [subscribers, subscriberId]
  );

  const safeDevices = Array.isArray(devices) ? devices : [];
  const subscriberDevices = useMemo(
    () => safeDevices.filter((d) => d.subscriberId === subscriberId),
    [safeDevices, subscriberId]
  );

  const effectiveLimit = settings?.deviceLimit ?? 3;

  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [detailDevice, setDetailDevice] = useState<Device | null>(null);
  const [geoData, setGeoData] = useState<Record<string, unknown> | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [busyDeviceId, setBusyDeviceId] = useState<string | null>(null);
  const [resetQuotaBusy, setResetQuotaBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  // ── Delete single device ─────────────────────────────────────────────────────
  async function confirmDeleteDevice() {
    if (pendingAction?.type !== "delete") return;
    const { device } = pendingAction;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/devices/admin/${encodeURIComponent(device.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("delete-failed");

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: `Suppression appareil : ${device.name} (${device.browser})`,
        target: subscriber?.email ?? subscriberId,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success(`Appareil "${device.name}" supprimé.`);
      setPendingAction(null);
    } catch (error) {
      console.error("[deleteDevice]", error);
      toast.error("Échec de la suppression.");
    } finally {
      setActionBusy(false);
    }
  }

  // ── Block / unblock device ───────────────────────────────────────────────────
  async function toggleBlockDevice(device: Device) {
    const willBlock = !device.blocked;
    setBusyDeviceId(device.id);
    try {
      const res = await fetch("/api/devices/admin/block", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: device.id,
          blocked: willBlock,
          actor: `Admin (${currentAdmin?.role || "Support"})`,
        }),
      });
      if (!res.ok) throw new Error("block-failed");

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: willBlock
          ? `Blocage appareil : ${device.name} (${device.browser})`
          : `Déblocage appareil : ${device.name} (${device.browser})`,
        target: subscriber?.email ?? subscriberId,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success(willBlock ? `Appareil "${device.name}" bloqué.` : `Appareil "${device.name}" débloqué.`);
    } catch (error) {
      console.error("[toggleBlockDevice]", error);
      toast.error(device.blocked ? "Échec du déblocage." : "Échec du blocage.");
    } finally {
      setBusyDeviceId(null);
    }
  }

  // ── Reset all devices ────────────────────────────────────────────────────────
  async function confirmResetAll() {
    if (pendingAction?.type !== "reset-all") return;
    setActionBusy(true);
    try {
      const res = await fetch("/api/devices/admin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscriberId,
          actor: `Admin (${currentAdmin?.role || "Support"})`,
        }),
      });
      if (!res.ok) throw new Error("reset-failed");

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Réinitialisation totale des appareils",
        target: subscriber?.email ?? subscriberId,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success("Tous les appareils ont été supprimés.");
      setPendingAction(null);
    } catch (error) {
      console.error("[resetAll]", error);
      toast.error("Échec de la réinitialisation.");
    } finally {
      setActionBusy(false);
    }
  }

  // ── Reset quota 7j ───────────────────────────────────────────────────────────
  async function resetQuota() {
    setResetQuotaBusy(true);
    try {
      const res = await fetch("/api/devices/admin/reset-quota", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subscriberId,
          actor: `Admin (${currentAdmin?.role || "Support"})`,
        }),
      });
      if (!res.ok) throw new Error("reset-quota-failed");

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Réinitialisation quota révocation 7 jours",
        target: subscriber?.email ?? subscriberId,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success("Quota de révocation réinitialisé.");
    } catch (error) {
      console.error("[resetQuota]", error);
      toast.error("Échec de la réinitialisation du quota.");
    } finally {
      setResetQuotaBusy(false);
    }
  }

  function parseOS(ua: string): string {
    if (!ua) return "Inconnu";
    if (/Windows NT 10\.0/i.test(ua)) return "Windows 10 / 11";
    if (/Windows NT 6\.3/i.test(ua)) return "Windows 8.1";
    if (/Windows NT 6\.1/i.test(ua)) return "Windows 7";
    if (/Windows/i.test(ua)) return "Windows";
    const iosMatch = ua.match(/(?:iPhone|iPad).*OS (\d+[_\d]*)/i);
    if (iosMatch) return `${/ipad/i.test(ua) ? "iPadOS" : "iOS"} ${iosMatch[1].replace(/_/g, ".")}`;
    const androidMatch = ua.match(/Android (\d+\.?\d*)/i);
    if (androidMatch) return `Android ${androidMatch[1]}`;
    const macMatch = ua.match(/Mac OS X (\d+[_.]\d+)/i);
    if (macMatch) return `macOS ${macMatch[1].replace(/_/g, ".")}`;
    if (/Linux/i.test(ua)) return "Linux";
    if (/CrOS/i.test(ua)) return "Chrome OS";
    return "Inconnu";
  }

  const openDetail = useCallback(async (device: Device) => {
    setDetailDevice(device);
    setGeoData(null);
    if (!device.ip || device.ip === "—" || device.ip === "unknown") return;
    setGeoLoading(true);
    try {
      const res = await fetch("/api/devices/admin/geolocate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ip: device.ip }),
      });
      const data = await res.json().catch(() => null);
      if (data?.ok) setGeoData(data);
    } finally {
      setGeoLoading(false);
    }
  }, []);

  const usagePct = Math.min(100, Math.round((subscriberDevices.length / effectiveLimit) * 100));
  const usageColor =
    usagePct >= 100 ? "bg-red-500" : usagePct >= 66 ? "bg-amber-400" : "bg-ct-green";

  if (!subscriber) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Abonné introuvable.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── En-tête ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-muted-foreground"
          onClick={() => router.push(`/admin/abonnes/${subscriberId}`)}
        >
          <ArrowLeft className="h-4 w-4" />
          Fiche abonné
        </Button>
        <div className="flex h-5 w-px bg-border" />
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ct-green/10 text-xs font-bold text-ct-green">
            {getInitials(subscriber.name)}
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{subscriber.name}</p>
            <p className="text-xs text-muted-foreground">{subscriber.email}</p>
          </div>
        </div>
      </div>

      {/* ── KPI + actions globales ───────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-border/60">
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              {/* Quota visuel */}
              <div className="flex min-w-[200px] flex-1 flex-col gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-foreground flex items-center gap-1.5">
                    <Monitor className="h-4 w-4 text-ct-green" />
                    Appareils enregistrés
                  </span>
                  <span className="font-bold text-foreground">
                    {subscriberDevices.length}
                    <span className="font-normal text-muted-foreground"> / {effectiveLimit}</span>
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${usageColor}`}
                    style={{ width: `${usagePct}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {subscriberDevices.length >= effectiveLimit
                    ? "Quota atteint — l'abonné ne peut plus enregistrer de nouvel appareil."
                    : `${effectiveLimit - subscriberDevices.length} emplacement(s) disponible(s)`}
                </p>
              </div>

              {/* Actions globales */}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  disabled={resetQuotaBusy}
                  onClick={resetQuota}
                >
                  {resetQuotaBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCcw className="h-3.5 w-3.5" />
                  )}
                  Réinit. quota 7j
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-red-200 text-red-600 hover:bg-red-50"
                  disabled={subscriberDevices.length === 0}
                  onClick={() => setPendingAction({ type: "reset-all" })}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Tout supprimer
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Tableau des appareils ────────────────────────────────────────────── */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.07 }}>
        <Card className="overflow-hidden border-border/60 shadow-sm">
          <CardContent className="p-0">
            {subscriberDevices.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center text-muted-foreground">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">Aucun appareil enregistré</p>
                  <p className="mt-0.5 text-xs">
                    Cet abonné ne s'est pas encore connecté depuis un appareil ou tous ont été supprimés.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/60 bg-secondary/30">
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Type</th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Appareil</th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Navigateur</th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Adresse IP</th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Dernière activité</th>
                        <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Statut</th>
                        <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {subscriberDevices.map((device) => {
                        const Icon =
                          device.type === "mobile" ? Smartphone
                          : device.type === "tablet" ? Tablet
                          : Monitor;
                        const isBusy = busyDeviceId === device.id;

                        return (
                          <tr
                            key={device.id}
                            className={`transition-colors hover:bg-secondary/20 ${device.blocked ? "bg-red-50/40" : ""}`}
                          >
                            <td className="px-5 py-4">
                              <Icon className="h-4 w-4 text-muted-foreground" />
                            </td>
                            <td className="px-5 py-4">
                              <span className="font-medium text-foreground">{device.name}</span>
                            </td>
                            <td className="px-5 py-4 text-muted-foreground">{device.browser}</td>
                            <td className="px-5 py-4 font-mono text-xs text-muted-foreground">{device.ip || "—"}</td>
                            <td className="px-5 py-4 text-muted-foreground">{device.lastActive || "—"}</td>
                            <td className="px-5 py-4">
                              {device.blocked ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                                  <WifiOff className="h-3 w-3" />
                                  Bloqué
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                                  <Wifi className="h-3 w-3" />
                                  Actif
                                </span>
                              )}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="gap-1.5"
                                  onClick={() => openDetail(device)}
                                >
                                  <Info className="h-3.5 w-3.5" />
                                  Détails
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className={device.blocked
                                    ? "gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                    : "gap-1.5 border-amber-200 text-amber-700 hover:bg-amber-50"}
                                  disabled={isBusy}
                                  onClick={() => toggleBlockDevice(device)}
                                >
                                  {isBusy ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : device.blocked ? (
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  ) : (
                                    <Ban className="h-3.5 w-3.5" />
                                  )}
                                  {device.blocked ? "Débloquer" : "Bloquer"}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="gap-1.5 border-red-200 text-red-600 hover:bg-red-50"
                                  disabled={isBusy}
                                  onClick={() => setPendingAction({ type: "delete", device })}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Supprimer
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile card list */}
                <div className="md:hidden divide-y divide-border/40">
                  {subscriberDevices.map((device) => {
                    const Icon =
                      device.type === "mobile" ? Smartphone
                      : device.type === "tablet" ? Tablet
                      : Monitor;
                    const isBusy = busyDeviceId === device.id;

                    return (
                      <div
                        key={device.id}
                        className={`space-y-3 p-4 ${device.blocked ? "bg-red-50/40" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary">
                              <Icon className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-foreground">{device.name}</p>
                              <p className="text-xs text-muted-foreground">{device.browser}</p>
                            </div>
                          </div>
                          {device.blocked ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                              <WifiOff className="h-3 w-3" />
                              Bloqué
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                              <Wifi className="h-3 w-3" />
                              Actif
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                          <div>
                            <span className="font-medium text-foreground">IP : </span>
                            <span className="font-mono">{device.ip || "—"}</span>
                          </div>
                          <div>
                            <span className="font-medium text-foreground">Activité : </span>
                            {device.lastActive || "—"}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1.5"
                            onClick={() => setDetailDevice(device)}
                          >
                            <Info className="h-3.5 w-3.5" />
                            Détails
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className={`flex-1 gap-1.5 ${device.blocked
                              ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              : "border-amber-200 text-amber-700 hover:bg-amber-50"}`}
                            disabled={isBusy}
                            onClick={() => toggleBlockDevice(device)}
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : device.blocked ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <Ban className="h-3.5 w-3.5" />
                            )}
                            {device.blocked ? "Débloquer" : "Bloquer"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 gap-1.5 border-red-200 text-red-600 hover:bg-red-50"
                            disabled={isBusy}
                            onClick={() => setPendingAction({ type: "delete", device })}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Supprimer
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Lien retour ─────────────────────────────────────────────────────── */}
      <div className="text-xs text-muted-foreground">
        <Link
          href={`/admin/abonnes/${subscriberId}`}
          className="hover:text-foreground hover:underline"
        >
          ← Retour à la fiche complète de {subscriber.name}
        </Link>
      </div>

      {/* ── Dialog : Détails complets d'un appareil ─────────────────────────── */}
      <Dialog open={!!detailDevice} onOpenChange={(open) => { if (!open) { setDetailDevice(null); setGeoData(null); } }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {detailDevice?.type === "mobile" ? (
                <Smartphone className="h-5 w-5 text-ct-green" />
              ) : detailDevice?.type === "tablet" ? (
                <Tablet className="h-5 w-5 text-ct-green" />
              ) : (
                <Monitor className="h-5 w-5 text-ct-green" />
              )}
              {detailDevice?.name}
            </DialogTitle>
            <DialogDescription>Informations complètes sur cet appareil.</DialogDescription>
          </DialogHeader>

          {detailDevice && (() => {
            type Row = { icon: React.ReactNode; label: string; value: React.ReactNode; mono?: boolean };

            const statusBadge = detailDevice.blocked ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                <WifiOff className="h-3 w-3" /> Bloqué
              </span>
            ) : detailDevice.current ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                <Wifi className="h-3 w-3" /> Actif · appareil courant
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                <Wifi className="h-3 w-3" /> Actif
              </span>
            );

            const os = parseOS(detailDevice.userAgent || "");

            const geoValue = geoLoading ? (
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Chargement…
              </span>
            ) : geoData ? (
              <div className="space-y-0.5 text-sm text-foreground">
                <p className="font-medium">
                  {[geoData.city, geoData.region, geoData.country].filter(Boolean).join(", ")}
                  {geoData.countryCode ? ` (${geoData.countryCode})` : ""}
                </p>
                {geoData.timezone ? <p className="text-xs text-muted-foreground">Fuseau : {String(geoData.timezone)}</p> : null}
                {geoData.isp ? <p className="text-xs text-muted-foreground">FAI : {String(geoData.isp)}</p> : null}
                {geoData.org && geoData.org !== geoData.isp ? (
                  <p className="text-xs text-muted-foreground">Org : {String(geoData.org)}</p>
                ) : null}
                {geoData.lat && geoData.lon ? (
                  <p className="text-xs text-muted-foreground">
                    {Number(geoData.lat).toFixed(4)}, {Number(geoData.lon).toFixed(4)}
                  </p>
                ) : null}
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">Indisponible</span>
            );

            const rows: Row[] = [
              { icon: <Wifi className="h-4 w-4" />, label: "Statut", value: statusBadge },
              { icon: <Monitor className="h-4 w-4" />, label: "Type d'appareil", value: detailDevice.type },
              { icon: <Cpu className="h-4 w-4" />, label: "Système d'exploitation", value: os },
              { icon: <Globe className="h-4 w-4" />, label: "Navigateur", value: detailDevice.browser },
              { icon: <Globe className="h-4 w-4" />, label: "Adresse IP", value: detailDevice.ip || "—", mono: true },
              { icon: <MapPin className="h-4 w-4" />, label: "Localisation", value: geoValue },
              { icon: <Clock className="h-4 w-4" />, label: "Dernière activité", value: detailDevice.lastActive || "—" },
              { icon: <Cpu className="h-4 w-4" />, label: "User Agent", value: detailDevice.userAgent || "—", mono: true },
              { icon: <Info className="h-4 w-4" />, label: "Fingerprint", value: detailDevice.fingerprint || "—", mono: true },
              { icon: <Info className="h-4 w-4" />, label: "ID appareil", value: detailDevice.id, mono: true },
              { icon: <Info className="h-4 w-4" />, label: "ID abonné", value: detailDevice.subscriberId, mono: true },
              ...(detailDevice.pushPlatform ? [
                { icon: <Smartphone className="h-4 w-4" />, label: "Push plateforme", value: detailDevice.pushPlatform },
                { icon: <Smartphone className="h-4 w-4" />, label: "Token push", value: detailDevice.pushToken || "—", mono: true },
                { icon: <Clock className="h-4 w-4" />, label: "Token push mis à jour", value: detailDevice.pushTokenUpdatedAt || "—" },
              ] as Row[] : []),
            ];

            return (
              <div className="max-h-[60vh] overflow-y-auto divide-y divide-border/60 rounded-lg border border-border">
                {rows.map((row, i) => (
                  <div key={i} className="flex items-start gap-3 px-4 py-3">
                    <div className="mt-0.5 shrink-0 text-muted-foreground">{row.icon}</div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{row.label}</p>
                      {typeof row.value === "string" ? (
                        <p className={`mt-0.5 break-all text-sm text-foreground ${row.mono ? "font-mono text-xs" : ""}`}>
                          {row.value}
                        </p>
                      ) : (
                        <div className="mt-0.5">{row.value}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailDevice(null)}>Fermer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog : Confirmer suppression d'un appareil ─────────────────────── */}
      <Dialog
        open={pendingAction?.type === "delete"}
        onOpenChange={(open) => { if (!open) setPendingAction(null); }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-500" />
              Supprimer cet appareil
            </DialogTitle>
            <DialogDescription>
              L&apos;appareil sera définitivement retiré. L&apos;abonné devra se reconnecter
              depuis cet appareil pour le réenregistrer.
            </DialogDescription>
          </DialogHeader>
          {pendingAction?.type === "delete" && (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/30 px-4 py-3">
              {pendingAction.device.type === "mobile" ? (
                <Smartphone className="h-5 w-5 shrink-0 text-muted-foreground" />
              ) : pendingAction.device.type === "tablet" ? (
                <Tablet className="h-5 w-5 shrink-0 text-muted-foreground" />
              ) : (
                <Monitor className="h-5 w-5 shrink-0 text-muted-foreground" />
              )}
              <div>
                <p className="text-sm font-semibold text-foreground">{pendingAction.device.name}</p>
                <p className="text-xs text-muted-foreground">{pendingAction.device.browser} — {pendingAction.device.ip || "IP inconnue"}</p>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setPendingAction(null)} disabled={actionBusy}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              className="gap-2"
              onClick={confirmDeleteDevice}
              disabled={actionBusy}
            >
              {actionBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog : Confirmer suppression totale ──────────────────────────── */}
      <Dialog
        open={pendingAction?.type === "reset-all"}
        onOpenChange={(open) => { if (!open) setPendingAction(null); }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-500" />
              Supprimer tous les appareils
            </DialogTitle>
            <DialogDescription>
              Tous les appareils enregistrés de{" "}
              <strong>{subscriber.name}</strong> seront supprimés. L&apos;abonné devra
              se reconnecter depuis chaque appareil pour les réenregistrer.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {subscriberDevices.length} appareil{subscriberDevices.length > 1 ? "s" : ""} concerné{subscriberDevices.length > 1 ? "s" : ""}
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setPendingAction(null)} disabled={actionBusy}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              className="gap-2"
              onClick={confirmResetAll}
              disabled={actionBusy}
            >
              {actionBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Tout supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
