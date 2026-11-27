"use client";

import { useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { useParams, usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";

import { detectReaderVariant } from "@/packages/image-document-reader/client/ImageDocumentReader";

// Hardcoded: le nouveau lecteur image est toujours actif
const USE_IMAGE_READER = true;

const OldPDFReader = dynamic(
  () => import("@/components/pages/old/PDFReader"),
  { ssr: false }
);

const NewPDFReader = dynamic(
  () => import("@/components/pages/user/PDFReader"),
  { ssr: false }
);

export default function LectureClient() {
    const params = useParams();
    const pathname = usePathname();
    const router = useRouter();
    const { editions, setReadingEdition, deviceLimitBlocked, currentSubscriber, currentSubscription, dataReady } = useApp();

    const editionId = useMemo(() => {
        const rawId = params.id;
        if (typeof rawId === "string" && rawId.length > 0) {
            return rawId;
        }
        if (Array.isArray(rawId) && rawId.length > 0) {
            return rawId[0];
        }

        const lastSegment = pathname.split("/").filter(Boolean).at(-1);
        return lastSegment ?? null;
    }, [params.id, pathname]);

    useEffect(() => {
        if (!dataReady) return;

        if (deviceLimitBlocked) {
            toast.error(
                "Vous avez atteint le nombre maximum d'appareils. Retirez un appareil pour acceder au contenu sur celui-ci."
            );
            router.replace("/espace-abonne/appareils");
            return;
        }

        // Connecté mais sans abonnement actif
        if (currentSubscriber && !currentSubscription) {
            toast.error("Vous n'avez pas d'abonnement actif. Abonnez-vous pour accéder aux éditions.");
            router.replace("/espace-abonne/abonnement");
            return;
        }

        if (!editionId) return;

        const edition = editions.find((entry) => entry.id === editionId);
        if (edition?.deletedAt) {
            toast.error("Cette édition n'est plus disponible à la lecture.");
            setReadingEdition(null);
            router.replace("/espace-abonne/kiosque");
            return;
        }

        setReadingEdition(editionId);
    }, [editionId, editions, setReadingEdition, deviceLimitBlocked, router, currentSubscriber, currentSubscription, dataReady]);

    if (!dataReady || deviceLimitBlocked) {
        return null;
    }

    if (currentSubscriber && !currentSubscription) {
        return null;
    }

    if (!editionId) {
        return (
            <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
                Identifiant d&apos;edition introuvable dans l&apos;URL.
            </div>
        );
    }

    const edition = editions.find((e) => e.id === editionId);
    const variant = detectReaderVariant(edition?.type, edition?.typeLabel);

    if (USE_IMAGE_READER) {
        return <NewPDFReader forcedEditionId={editionId} initialVariant={variant} />;
    }

    return <OldPDFReader forcedEditionId={editionId} />;
}
