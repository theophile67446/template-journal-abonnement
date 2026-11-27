"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { X, Search, Upload, Check, Image as ImageIcon, Loader2, ChevronLeft, ChevronRight } from "lucide-react";

const STRAPI_PUBLIC = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337"; // local dev default; prod baked at build via NEXT_PUBLIC_STRAPI_URL
const PAGE_SIZE = 24;

export interface MediaFile {
  id: number;
  url: string;
  name: string;
  mime: string;
  width?: number;
  height?: number;
  size: number;
  createdAt: string;
}

interface Props {
  value?: { id: number; url: string; name: string } | null;
  onChange: (media: { id: number; url: string; name: string; width?: number; height?: number } | null) => void;
  accept?: "image" | "all";
  label?: string;
  className?: string;
  large?: boolean;
  dropzoneText?: string;
}

function absUrl(url: string) {
  return url.startsWith("http") ? url : `${STRAPI_PUBLIC}${url}`;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
}

export default function MediaPicker({ value, onChange, accept = "image", label = "Choisir une image", className = "", large = false, dropzoneText }: Props) {
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<MediaFile | null>(null);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pageCount = Math.ceil(total / PAGE_SIZE);

  const load = useCallback(async (p: number, s: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(p), pageSize: String(PAGE_SIZE) });
      if (s) params.set("search", s);
      if (accept === "image") params.set("mime", "image");
      const res = await fetch(`/api/media?${params}`);
      if (!res.ok) throw new Error("Erreur chargement");
      const data = await res.json();
      // Strapi v5 returns array or { results, pagination }
      if (Array.isArray(data)) {
        setFiles(data);
        setTotal(data.length);
      } else {
        setFiles(data.results ?? data);
        setTotal(data.pagination?.total ?? (data.results ?? data).length);
      }
    } catch {
      setError("Impossible de charger la médiathèque.");
    } finally {
      setLoading(false);
    }
  }, [accept]);

  useEffect(() => {
    if (open) {
      setPage(1);
      load(1, debouncedSearch);
    }
  }, [open, debouncedSearch, load]);

  useEffect(() => {
    if (open) load(page, debouncedSearch);
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleSearchChange(v: string) {
    setSearch(v);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(v);
    }, 350);
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("files", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Erreur upload");
      const data = await res.json();
      const uploaded: MediaFile = Array.isArray(data) ? data[0] : data;
      setFiles((prev) => [uploaded, ...prev]);
      setSelected(uploaded);
    } catch {
      setError("Erreur lors de l'upload.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function confirm() {
    if (selected) onChange({
      id:     selected.id,
      url:    absUrl(selected.url),
      name:   selected.name,
      width:  selected.width,
      height: selected.height,
    });
    setOpen(false);
    setSelected(null);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const dt = new DataTransfer();
    dt.items.add(file);
    if (fileRef.current) {
      fileRef.current.files = dt.files;
      fileRef.current.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  const isImage = (mime: string) => mime.startsWith("image/");

  return (
    <>
      {/* Trigger */}
      <div className={`flex items-center gap-3 ${className}`}>
        {value ? (
          large ? (
            <div className="w-full">
              <div className="relative w-full aspect-[16/9] max-h-[160px] rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                <img src={value.url} alt={value.name} className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 p-3 flex items-end justify-between">
                  <span className="text-white text-xs truncate">{value.name}</span>
                </div>
              </div>
              <div className="flex gap-3 mt-2">
                <button type="button" onClick={() => setOpen(true)} className="text-xs px-3 py-1 border border-gray-200 rounded-lg hover:bg-gray-50">Changer l'image</button>
                <button type="button" onClick={() => onChange(null)} className="text-xs px-3 py-1 text-red-600 hover:underline">Retirer</button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-100 bg-gray-50 shrink-0">
                <img src={value.url} alt={value.name} className="w-full h-full object-cover" />
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="text-xs text-gray-500 font-medium hover:underline"
                >
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={() => onChange(null)}
                  className="text-xs text-red-500 font-medium hover:underline"
                >
                  Retirer
                </button>
              </div>
            </div>
          )
        ) : large ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const file = e.dataTransfer.files?.[0];
              if (!file) return;
              // Simulate direct upload by dispatching to hidden input (reuses existing upload flow)
              const dt = new DataTransfer();
              dt.items.add(file);
              if (fileRef.current) {
                fileRef.current.files = dt.files;
                fileRef.current.dispatchEvent(new Event("change", { bubbles: true }));
              }
              // Also open modal so user can confirm / browse if wanted (or close after? keep simple: open for selection after upload starts)
              setOpen(true);
            }}
            className={`w-full min-h-[140px] border-2 border-dashed border-gray-300 hover:border-[#1d2327] rounded-xl bg-white hover:bg-gray-50/60 flex flex-col items-center justify-center gap-3 text-center p-6 transition-all ${className}`}
          >
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
              <ImageIcon size={26} className="text-gray-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1d2327]">{dropzoneText || "Importer ou glissez/déposez l'image de la publicité"}</p>
              <p className="text-[11px] text-gray-500 mt-1">Cliquez pour parcourir la médiathèque</p>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-gray-100 rounded-lg bg-white hover:bg-gray-50 text-[#1d2327] transition-colors"
          >
            <ImageIcon size={15} className="text-gray-500" />
            {label}
          </button>
        )}
      </div>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-[#1d2327]">Médiathèque</h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">{total} fichier{total !== 1 ? "s" : ""}</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded hover:bg-gray-50 text-gray-500"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex items-center gap-3 px-5 py-3 border-b border-gray-100 bg-[#f9f9f9]">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  placeholder="Rechercher un fichier..."
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-100 rounded-lg bg-white focus:outline-none focus:border-gray-400"
                />
              </div>
              <label
                className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-[#1d2327] hover:bg-black text-white rounded-lg cursor-pointer transition-colors shrink-0"
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
              >
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                {uploading ? "Upload..." : "Envoyer"}
                <input ref={fileRef} type="file" className="hidden" accept={accept === "image" ? "image/*" : "*"} onChange={handleUpload} />
              </label>
            </div>

            {error && (
              <div className="px-5 py-2 bg-red-50 text-red-700 text-sm border-b border-red-100">{error}</div>
            )}

            {/* Grid */}
            <div className="flex-1 overflow-y-auto p-4">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 size={28} className="animate-spin text-gray-500" />
                </div>
              ) : files.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                  <ImageIcon size={40} className="mb-3 opacity-30" />
                  <p className="text-sm">{search ? "Aucun fichier trouvé" : "Médiathèque vide"}</p>
                  <p className="text-xs mt-1">Utilisez le bouton Envoyer pour ajouter des fichiers</p>
                </div>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {files.map((file) => {
                    const sel = selected?.id === file.id;
                    return (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => setSelected(sel ? null : file)}
                        className={`relative group aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                          sel
                            ? "border-gray-400 shadow-md shadow-gray-400/20"
                            : "border-transparent hover:border-gray-100"
                        } bg-gray-50`}
                        title={`${file.name} · ${formatSize(file.size)}`}
                      >
                        {isImage(file.mime) ? (
                          <img
                            src={absUrl(file.url)}
                            alt={file.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-2">
                            <ImageIcon size={20} className="text-gray-500/50" />
                            <span className="text-[9px] text-gray-500 text-center break-all leading-tight line-clamp-2">{file.name}</span>
                          </div>
                        )}
                        {sel && (
                          <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
                            <div className="bg-[#1d2327] text-white rounded-full p-0.5">
                              <Check size={14} />
                            </div>
                          </div>
                        )}
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-1.5 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="text-white text-[9px] truncate leading-tight">{file.name}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pagination + Footer */}
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 bg-[#f9f9f9]">
              <div className="flex items-center gap-2">
                {pageCount > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => setPage((p) => p - 1)}
                      className="p-1.5 rounded border border-gray-100 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span className="text-xs text-gray-500 tabular-nums">
                      {page} / {pageCount}
                    </span>
                    <button
                      type="button"
                      disabled={page === pageCount}
                      onClick={() => setPage((p) => p + 1)}
                      className="p-1.5 rounded border border-gray-100 bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </>
                )}
                {selected && (
                  <span className="text-xs text-gray-500 ml-2">
                    Sélectionné : <span className="text-[#1d2327] font-medium">{selected.name}</span>
                    {selected.width && selected.height && (
                      <span> · {selected.width}×{selected.height}</span>
                    )}
                    <span> · {formatSize(selected.size)}</span>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setOpen(false); setSelected(null); }}
                  className="px-3 py-1.5 text-sm border border-gray-100 rounded-lg bg-white hover:bg-gray-50 text-[#1d2327]"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={confirm}
                  className="px-4 py-1.5 text-sm bg-[#1d2327] hover:bg-black text-white rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Utiliser ce fichier
                </button>
              </div>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
