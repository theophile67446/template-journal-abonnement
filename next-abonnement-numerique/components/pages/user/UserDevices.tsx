"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Monitor, ShieldAlert, Smartphone, Tablet, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useApp } from "@/contexts/AppContext";
import { getDeviceFingerprint } from "@/lib/device-fingerprint";

export default function UserDevices() {
  const {
    currentDevices,
    currentSubscriber,
    organizations,
    settings,
    refreshData,
    setUserSection,
    deviceLimitBlocked,
    deviceAdminBlocked,
    deviceCooldownEndsAt,
    refreshDeviceStatus,
    revokeOwnDevice,
  } = useApp();
  const [currentFingerprint, setCurrentFingerprint] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const orgDeviceLimit = useMemo(() => {
    if (!currentSubscriber?.organizationId) return null;
    const org = organizations.find((entry) => entry.id === currentSubscriber.organizationId);
    return org?.deviceLimit ?? null;
  }, [currentSubscriber?.organizationId, organizations]);

  const effectiveLimit = orgDeviceLimit ?? settings.deviceLimit;
  const usesOrgPool = orgDeviceLimit != null && orgDeviceLimit > 0;

  const remainingSlots = Math.max(0, effectiveLimit - currentDevices.length);
  const usagePercent =
    effectiveLimit === 0
      ? 0
      : Math.min(100, Math.round((currentDevices.length / effectiveLimit) * 100));

  // Detect current device fingerprint on mount + refresh status
  useEffect(() => {
    getDeviceFingerprint().then(setCurrentFingerprint).catch(() => {});
    refreshDeviceStatus().catch(() => {});
  }, [refreshDeviceStatus]);

  // Tick every second so the cooldown countdown updates live
  useEffect(() => {
    if (!deviceCooldownEndsAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [deviceCooldownEndsAt]);

  // Merge fingerprint-based current detection with server-side `current` flag
  const devicesWithCurrent = currentDevices.map((device) => ({
    ...device,
    current:
      device.current ||
      (currentFingerprint ? device.fingerprint === currentFingerprint : false),
  }));

  const cooldownRemainingMs = useMemo(() => {
    if (!deviceCooldownEndsAt) return 0;
    return Math.max(0, new Date(deviceCooldownEndsAt).getTime() - now);
  }, [deviceCooldownEndsAt, now]);
  const cooldownActive = cooldownRemainingMs > 0;
  const cooldownLabel = useMemo(() => {
    if (!cooldownActive) return "";
    const totalSeconds = Math.ceil(cooldownRemainingMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    if (days > 0) return `${days} j ${hours} h`;
    if (hours > 0) return `${hours} h ${minutes} min`;
    return `${minutes} min`;
  }, [cooldownActive, cooldownRemainingMs]);

  function deviceIcon(type: string) {
    if (type === "mobile") return <Smartphone className="h-5 w-5" />;
    if (type === "tablet") return <Tablet className="h-5 w-5" />;
    return <Monitor className="h-5 w-5" />;
  }

  async function revokeDevice(deviceId: string) {
    const device = devicesWithCurrent.find((entry) => entry.id === deviceId);
    if (!device) return;
    if (device.current) {
      toast.error("Vous ne pouvez pas deconnecter l'appareil en cours d'utilisation.");
      return;
    }
    if (cooldownActive) {
      toast.error(
        "Vous avez deja retire un appareil au cours des 7 derniers jours. Veuillez contacter le support."
      );
      return;
    }

    setRevoking(deviceId);
    try {
      const result = await revokeOwnDevice(deviceId);
      if (!result.ok) {
        toast.error(result.message || "Suppression refusee.");
        return;
      }
      await refreshData();
      toast.success(`${device.name} a ete deconnecte. Vous pourrez en retirer un autre dans 7 jours.`);
    } finally {
      setRevoking(null);
    }
  }

  return (
    <div className="max-w-2xl space-y-5">
      {/* Blocked banner — admin blocked or quota exceeded */}
      {deviceLimitBlocked && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div className="space-y-1">
                <div className="text-sm font-bold text-red-700">
                  {deviceAdminBlocked
                    ? "Appareil bloqué par un administrateur."
                    : "Vous avez atteint le nombre maximum d'appareils autorisés."}
                </div>
                <p className="text-xs leading-relaxed text-red-700/90">
                  {deviceAdminBlocked
                    ? "L'accès depuis cet appareil a été suspendu. Contactez le support pour plus d'informations."
                    : "Pour accéder au contenu sur cet appareil, veuillez retirer un appareil existant."}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Cooldown banner — already revoked within the last 7 days */}
      {cooldownActive && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <div className="text-sm font-bold text-amber-800">
                  Limite de modification atteinte
                </div>
                <p className="text-xs leading-relaxed text-amber-700">
                  Vous avez deja retire un appareil au cours des 7 derniers jours.
                  Pour toute modification supplementaire, veuillez contacter le support.
                  <br />
                  Prochaine suppression possible dans <strong>{cooldownLabel}</strong>.
                </p>
                <div className="pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-amber-300 text-amber-800 hover:bg-amber-100"
                    onClick={() => setUserSection("support")}
                  >
                    Contacter le support
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Quota banner */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <div className="text-sm font-semibold text-foreground">
                Limite d&apos;appareils : {devicesWithCurrent.length} / {effectiveLimit}
                {usesOrgPool ? " (quota organisation)" : ""}
              </div>
              <div className="text-xs text-muted-foreground">
                {usesOrgPool
                  ? "Le quota est partagé entre tous les membres de votre organisation."
                  : remainingSlots > 0
                    ? `Vous pouvez connecter encore ${remainingSlots} appareil(s).`
                    : "Aucun emplacement supplementaire n'est disponible."}
              </div>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <Progress
              value={usagePercent}
              className="h-2 bg-amber-100 [&_[data-slot=progress-indicator]]:bg-amber-500"
            />
            <div className="text-sm font-semibold text-foreground">
              Occupation du quota : {usagePercent}%
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Modele base sur le remplacement : 1 suppression d&apos;appareil maximum tous les 7 jours.
              L&apos;ajout d&apos;un nouvel appareil se fait automatiquement a la prochaine connexion.
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button variant="ghost" className="text-ct-green" onClick={() => setUserSection("support")}>
                Demander de l&apos;aide
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Device list */}
      <div className="space-y-3">
        {devicesWithCurrent.length === 0 && (
          <div className="py-8 text-center text-sm text-muted-foreground">
            Aucun appareil enregistre. Reconnectez-vous pour enregistrer cet appareil.
          </div>
        )}
        {devicesWithCurrent.map((device, index) => (
          <motion.div
            key={device.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.05 }}
          >
            <Card
              className={`border-border/60 ${device.current ? "border-ct-green/30 bg-ct-green/[0.02]" : ""}`}
            >
              <CardContent className="flex items-center gap-3 p-3.5 sm:gap-4 sm:p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ct-green/5 text-ct-green sm:h-12 sm:w-12">
                  {deviceIcon(device.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {device.name} - {device.browser}
                    </span>
                    {device.current && (
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Appareil actuel
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {device.lastActive} • IP: {device.ip}
                  </div>
                </div>
                {!device.current && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    disabled={revoking === device.id || cooldownActive}
                    onClick={() => revokeDevice(device.id)}
                    title={cooldownActive ? `Disponible dans ${cooldownLabel}` : undefined}
                  >
                    {revoking === device.id ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : null}
                    Deconnecter
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Subscriber name discreet footer for context */}
      {currentSubscriber ? (
        <p className="text-center text-[11px] text-muted-foreground">
          Compte : {currentSubscriber.name}
        </p>
      ) : null}
    </div>
  );
}
