"use client";

import { useState, useRef } from "react";
import { Upload, Loader2 } from "lucide-react";
import { normalizeStrapiUrl } from "@/lib/mediaUrl";

interface ImportButtonProps {
  onSuccess: (media: { id: number; url: string; name: string }) => void;
  onError?: (error: string) => void;
}

export default function ImportButton({ onSuccess, onError }: ImportButtonProps) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("files", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Erreur upload");
      const data = await res.json();
      const uploaded = Array.isArray(data) ? data[0] : data;

      const media = {
        id: uploaded.id,
        url: normalizeStrapiUrl(uploaded.url),
        name: file.name,
      };

      onSuccess(media);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur upload image";
      onError?.(message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        className="inline-flex items-center gap-1.5 text-[13px] text-gray-500 hover:text-gray-500-deep transition-colors font-medium disabled:opacity-50"
      >
        {uploading ? (
          <>
            <Loader2 size={13} className="animate-spin" />
            Téléversement…
          </>
        ) : (
          <>
            <Upload size={13} />
            Importer une image
          </>
        )}
      </button>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
    </>
  );
}
