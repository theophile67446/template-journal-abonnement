import { motion } from "framer-motion";
import { AlertTriangle, Monitor, Smartphone, Tablet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useApp } from "@/contexts/AppContext";
import { formatDateTime, getNextNumericId, prependActivityLog } from "@/lib/data";

export default function UserDevices() {
  const { currentDevices, currentSubscriber, settings, setData, setUserSection } = useApp();
  const remainingSlots = Math.max(0, settings.deviceLimit - currentDevices.length);
  const usagePercent = settings.deviceLimit === 0 ? 0 : Math.min(100, Math.round((currentDevices.length / settings.deviceLimit) * 100));

  function deviceIcon(type: string) {
    if (type === "mobile") {
      return <Smartphone className="h-5 w-5" />;
    }
    if (type === "tablet") {
      return <Tablet className="h-5 w-5" />;
    }
    return <Monitor className="h-5 w-5" />;
  }

  function revokeDevice(deviceId: number) {
    const device = currentDevices.find((entry) => entry.id === deviceId);
    if (!device) {
      return;
    }
    if (device.current) {
      toast.error("Vous ne pouvez pas deconnecter l'appareil en cours.");
      return;
    }

    setData((previous) => ({
      ...previous,
      devices: previous.devices.filter((entry) => entry.id !== deviceId),
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `${currentSubscriber?.name || "Abonne"} (Abonne)`,
        action: "Revocation appareil",
        target: device.name,
        date: formatDateTime(new Date()),
        ip: device.ip,
      }),
    }));
    toast.success(`${device.name} a ete deconnecte.`);
  }

  function revokeAllOtherDevices() {
    const removableDevices = currentDevices.filter((device) => !device.current);
    if (removableDevices.length === 0) {
      toast.info("Aucun autre appareil a deconnecter.");
      return;
    }

    setData((previous) => ({
      ...previous,
      devices: previous.devices.filter(
        (device) => device.subscriberId !== currentSubscriber?.id || device.current
      ),
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `${currentSubscriber?.name || "Abonne"} (Abonne)`,
        action: "Revocation tous appareils",
        target: `${removableDevices.length} appareils`,
        date: formatDateTime(new Date()),
        ip: "154.72.xxx.xxx",
      }),
    }));
    toast.success("Tous les autres appareils ont ete deconnectes.");
  }

  function simulateNewDevice() {
    if (!currentSubscriber) {
      return;
    }
    if (currentDevices.length >= settings.deviceLimit) {
      toast.error("La limite d'appareils configuree est atteinte. Remplacez ou deconnectez un appareil.");
      return;
    }

    setData((previous) => ({
      ...previous,
      devices: [
        ...previous.devices,
        {
          id: getNextNumericId(previous.devices),
          subscriberId: currentSubscriber.id,
          name: `Nouvel appareil ${previous.devices.length + 1}`,
          type: "mobile",
          browser: "Chrome mobile",
          lastActive: formatDateTime(new Date()),
          ip: "41.202.xxx.xxx",
          current: false,
        },
      ],
    }));
    toast.success("Un nouvel appareil de demonstration a ete rattache au compte.");
  }

  function replaceOldestDevice() {
    const candidate = currentDevices.find((device) => !device.current);
    if (!candidate) {
      toast.info("Aucun appareil secondaire n'est disponible pour etre remplace.");
      return;
    }

    setData((previous) => ({
      ...previous,
      devices: previous.devices.map((device) =>
        device.id === candidate.id
          ? {
            ...device,
            name: "Nouvel appareil remplace",
            browser: "Chrome mobile",
            type: "mobile",
            lastActive: formatDateTime(new Date()),
            ip: "41.202.xxx.xxx",
          }
          : device
      ),
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `${currentSubscriber?.name || "Abonne"} (Abonne)`,
        action: "Remplacement appareil",
        target: candidate.name,
        date: formatDateTime(new Date()),
        ip: candidate.ip,
      }),
    }));

    toast.success(`${candidate.name} a ete remplace par un nouvel appareil.`);
  }

  return (
    <div className="max-w-2xl space-y-5">
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <div className="text-sm font-semibold text-foreground">
                Limite d'appareils : {currentDevices.length} / {settings.deviceLimit}
              </div>
              <div className="text-xs text-muted-foreground">
                {remainingSlots > 0
                  ? `Vous pouvez connecter encore ${remainingSlots} appareil(s).`
                  : "Aucun emplacement supplementaire n'est disponible."}
              </div>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <Progress value={usagePercent} className="h-2 bg-amber-100 [&_[data-slot=progress-indicator]]:bg-amber-500" />
            <div className="text-sm font-semibold text-foreground">
              Occupation du quota : {usagePercent}%
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="font-semibold" onClick={simulateNewDevice}>
                Simuler un nouvel appareil
              </Button>
              {remainingSlots === 0 ? (
                <Button className="bg-ct-green text-white hover:bg-ct-green-light" onClick={replaceOldestDevice}>
                  Remplacer un appareil secondaire
                </Button>
              ) : null}
              <Button variant="ghost" className="text-ct-green" onClick={() => setUserSection("support")}>
                Demander de l'aide
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="space-y-3">
        {currentDevices.map((device, index) => (
          <motion.div
            key={device.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + index * 0.05 }}
          >
            <Card className={`border-border/60 ${device.current ? "border-ct-green/30 bg-ct-green/[0.02]" : ""}`}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ct-green/5 text-ct-green">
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
                    className="shrink-0 border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50"
                    onClick={() => revokeDevice(device.id)}
                  >
                    Deconnecter
                  </Button>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          variant="outline"
          className="border-red-200 font-semibold text-red-600 hover:bg-red-50"
          onClick={revokeAllOtherDevices}
        >
          Deconnecter tous les appareils
        </Button>
      </div>
    </div>
  );
}
