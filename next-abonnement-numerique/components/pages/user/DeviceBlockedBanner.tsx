"use client";

import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/AppContext";

/**
 * Banner shown at the top of any reading surface when the current device
 * exceeds the per-account device quota. Per spec: authentication succeeds
 * but content access is blocked on this specific device.
 */
export default function DeviceBlockedBanner({ compact = false }: { compact?: boolean }) {
  const { deviceLimitBlocked, deviceAdminBlocked, setUserSection } = useApp();
  if (!deviceLimitBlocked) return null;

  const title = deviceAdminBlocked
    ? "Appareil bloqué par un administrateur."
    : "Vous avez atteint le nombre maximum d'appareils autorisés.";
  const description = deviceAdminBlocked
    ? "L'accès depuis cet appareil a été suspendu. Contactez le support pour plus d'informations."
    : "Pour accéder au contenu sur cet appareil, veuillez retirer un appareil existant.";

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 ${
        compact ? "p-3" : "p-4"
      }`}
    >
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="text-sm font-bold text-red-700">{title}</div>
        <p className="text-xs leading-relaxed text-red-700/90">{description}</p>
        {!deviceAdminBlocked && (
          <div className="pt-1">
            <Button
              size="sm"
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() => setUserSection("devices")}
            >
              Gérer mes appareils
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
