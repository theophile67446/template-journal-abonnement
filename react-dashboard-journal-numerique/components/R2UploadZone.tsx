"use client";

import { useRef, useState } from "react";
import { Upload, X, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

interface Props {
  value?: string;
  onChange: (url: string) => void;
  accept: string;
  folder: string;
  label?: string;
  hint?: string;
}

export default function R2UploadZone({
  value,
  onChange,
  accept,
  folder,
  label = "Déposer un fichier",
  hint,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function handleFile(file: File) {
    setError(null);
    setUploading(true);
    setProgress(0);

    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", folder);

    const xhr = new XMLHttpRequest();

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 95));
    };

    xhr.onload = () => {
      setUploading(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as { url: string };
          onChange(data.url);
          setProgress(100);
        } catch {
          setError("Réponse invalide du serveur");
        }
      } else {
        setError(`Erreur ${xhr.status} — vérifiez les credentials R2`);
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      setError("Erreur réseau");
    };

    xhr.open("POST", "/api/upload/r2");
    xhr.send(fd);
  }

  const filename = value ? value.split("/").pop() ?? value : null;

  return (
    <div className="space-y-2">
      {value && (
        <div className="flex items-start gap-2 px-3 py-2 bg-emerald-50 border border-emerald-100 rounded-lg">
          <CheckCircle size={14} className="text-emerald-600 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-[12px] text-emerald-700 font-medium truncate">{filename}</p>
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-emerald-500 underline truncate block"
            >
              {value}
            </a>
          </div>
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-gray-400 hover:text-red-500 transition-colors shrink-0"
            title="Supprimer"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {uploading && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[12px] text-gray-500">
            <Loader2 size={12} className="animate-spin" />
            Upload en cours… {progress}%
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-100 rounded-lg text-[12px] text-red-600">
          <AlertCircle size={13} className="shrink-0" />
          {error}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />

      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files[0];
          if (f) handleFile(f);
        }}
        className={`w-full border-2 border-dashed rounded-xl py-6 px-4 flex flex-col items-center gap-2 transition-colors disabled:opacity-50 ${
          dragging
            ? "border-emerald-400 bg-emerald-50 text-emerald-600"
            : "border-gray-200 text-gray-400 hover:border-emerald-300 hover:text-emerald-500"
        }`}
      >
        <Upload size={20} />
        <span className="text-[12px] font-medium">{label}</span>
        {hint && <span className="text-[11px] text-gray-400">{hint}</span>}
      </button>
    </div>
  );
}
