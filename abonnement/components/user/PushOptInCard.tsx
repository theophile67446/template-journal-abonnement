"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, BellOff, BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePushNotifications } from "@/hooks/usePushNotifications";

type PushOptInCardProps = {
    subscriberId?: string;
};

/**
 * Discreet card shown on the user notifications page that asks the
 * subscriber to allow browser push notifications. Stays hidden when
 * push is globally disabled in admin settings or when the browser
 * does not support notifications.
 */
export function PushOptInCard({ subscriberId }: PushOptInCardProps) {
    const { status, error, subscribe, isReady } = usePushNotifications({
        subscriberId,
    });

    const [busy, setBusy] = useState(false);
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        try {
            if (typeof window !== "undefined" && window.localStorage.getItem("ct.push.dismissed") === "1") {
                setDismissed(true);
            }
        } catch {
            /* ignore */
        }
    }, []);

    const supported = useMemo(() => {
        if (typeof window === "undefined") return false;
        return "Notification" in window && "serviceWorker" in navigator;
    }, []);

    if (!supported || dismissed) return null;
    if (!isReady && status !== "loading") return null;

    if (status === "granted") {
        return (
            <Card className="border-emerald-200 bg-emerald-50/50">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                            <BellRing className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-emerald-900">Notifications push activées</p>
                            <p className="text-xs text-emerald-700">
                                Vous recevrez nos alertes même lorsque le site est fermé.
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    async function handleEnable() {
        setBusy(true);
        try {
            const ok = await subscribe();
            if (ok) {
                toast.success("Notifications push activées.");
            } else {
                toast.error("Impossible d'activer les notifications.");
            }
        } catch (err: any) {
            toast.error(err?.message ?? "Erreur lors de l'activation.");
        } finally {
            setBusy(false);
        }
    }

    function handleDismiss() {
        try {
            window.localStorage.setItem("ct.push.dismissed", "1");
        } catch {
            /* ignore */
        }
        setDismissed(true);
    }

    return (
        <Card className="border-ct-green/40 bg-ct-green/5">
            <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ct-green/15 text-ct-green">
                        {status === "denied" ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-medium">
                            {status === "denied"
                                ? "Les notifications sont bloquées par votre navigateur."
                                : "Recevoir les alertes en temps réel ?"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                            {status === "denied"
                                ? "Autorisez les notifications dans les réglages du site pour les recevoir."
                                : "Activez les notifications push pour ne manquer aucune édition."}
                        </p>
                        {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {status !== "denied" ? (
                        <Button size="sm" onClick={handleEnable} disabled={busy || status === "loading"}>
                            {busy || status === "loading" ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : (
                                <Bell className="mr-2 h-4 w-4" />
                            )}
                            Activer
                        </Button>
                    ) : null}
                    <Button size="sm" variant="ghost" onClick={handleDismiss}>
                        Plus tard
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

export default PushOptInCard;
