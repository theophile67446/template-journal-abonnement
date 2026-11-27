"use client";

import { useState, useEffect, useRef } from "react";
import { Image as ImageIcon, Search, Loader2, X, ChevronLeft, ChevronRight } from "lucide-react";
import { normalizeStrapiUrl } from "@/lib/mediaUrl";

interface MediaFile {
  id: number;
  url: string;
  name: string;
  mime: string;
  width?: number;
  height?: number;
  size: number;
  createdAt: string;
}

interface GalleryButtonProps {
  onSelect: (media: { id: number; url: string; name: string }) => void;
}

const PAGE_SIZE = 24;

export default function GalleryButton({ onSelect }: GalleryButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pageCount = Math.ceil(total / PAGE_SIZE);

  async function load(p: number, s: string) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(p),
        pageSize: String(PAGE_SIZE),
        mime: "image",
      });
      if (s) params.set("search", s);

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
      setError("Impossible de charger la galerie.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isOpen && files.length === 0) {
      load(1, search);
    }
  }, [isOpen]);

  function handleSearchChange(v: string) {
    setSearch(v);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(1);
      load(1, v);
    }, 350);
  }

  function handleSelect(media: MediaFile) {
    onSelect({
      id: media.id,
      url: normalizeStrapiUrl(media.url),
      name: media.name,
    });
    setIsOpen(false);
  }

  return (
    <>
      {/* Bouton Galerie */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 text-[13px] text-gray-500 hover:text-gray-500-deep transition-colors font-medium"
      >
        <ImageIcon size={13} />
        Galerie
      </button>

      {/* Modal galerie */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-semibold text-[#1d2327]">Sélectionner une image</h2>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[#98a2b3] hover:text-[#1d2327]"
              >
                <X size={20} />
              </button>
            </div>

            {/* Search */}
            <div className="p-3 border-b border-gray-100 bg-gray-50/50">
              <div className="relative flex items-center">
                <Search size={13} className="absolute left-3 text-[#98a2b3]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Chercher une image..."
                  className="w-full pl-9 pr-3 py-2 text-[13px] border border-gray-100 rounded bg-white focus:outline-none focus:border-gray-400"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange("")}
                    className="absolute right-3 text-[#98a2b3] hover:text-[#1d2327]"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Gallery content */}
            <div className="flex-1 overflow-y-auto p-4">
              {error && (
                <div className="text-center py-8 text-[#d63638] text-[13px]">
                  {error}
                </div>
              )}

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={20} className="animate-spin text-[#646970]" />
                </div>
              ) : files.length > 0 ? (
                <div className="grid grid-cols-4 gap-2">
                  {files.map((media) => (
                    <button
                      key={media.id}
                      type="button"
                      onClick={() => handleSelect(media)}
                      className="relative group rounded border border-gray-100 overflow-hidden hover:border-gray-400 transition-colors"
                    >
                      <img
                        src={normalizeStrapiUrl(media.url)}
                        alt={media.name}
                        className="w-full h-[100px] object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <ImageIcon size={16} className="text-white" />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-[#98a2b3] text-[12px]">
                  Aucune image trouvée
                </div>
              )}
            </div>

            {/* Pagination */}
            {pageCount > 1 && (
              <div className="p-3 border-t border-gray-100 flex items-center justify-between">
                <div className="text-[12px] text-[#646970]">
                  Page {page} sur {pageCount}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1.5 border border-gray-100 rounded hover:border-gray-400 disabled:opacity-50"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage(p => Math.min(pageCount, p + 1))}
                    disabled={page === pageCount}
                    className="p-1.5 border border-gray-100 rounded hover:border-gray-400 disabled:opacity-50"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
