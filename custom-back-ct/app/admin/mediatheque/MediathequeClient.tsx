"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import {
  Search, Upload, Trash2, X, Loader2, Image as ImageIcon,
  ChevronLeft, ChevronRight, LayoutGrid, List, Check, Eye,
} from "lucide-react";

const STRAPI_PUBLIC = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337"; // for local dev; prod uses build-time env var
const PAGE_SIZE = 24;

interface MediaFile {
  id: number;
  url: string;
  name: string;
  mime: string;
  width?: number;
  height?: number;
  size: number;
  ext?: string;
  createdAt: string;
  updatedAt: string;
  alternativeText?: string;
  caption?: string;
}

function absUrl(url: string) {
  return url.startsWith("http") ? url : `${STRAPI_PUBLIC}${url}`;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric", month: "short", year: "numeric",
  });
}

interface Props {
  initialFiles: MediaFile[];
  initialTotal: number;
}

export default function MediathequeClient({ initialFiles, initialTotal }: Props) {
  const [files, setFiles] = useState<MediaFile[]>(initialFiles);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [mimeFilter, setMimeFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [preview, setPreview] = useState<MediaFile | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pageCount = Math.ceil(total / PAGE_SIZE);

  const load = useCallback(async (p: number, s: string, mime: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(p), pageSize: String(PAGE_SIZE) });
      if (s) params.set("search", s);
      if (mime) params.set("mime", mime);
      const res = await fetch(`/api/media?${params}`);
      if (!res.ok) throw new Error("Erreur chargement");
      const data = await res.json();
      if (Array.isArray(data)) {
        setFiles(data);
        setTotal(data.length);
      } else {
        setFiles(data.results ?? data);
        setTotal(data.pagination?.total ?? (data.results ?? data).length);
      }
    } catch {
      setError("Impossible de charger les fichiers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (page !== 1 || debouncedSearch !== "" || mimeFilter !== "") {
      load(page, debouncedSearch, mimeFilter);
    }
  }, [page, debouncedSearch, mimeFilter, load]);

  function handleSearchChange(v: string) {
    setSearch(v);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(v);
    }, 350);
  }

  function handleMimeFilter(v: string) {
    setMimeFilter(v);
    setPage(1);
    setSelected(new Set());
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError("");
    try {
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append("files", file);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        if (!res.ok) throw new Error("Erreur upload");
        const data = await res.json();
        const uploaded: MediaFile = Array.isArray(data) ? data[0] : data;
        setFiles((prev) => [uploaded, ...prev]);
        setTotal((t) => t + 1);
      }
      setSuccess(`${fileList.length} fichier${fileList.length > 1 ? "s" : ""} uploadé${fileList.length > 1 ? "s" : ""}`);
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Erreur lors de l'upload.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function deleteFiles(ids: number[]) {
    setError("");
    try {
      await Promise.all(ids.map((id) => fetch(`/api/media/${id}`, { method: "DELETE" })));
      setFiles((prev) => prev.filter((f) => !ids.includes(f.id)));
      setTotal((t) => t - ids.length);
      setSelected(new Set());
      setDeleteConfirm([]);
      if (preview && ids.includes(preview.id)) setPreview(null);
      setSuccess(`${ids.length} fichier${ids.length > 1 ? "s" : ""} supprimé${ids.length > 1 ? "s" : ""}`);
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Erreur lors de la suppression.");
      setDeleteConfirm([]);
    }
  }

  function toggleSelect(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    if (selected.size === files.length) setSelected(new Set());
    else setSelected(new Set(files.map((f) => f.id)));
  }

  function handleDragOver(e: React.DragEvent) { e.preventDefault(); setIsDragging(true); }
  function handleDragLeave() { setIsDragging(false); }
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = e.dataTransfer.files;
    if (!droppedFiles.length) return;
    const dt = new DataTransfer();
    Array.from(droppedFiles).forEach((f) => dt.items.add(f));
    if (fileRef.current) {
      fileRef.current.files = dt.files;
      fileRef.current.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  const isImg = (mime: string) => mime.startsWith("image/");

  return (
    <div
      className={`flex flex-col h-full transition-colors ${isDragging ? "outline-dashed outline-2 outline-gray-400 outline-offset-[-4px] bg-gray-50 rounded-xl" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            placeholder="Rechercher par nom..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-100 rounded-lg bg-white focus:outline-none focus:border-gray-400"
          />
        </div>

        <select
          value={mimeFilter}
          onChange={(e) => handleMimeFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-gray-100 rounded-lg bg-white focus:outline-none focus:border-gray-400 text-[#1d2327]"
        >
          <option value="">Tous les types</option>
          <option value="image">Images</option>
          <option value="video">Vidéos</option>
          <option value="audio">Audio</option>
          <option value="application/pdf">PDF</option>
        </select>

        <div className="flex items-center border border-gray-100 rounded-lg overflow-hidden bg-white">
          <button
            type="button"
            onClick={() => setView("grid")}
            className={`p-2 ${view === "grid" ? "bg-[#1d2327] text-white" : "text-gray-500 hover:bg-gray-50"}`}
          >
            <LayoutGrid size={15} />
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            className={`p-2 ${view === "list" ? "bg-[#1d2327] text-white" : "text-gray-500 hover:bg-gray-50"}`}
          >
            <List size={15} />
          </button>
        </div>

        {selected.size > 0 && (
          <button
            type="button"
            onClick={() => setDeleteConfirm(Array.from(selected))}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
          >
            <Trash2 size={14} />
            Supprimer ({selected.size})
          </button>
        )}

        <label className="flex items-center gap-2 px-4 py-2 text-sm bg-[#1d2327] hover:bg-black text-white rounded-lg cursor-pointer transition-colors shrink-0">
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          {uploading ? "Upload..." : "Ajouter des fichiers"}
          <input ref={fileRef} type="file" multiple className="hidden" onChange={handleUpload} />
        </label>
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-center justify-between mb-3 px-4 py-2.5 bg-red-50 border border-red-100 rounded-lg text-red-700 text-sm">
          {error}
          <button type="button" onClick={() => setError("")}><X size={14} /></button>
        </div>
      )}
      {success && (
        <div className="flex items-center justify-between mb-3 px-4 py-2.5 bg-green-50 border border-green-100 rounded-lg text-green-700 text-sm">
          {success}
          <button type="button" onClick={() => setSuccess("")}><X size={14} /></button>
        </div>
      )}

      {/* Stats + select-all */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <p className="text-sm text-gray-500">
            {loading ? "Chargement..." : `${total} fichier${total !== 1 ? "s" : ""}`}
            {selected.size > 0 && (
              <span className="ml-2 text-gray-500 font-medium">· {selected.size} sélectionné{selected.size > 1 ? "s" : ""}</span>
            )}
          </p>
          {files.length > 0 && (
            <button type="button" onClick={selectAll} className="text-xs text-gray-500 hover:underline">
              {selected.size === files.length ? "Tout désélectionner" : "Tout sélectionner"}
            </button>
          )}
        </div>
        {isDragging && (
          <p className="text-sm text-gray-500 font-medium">Déposez les fichiers ici</p>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <Loader2 size={32} className="animate-spin text-gray-500" />
        </div>
      ) : files.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-gray-500 border-2 border-dashed border-gray-100 rounded-xl">
          <ImageIcon size={48} className="mb-4 opacity-25" />
          <p className="font-medium">{search || mimeFilter ? "Aucun fichier trouvé" : "Médiathèque vide"}</p>
          <p className="text-sm mt-1">Glissez-déposez des fichiers ou utilisez le bouton ci-dessus</p>
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
          {files.map((file) => {
            const sel = selected.has(file.id);
            return (
              <div key={file.id} className="relative group aspect-square">
                <button
                  type="button"
                  onClick={() => toggleSelect(file.id)}
                  className={`w-full h-full rounded-lg overflow-hidden border-2 transition-all bg-gray-50 ${
                    sel ? "border-gray-400 shadow-md" : "border-transparent hover:border-gray-100"
                  }`}
                  title={file.name}
                >
                  {isImg(file.mime) ? (
                    <img src={absUrl(file.url)} alt={file.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-1">
                      <span className="text-[10px] font-bold text-gray-500 uppercase">{file.ext?.replace(".", "") ?? "?"}</span>
                      <span className="text-[9px] text-gray-500 text-center break-all leading-tight line-clamp-2">{file.name}</span>
                    </div>
                  )}
                  {sel && (
                    <div className="absolute inset-0 bg-gray-100 flex items-start justify-start p-1.5">
                      <div className="bg-[#1d2327] text-white rounded-full p-0.5">
                        <Check size={10} />
                      </div>
                    </div>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setPreview(file)}
                  className="absolute top-1 right-1 bg-black/60 text-white rounded p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Aperçu"
                >
                  <Eye size={11} />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-auto rounded-lg border border-gray-100">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-[#1d2327] text-xs font-semibold">
              <tr>
                <th className="w-10 px-3 py-2.5 text-left">
                  <input type="checkbox" checked={selected.size === files.length && files.length > 0} onChange={selectAll} className="accent-gray-400" />
                </th>
                <th className="px-3 py-2.5 text-left">Fichier</th>
                <th className="px-3 py-2.5 text-left hidden md:table-cell">Type</th>
                <th className="px-3 py-2.5 text-left hidden lg:table-cell">Taille</th>
                <th className="px-3 py-2.5 text-left hidden lg:table-cell">Dimensions</th>
                <th className="px-3 py-2.5 text-left hidden xl:table-cell">Ajouté le</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {files.map((file) => {
                const sel = selected.has(file.id);
                return (
                  <tr key={file.id} className={`hover:bg-[#f9f9f9] ${sel ? "bg-gray-50" : ""}`}>
                    <td className="px-3 py-2">
                      <input type="checkbox" checked={sel} onChange={() => toggleSelect(file.id)} className="accent-gray-400" />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 shrink-0 rounded bg-gray-50 overflow-hidden border border-gray-100">
                          {isImg(file.mime) ? (
                            <img src={absUrl(file.url)} alt={file.name} className="w-full h-full object-cover" loading="lazy" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-gray-500 uppercase">
                              {file.ext?.replace(".", "") ?? "?"}
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[#1d2327] font-medium truncate max-w-[200px]">{file.name}</p>
                          <p className="text-gray-500 text-xs">{formatSize(file.size)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-gray-500 hidden md:table-cell">{file.mime}</td>
                    <td className="px-3 py-2 text-gray-500 tabular-nums hidden lg:table-cell">{formatSize(file.size)}</td>
                    <td className="px-3 py-2 text-gray-500 hidden lg:table-cell">
                      {file.width && file.height ? `${file.width}×${file.height}` : ""}
                    </td>
                    <td className="px-3 py-2 text-gray-500 hidden xl:table-cell">{formatDate(file.createdAt)}</td>
                    <td className="px-3 py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setPreview(file)}
                          className="p-1.5 rounded text-gray-500 hover:text-gray-500 hover:bg-gray-100 transition-colors"
                          title="Aperçu"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm([file.id])}
                          className="p-1.5 rounded text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {pageCount > 1 && (
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
          <p className="text-sm text-gray-500">
            Page {page} sur {pageCount} · {total} fichier{total !== 1 ? "s" : ""}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="flex items-center gap-1 px-3 py-1.5 text-sm border border-gray-100 rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft size={14} /> Précédent
            </button>
            <button
              type="button"
              disabled={page === pageCount}
              onClick={() => setPage((p) => p + 1)}
              className="flex items-center gap-1 px-3 py-1.5 text-sm border border-gray-100 rounded-lg bg-white hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Suivant <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Preview modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70" onClick={() => setPreview(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <div className="min-w-0">
                <p className="font-medium text-[#1d2327] truncate">{preview.name}</p>
                <p className="text-xs text-gray-500">{formatSize(preview.size)}{preview.width ? ` · ${preview.width}×${preview.height}` : ""} · {preview.mime}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-3">
                <a
                  href={absUrl(preview.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-gray-500 hover:underline"
                >
                  Ouvrir
                </a>
                <button
                  type="button"
                  onClick={() => { setDeleteConfirm([preview.id]); }}
                  className="p-1.5 rounded text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                  title="Supprimer"
                >
                  <Trash2 size={14} />
                </button>
                <button type="button" onClick={() => setPreview(null)} className="p-1.5 rounded hover:bg-gray-50 text-gray-500">
                  <X size={16} />
                </button>
              </div>
            </div>
            {isImg(preview.mime) ? (
              <div className="bg-gray-50 flex items-center justify-center min-h-[300px] max-h-[60vh]">
                <img src={absUrl(preview.url)} alt={preview.name} className="max-w-full max-h-[60vh] object-contain" />
              </div>
            ) : (
              <div className="bg-gray-50 flex flex-col items-center justify-center py-16 gap-3">
                <span className="text-4xl font-bold text-gray-500/40 uppercase">{preview.ext?.replace(".", "")}</span>
                <p className="text-gray-500 text-sm">{preview.name}</p>
                <a
                  href={absUrl(preview.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 px-4 py-2 text-sm bg-[#1d2327] text-white rounded-lg hover:bg-black"
                >
                  Télécharger
                </a>
              </div>
            )}
            <div className="px-5 py-3 text-xs text-gray-500 border-t border-gray-100">
              URL : <span className="text-[#1d2327] font-mono break-all">{absUrl(preview.url)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm modal */}
      {deleteConfirm.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full">
            <h3 className="font-semibold text-[#1d2327] mb-2">Confirmer la suppression</h3>
            <p className="text-sm text-gray-500 mb-5">
              {deleteConfirm.length === 1
                ? "Supprimer ce fichier ? Cette action est irréversible."
                : `Supprimer ${deleteConfirm.length} fichiers ? Cette action est irréversible.`}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setDeleteConfirm([])}
                className="px-4 py-2 text-sm border border-gray-100 rounded-lg hover:bg-gray-50 text-[#1d2327]"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => deleteFiles(deleteConfirm)}
                className="px-4 py-2 text-sm bg-red-600 hover:bg-[#d63638] text-white rounded-lg"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
