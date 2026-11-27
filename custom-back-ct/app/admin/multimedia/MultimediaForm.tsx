"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

import MediaTypeSelector, { type MediaType } from "@/components/MediaTypeSelector";
import VideoForm from "@/components/multimedia-forms/VideoForm";
import PodcastForm from "@/components/multimedia-forms/PodcastForm";
import GalleryForm from "@/components/multimedia-forms/GalleryForm";
import LiveForm from "@/components/multimedia-forms/LiveForm";

const UID = "api::multimedia-item.multimedia-item";

export interface MM {
  documentId: string;
  title?: string;
  type?: string;
  category?: string;
  description?: string;
  mediaUrl?: string;
  thumbnail?: string;
  thumbnailMedia?: { id: number; url: string } | null;
  duration?: string;
  publishedDate?: string;
  sourceLabel?: string;
  tags?: string[] | null;
  isFeatured?: boolean;
  isPremium?: boolean;
  isActive?: boolean;
}

export default function MultimediaForm({ item }: { item?: MM }) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const isEdit = !!item?.documentId;
  const [type, setType] = useState<MediaType>(
    (item?.type as MediaType | undefined) ?? "video"
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSave(payload: Record<string, unknown>) {
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const url = isEdit
        ? `/api/strapi/collection-types/${UID}/${item!.documentId}`
        : `/api/strapi/collection-types/${UID}`;

      const res = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, type }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error?.message ?? `Erreur ${res.status}`);
      }

      setSuccess(isEdit ? "Modifications enregistrées" : "Contenu créé avec succès");

      startTransition(() => {
        router.push("/admin/multimedia");
        router.refresh();
      });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
    } finally {
      setSaving(false);
    }
  }

  const formProps = { item, onSave: handleSave, saving };

  return (
    <div className="w-full space-y-5">
      {/* Notices */}
      {error && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[13px]">
          <AlertTriangle size={15} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[13px]">
          <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      {/* Sélecteur de type — toujours en premier */}
      <MediaTypeSelector value={type} onChange={setType} locked={isEdit} />

      {/* Formulaire dynamique selon le type */}
      {type === "video"       && <VideoForm       {...formProps} />}
      {type === "podcast"     && <PodcastForm     {...formProps} />}
      {type === "gallery"     && <GalleryForm     {...formProps} />}
      {type === "live"        && <LiveForm        {...formProps} />}
    </div>
  );
}
