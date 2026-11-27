"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import ImageExt from "@tiptap/extension-image";
import LinkExt from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";
import CodeBlock from "@tiptap/extension-code-block";
import HorizontalRule from "@tiptap/extension-horizontal-rule";
import Strike from "@tiptap/extension-strike";
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading1, Heading2, Heading3, Pilcrow,
  List, ListOrdered, Quote, Code, CodeSquare,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Link as LinkIcon, Image as ImageIcon, Minus, Table as TableIcon,
  Undo2, Redo2, Highlighter, Palette, X, Check,
  Upload, Maximize2, FileCode2, MoreHorizontal, Search, Loader2,
} from "lucide-react";
import { toast } from "sonner";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

// ── Toolbar button ─────────────────────────────────────────────────────────────
function Btn({
  onClick, active = false, disabled = false, title, children,
}: {
  onClick: () => void; active?: boolean; disabled?: boolean;
  title?: string; children: React.ReactNode;
}) {
  return (
    <button
      type="button" onClick={onClick} disabled={disabled} title={title}
      className={`p-1.5 rounded transition-colors text-[13px] font-medium select-none
        ${active ? "bg-[#1d2327] text-white" : "text-[#646970] hover:bg-gray-200 hover:text-[#1d2327]"}
        ${disabled ? "opacity-30 cursor-not-allowed" : ""}
      `}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <div className="w-px h-5 bg-gray-200 mx-0.5 self-center" />;
}

// ── Link popup ─────────────────────────────────────────────────────────────────
function LinkPopup({ onConfirm, onClose, initial = "" }: {
  onConfirm: (url: string) => void; onClose: () => void; initial?: string;
}) {
  const [url, setUrl] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); ref.current?.select(); }, []);
  return (
    <div className="absolute z-50 top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-3 flex gap-2 min-w-[320px]">
      <input
        ref={ref} value={url} onChange={e => setUrl(e.target.value)}
        placeholder="https://exemple.cm/article" className="flex-1 text-[13px] border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:border-gray-400"
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); onConfirm(url); } if (e.key === "Escape") onClose(); }}
      />
      <button type="button" onClick={() => onConfirm(url)} className="p-1.5 bg-[#1d2327] text-white rounded hover:bg-black">
        <Check size={14} />
      </button>
      <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-700 rounded hover:bg-gray-100">
        <X size={14} />
      </button>
    </div>
  );
}

// ── Professional Image Insert Dialog (WordPress-grade, no window.alert) ───────────
function ImagePopup({ onInsert, onClose }: {
  onInsert: (src: string, alt?: string) => void; onClose: () => void;
}) {
  const STRAPI_PUBLIC = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";
  const PAGE_SIZE = 20;

  const [tab, setTab] = useState<"gallery" | "upload" | "url">("gallery");
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");

  // Gallery state (integrated, like GalleryButton + MediaPicker)
  const [galleryFiles, setGalleryFiles] = useState<any[]>([]);
  const [galleryTotal, setGalleryTotal] = useState(0);
  const [galleryPage, setGalleryPage] = useState(1);
  const [gallerySearch, setGallerySearch] = useState("");
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryError, setGalleryError] = useState("");

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const pageCount = Math.ceil(galleryTotal / PAGE_SIZE);

  async function loadGallery(p: number, s: string) {
    setGalleryLoading(true);
    setGalleryError("");
    try {
      const params = new URLSearchParams({
        page: String(p),
        pageSize: String(PAGE_SIZE),
        mime: "image",
      });
      if (s) params.set("search", s);
      const res = await fetch(`/api/media?${params}`);
      if (!res.ok) throw new Error("Erreur chargement galerie");
      const data = await res.json();
      const files = Array.isArray(data) ? data : (data.results ?? data ?? []);
      setGalleryFiles(files);
      setGalleryTotal(data.pagination?.total ?? files.length);
    } catch (e: any) {
      setGalleryError("Impossible de charger la galerie.");
    } finally {
      setGalleryLoading(false);
    }
  }

  // Load gallery when switching to gallery tab
  useEffect(() => {
    if (tab === "gallery") {
      loadGallery(galleryPage, gallerySearch);
    }
  }, [tab, galleryPage, gallerySearch]);

  function handleGallerySearch(v: string) {
    setGallerySearch(v);
    setGalleryPage(1);
  }

  function selectFromGallery(media: any) {
    const fullUrl = media.url?.startsWith("http") ? media.url : `${STRAPI_PUBLIC}${media.url}`;
    onInsert(fullUrl, alt || media.name || "Image");
  }

  // Upload handling (with drag & drop support inside the modal)
  async function performUpload(file: File) {
    setUploading(true);
    setUploadProgress(10);
    try {
      const fd = new FormData();
      fd.append("files", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      setUploadProgress(70);
      if (!res.ok) throw new Error("Upload échoué");
      const [data] = await res.json();
      const imgUrl = data.url.startsWith("http") ? data.url : `${STRAPI_PUBLIC}${data.url}`;
      setUploadProgress(100);
      onInsert(imgUrl, alt || file.name);
      toast.success("Image importée et insérée avec succès");
      // reset local
      setPendingFile(null);
    } catch (e: any) {
      toast.error(e?.message || "Erreur lors de l'import de l'image");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }

  function handleFileSelect(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Veuillez sélectionner un fichier image");
      return;
    }
    setPendingFile(file);
  }

  function triggerUpload() {
    if (pendingFile) {
      performUpload(pendingFile);
    } else if (fileRef.current) {
      fileRef.current.click();
    }
  }

  // Drag & drop handlers for upload tab
  function onDragOver(e: React.DragEvent) { e.preventDefault(); e.stopPropagation(); }
  function onDrop(e: React.DragEvent) {
    e.preventDefault(); e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[860px] max-h-[92vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <ImageIcon size={18} className="text-[#1d2327]" />
            <div>
              <div className="font-semibold text-[#1d2327] text-[15px]">Insérer une image</div>
              <div className="text-[11px] text-gray-500">Galerie • Import • URL externe</div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-700 rounded hover:bg-gray-100"><X size={18} /></button>
        </div>

        {/* Tabs - WordPress style clean tabs */}
        <div className="flex border-b border-gray-100 bg-gray-50/60 px-2">
          {[
            { key: "gallery", label: "Galerie média", icon: <ImageIcon size={14} /> },
            { key: "upload", label: "Importer un fichier", icon: <Upload size={14} /> },
            { key: "url", label: "URL externe", icon: <LinkIcon size={14} /> },
          ].map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as any)}
              className={`flex items-center gap-1.5 px-5 py-2.5 text-[13px] font-medium border-b-2 -mb-px transition-colors
                ${tab === t.key ? "border-[#1d2327] text-[#1d2327]" : "border-transparent text-gray-500 hover:text-[#1d2327]"}`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-auto p-5 space-y-4">
          {/* GALERIE TAB */}
          {tab === "gallery" && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="text"
                    value={gallerySearch}
                    onChange={e => handleGallerySearch(e.target.value)}
                    placeholder="Rechercher dans la médiathèque…"
                    className="w-full pl-9 pr-3 py-2 text-[13px] border border-gray-200 rounded-lg focus:outline-none focus:border-gray-400"
                  />
                </div>
                <button type="button" onClick={() => loadGallery(1, gallerySearch)} className="px-3 py-2 text-xs border border-gray-200 rounded-lg hover:bg-gray-50">Actualiser</button>
              </div>

              {galleryError && <div className="text-red-600 text-sm">{galleryError}</div>}

              {galleryLoading ? (
                <div className="flex items-center justify-center h-48"><Loader2 className="animate-spin text-gray-400" size={24} /></div>
              ) : galleryFiles.length === 0 ? (
                <div className="text-center py-10 text-gray-500 text-sm">Aucune image trouvée.</div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-[320px] overflow-auto pr-1">
                  {galleryFiles.map((m, idx) => {
                    const u = m.url?.startsWith("http") ? m.url : `${STRAPI_PUBLIC}${m.url}`;
                    return (
                      <button key={m.id || idx} type="button" onClick={() => selectFromGallery(m)}
                        className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-gray-100 hover:border-[#1d2327] focus:border-[#1d2327] bg-gray-50">
                        <img src={u} alt={m.name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform" />
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 px-2 py-1 text-[10px] text-white truncate opacity-90 group-hover:opacity-100">
                          {m.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {pageCount > 1 && (
                <div className="flex items-center justify-between text-xs pt-1 text-gray-500">
                  <span>Page {galleryPage} / {pageCount}</span>
                  <div className="flex gap-1.5">
                    <button disabled={galleryPage === 1} onClick={() => setGalleryPage(p => Math.max(1, p-1))} className="px-2 py-1 border rounded disabled:opacity-40">Précédent</button>
                    <button disabled={galleryPage >= pageCount} onClick={() => setGalleryPage(p => Math.min(pageCount, p+1))} className="px-2 py-1 border rounded disabled:opacity-40">Suivant</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* UPLOAD TAB — pro drag & drop */}
          {tab === "upload" && (
            <div className="space-y-4">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => handleFileSelect(e.target.files?.[0])} />

              <div
                ref={dropRef}
                onDragOver={onDragOver}
                onDrop={onDrop}
                onClick={() => fileRef.current?.click()}
                className={`group border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all
                  ${pendingFile ? "border-[#0A8A43] bg-emerald-50/40" : "border-gray-200 hover:border-gray-400 hover:bg-gray-50/60"}`}
              >
                {uploading ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-8 h-8 border-4 border-[#1d2327] border-t-transparent rounded-full animate-spin" />
                    <div className="text-sm text-gray-600">Téléversement en cours… {uploadProgress}%</div>
                  </div>
                ) : pendingFile ? (
                  <div className="flex flex-col items-center gap-2">
                    <img src={URL.createObjectURL(pendingFile)} alt="preview" className="max-h-32 rounded shadow" />
                    <div className="text-sm font-medium text-[#1d2327]">{pendingFile.name}</div>
                    <div className="text-[11px] text-gray-500">{(pendingFile.size / 1024).toFixed(0)} Ko</div>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setPendingFile(null); }} className="text-xs text-red-600 hover:underline">Changer de fichier</button>
                  </div>
                ) : (
                  <>
                    <Upload size={32} className="mx-auto text-gray-400 mb-3" />
                    <div className="font-medium text-[#1d2327]">Glissez une image ici ou cliquez pour parcourir</div>
                    <div className="text-xs text-gray-500 mt-1">JPG, PNG, WebP, GIF — max recommandé 10 Mo</div>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={uploading || !pendingFile}
                onClick={triggerUpload}
                className="w-full py-2.5 rounded-lg bg-[#1d2327] text-white text-sm font-medium hover:bg-black disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {uploading ? "Import en cours…" : "Importer et insérer l'image"}
              </button>
            </div>
          )}

          {/* URL EXTERNE TAB */}
          {tab === "url" && (
            <div className="space-y-3 max-w-md">
              <div>
                <label className="block text-[12px] font-medium text-gray-600 mb-1">URL de l’image (https://…)</label>
                <input
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  placeholder="https://exemple.com/photo.jpg"
                  className="w-full text-[13px] border border-gray-200 rounded-lg px-3 py-2.5 focus:outline-none focus:border-gray-400"
                />
              </div>
              <button
                type="button"
                disabled={!url}
                onClick={() => url && onInsert(url, alt)}
                className="mt-1 w-full py-2 rounded-lg bg-[#1d2327] hover:bg-black disabled:opacity-50 text-white text-sm font-medium"
              >
                Insérer l’image depuis l’URL
              </button>
            </div>
          )}

          {/* Shared Alt field (professional) */}
          <div className="pt-2 border-t border-gray-100">
            <label className="block text-[12px] font-medium text-gray-600 mb-1">Texte alternatif (alt) — important pour l’accessibilité & SEO</label>
            <input
              value={alt}
              onChange={e => setAlt(e.target.value)}
              placeholder="Décrivez l’image (ex: Le président lors du sommet de la CEMAC)"
              className="w-full text-[13px] border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-gray-400"
            />
            <p className="text-[10px] text-gray-400 mt-1">Ce texte sera utilisé comme attribut alt de l’image.</p>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-5 py-3 border-t bg-gray-50 flex items-center justify-between text-[12px]">
          <div className="text-gray-500">Les images sont stockées dans la médiathèque Strapi</div>
          <button type="button" onClick={onClose} className="px-4 py-1.5 text-gray-600 hover:text-gray-800">Fermer</button>
        </div>
      </div>
    </div>
  );
}

// ── Color picker ───────────────────────────────────────────────────────────────
const COLORS = [
  "#000000", "#374151", "#6B7280", "#D1D5DB", "#FFFFFF",
  "#DC2626", "#EA580C", "#D97706", "#65A30D", "#16A34A",
  "#059669", "#0891B2", "#2563EB", "#7C3AED", "#DB2777",
  "#F87171", "#FDBA74", "#FDE047", "#86EFAC", "#93C5FD",
  "#F21F26", "#0A8A43", "#1FA9E1", "#E8C21A", "#066833",
];

function ColorPicker({ onColor, onClose }: { onColor: (c: string) => void; onClose: () => void }) {
  return (
    <div className="absolute z-50 top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg p-3">
      <div className="grid grid-cols-5 gap-1.5">
        {COLORS.map(c => (
          <button key={c} type="button" onClick={() => { onColor(c); onClose(); }}
            className="w-6 h-6 rounded border border-gray-200 hover:scale-110 transition-transform"
            style={{ background: c }} title={c} />
        ))}
      </div>
      <button type="button" onClick={() => { onColor(""); onClose(); }}
        className="mt-2 w-full text-[11px] text-gray-500 hover:text-gray-700 text-center">
        Réinitialiser
      </button>
    </div>
  );
}

// ── Main editor ────────────────────────────────────────────────────────────────
export default function RichTextEditor({ value, onChange, placeholder = "Contenu de l'article…", className = "" }: Props) {
  const [showLinkPopup, setShowLinkPopup] = useState(false);
  const [showImagePopup, setShowImagePopup] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showHighlightPicker, setShowHighlightPicker] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [sourceHTML, setSourceHTML] = useState("");
  const linkRef = useRef<HTMLDivElement>(null);

  // Extend Image to support alignment (left | center | right | full) like professional editors / WP
  const ImageWithAlign = ImageExt.extend({
    name: "image",
    addAttributes() {
      return {
        ...this.parent?.(),
        align: {
          default: "center",
          parseHTML: (element) => element.getAttribute("data-align") || element.className.match(/align-(left|center|right|full)/)?.[1] || "center",
          renderHTML: (attributes) => {
            const align = attributes.align || "center";
            const alignClass =
              align === "left" ? "align-left float-left mr-4" :
              align === "right" ? "align-right float-right ml-4" :
              align === "full" ? "align-full w-full" : "align-center mx-auto";
            return {
              "data-align": align,
              class: `rounded-lg max-w-full h-auto my-4 block ${alignClass}`.trim(),
            };
          },
        },
        alt: { default: "" },
      };
    },
  });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        horizontalRule: false,
        strike: false,
      }),
      Strike,
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      ImageWithAlign.configure({
        // base attrs handled in extend
      }),
      LinkExt.configure({
        openOnClick: false,
        HTMLAttributes: { class: "text-blue-600 underline cursor-pointer" },
      }),
      CodeBlock.configure({
        HTMLAttributes: { class: "bg-gray-900 text-gray-100 rounded-lg p-4 font-mono text-[13px] overflow-x-auto my-4" },
      }),
      HorizontalRule.configure({
        HTMLAttributes: { class: "border-gray-300 my-6" },
      }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder }),
    ],
    content: value || "",
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: "focus:outline-none prose prose-sm max-w-none",
        spellcheck: "true",
      },
      handleDrop: (view, event, _slice, moved) => {
        // Support drag & drop images directly into editor (professional UX like WP/Gutenberg)
        if (moved || !event.dataTransfer) return false;
        const files = Array.from(event.dataTransfer.files);
        const imageFile = files.find(f => f.type.startsWith("image/"));
        if (!imageFile) return false;

        event.preventDefault();
        handleImageFileDrop(imageFile);
        return true;
      },
    },
  });

  // Reliable sync: only when value prop changes from outside (e.g. load different article).
  // We track last set value to avoid reacting to our own onUpdate emissions.
  const lastSetValue = useRef<string>("");
  useEffect(() => {
    if (!editor) return;
    const currentHTML = editor.getHTML();
    // Normalize empty
    const incoming = value || "";
    if (incoming !== currentHTML && incoming !== lastSetValue.current) {
      lastSetValue.current = incoming;
      // setContent — avoid polluting undo stack on initial/external load
      editor.commands.setContent(incoming);
    }
  }, [value, editor]);

  const insertImage = useCallback((src: string, alt?: string) => {
    if (!editor) return;
    editor.chain().focus().setImage({ src, alt: alt ?? "" }).run();
    setShowImagePopup(false);
    toast.success("Image insérée");
  }, [editor]);

  const setLink = useCallback((url: string) => {
    if (!editor) return;
    if (!url) {
      editor.chain().focus().unsetLink().run();
    } else {
      const href = url.startsWith("http") ? url : `https://${url}`;
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    }
    setShowLinkPopup(false);
  }, [editor]);

  // Open professional "Code HTML" source editor (inspired by WordPress Classic Editor "Texte" tab)
  function openSourceEditor() {
    if (!editor) return;
    setSourceHTML(editor.getHTML());
    setShowSourceModal(true);
  }

  function applySourceHTML() {
    if (!editor) return;
    try {
      editor.chain().focus().setContent(sourceHTML || "").run();
      onChange(sourceHTML || "");
      setShowSourceModal(false);
      toast.success("Contenu HTML appliqué");
    } catch {
      toast.error("HTML invalide — vérifiez la syntaxe");
    }
  }

  // Handle dropped image file (from drag&drop on editor)
  const handleImageFileDrop = useCallback(async (file: File) => {
    if (!editor) return;
    try {
      const fd = new FormData();
      fd.append("files", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("Upload échoué");
      const [data] = await res.json();
      const imgUrl = data.url.startsWith("http") ? data.url : `${process.env.NEXT_PUBLIC_STRAPI_URL ?? ""}${data.url}`;
      editor.chain().focus().setImage({ src: imgUrl, alt: file.name }).run();
      toast.success("Image ajoutée par glisser-déposer");
    } catch (e) {
      toast.error("Échec de l'ajout de l'image par glisser-déposer");
    }
  }, [editor]);

  // Alignment controls for selected image (pro feature)
  const setImageAlign = useCallback((align: "left" | "center" | "right" | "full") => {
    if (!editor) return;
    // We update the currently selected image node attributes
    editor.chain().focus().updateAttributes("image", { align }).run();
  }, [editor]);

  const removeSelectedImage = useCallback(() => {
    if (!editor) return;
    editor.chain().focus().deleteSelection().run();
  }, [editor]);

  if (!editor) return null;

  const currentLink = editor.getAttributes("link").href ?? "";

  return (
    <>
      {/* Fullscreen overlay */}
      {isFullscreen && (
        <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setIsFullscreen(false)} />
      )}

      <div className={`border border-gray-200 rounded-xl overflow-hidden bg-white flex flex-col ${className}
        ${isFullscreen ? "fixed inset-4 z-50 shadow-2xl" : ""}
      `}>
        {/* ── Toolbar ── */}
        <div className="bg-gray-50 border-b border-gray-200 p-1.5 flex flex-wrap gap-0.5 items-center sticky top-0 z-10">

          {/* Heading / Block type - WordPress style reliable switch */}
          <select
            value={
              editor.isActive("heading", { level: 1 }) ? "h1"
              : editor.isActive("heading", { level: 2 }) ? "h2"
              : editor.isActive("heading", { level: 3 }) ? "h3"
              : "p"
            }
            onChange={e => {
              const v = e.target.value;
              const chain = editor.chain().focus();
              if (v === "p") {
                chain.setParagraph().run();
              } else {
                const level = parseInt(v[1], 10) as 1 | 2 | 3;
                // Use setHeading (not toggle) so the dropdown always applies the chosen level reliably
                chain.setHeading({ level }).run();
              }
            }}
            className="text-[12px] border border-gray-200 rounded px-2 py-1 bg-white text-[#1d2327] focus:outline-none focus:border-gray-400 h-[30px] font-medium"
            title="Style de paragraphe"
          >
            <option value="p">Paragraphe</option>
            <option value="h1">Titre 1 (H1)</option>
            <option value="h2">Titre 2 (H2)</option>
            <option value="h3">Titre 3 (H3)</option>
          </select>

          <Sep />

          {/* Format */}
          <Btn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")} title="Gras (Ctrl+B)"><Bold size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive("italic")} title="Italique (Ctrl+I)"><Italic size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive("underline")} title="Souligné (Ctrl+U)"><UnderlineIcon size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive("strike")} title="Barré"><Strikethrough size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive("code")} title="Code inline"><Code size={15} /></Btn>
          <Btn
            onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
            title="Supprimer le formatage"
            disabled={!editor.isActive("bold") && !editor.isActive("italic") && !editor.isActive("underline") && !editor.isActive("strike") && !editor.isActive("heading")}
          >
            <MoreHorizontal size={15} />
          </Btn>

          <Sep />

          {/* Color */}
          <div className="relative" ref={linkRef}>
            <Btn onClick={() => { setShowColorPicker(v => !v); setShowHighlightPicker(false); }} title="Couleur du texte">
              <Palette size={15} />
            </Btn>
            {showColorPicker && (
              <ColorPicker onColor={c => c ? editor.chain().focus().setColor(c).run() : editor.chain().focus().unsetColor().run()} onClose={() => setShowColorPicker(false)} />
            )}
          </div>
          <div className="relative">
            <Btn onClick={() => { setShowHighlightPicker(v => !v); setShowColorPicker(false); }} title="Surligner">
              <Highlighter size={15} />
            </Btn>
            {showHighlightPicker && (
              <ColorPicker onColor={c => c ? editor.chain().focus().setHighlight({ color: c }).run() : editor.chain().focus().unsetHighlight().run()} onClose={() => setShowHighlightPicker(false)} />
            )}
          </div>

          <Sep />

          {/* Alignment */}
          <Btn onClick={() => editor.chain().focus().setTextAlign("left").run()} active={editor.isActive({ textAlign: "left" })} title="Aligner à gauche"><AlignLeft size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().setTextAlign("center").run()} active={editor.isActive({ textAlign: "center" })} title="Centrer"><AlignCenter size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().setTextAlign("right").run()} active={editor.isActive({ textAlign: "right" })} title="Aligner à droite"><AlignRight size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().setTextAlign("justify").run()} active={editor.isActive({ textAlign: "justify" })} title="Justifier"><AlignJustify size={15} /></Btn>

          <Sep />

          {/* Lists */}
          <Btn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive("bulletList")} title="Liste à puces"><List size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive("orderedList")} title="Liste numérotée"><ListOrdered size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive("blockquote")} title="Bloc de citation"><Quote size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive("codeBlock")} title="Bloc de code"><CodeSquare size={15} /></Btn>

          <Sep />

          {/* Media */}
          <div className="relative">
            <Btn onClick={() => setShowLinkPopup(v => !v)} active={editor.isActive("link")} title="Lien">
              <LinkIcon size={15} />
            </Btn>
            {showLinkPopup && (
              <LinkPopup initial={currentLink} onConfirm={setLink} onClose={() => setShowLinkPopup(false)} />
            )}
          </div>
          <Btn onClick={() => setShowImagePopup(true)} title="Insérer une image"><ImageIcon size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Séparateur horizontal"><Minus size={15} /></Btn>
          <Btn
            onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
            title="Insérer un tableau"
          >
            <TableIcon size={15} />
          </Btn>

          <Sep />

          {/* History */}
          <Btn onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Annuler (Ctrl+Z)"><Undo2 size={15} /></Btn>
          <Btn onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Rétablir (Ctrl+Y)"><Redo2 size={15} /></Btn>

          <Sep />

          {/* Code source HTML (like WP "Texte" / advanced mode) */}
          <Btn onClick={openSourceEditor} title="Mode Code HTML (source)">
            <FileCode2 size={15} />
          </Btn>

          {/* Fullscreen */}
          <div className="ml-auto">
            <Btn onClick={() => setIsFullscreen(v => !v)} title={isFullscreen ? "Quitter le plein écran" : "Plein écran"}>
              <Maximize2 size={15} />
            </Btn>
          </div>
        </div>

        {/* ── Table toolbar (contextual) ── */}
        {editor.isActive("table") && (
          <div className="bg-blue-50 border-b border-blue-100 px-3 py-1.5 flex gap-2 flex-wrap items-center text-[12px] text-blue-700">
            <span className="font-medium">Tableau :</span>
            <button type="button" onClick={() => editor.chain().focus().addColumnBefore().run()} className="hover:underline">+ Colonne avant</button>
            <button type="button" onClick={() => editor.chain().focus().addColumnAfter().run()} className="hover:underline">+ Colonne après</button>
            <button type="button" onClick={() => editor.chain().focus().deleteColumn().run()} className="hover:underline text-red-600">- Colonne</button>
            <span className="text-blue-300">|</span>
            <button type="button" onClick={() => editor.chain().focus().addRowBefore().run()} className="hover:underline">+ Ligne avant</button>
            <button type="button" onClick={() => editor.chain().focus().addRowAfter().run()} className="hover:underline">+ Ligne après</button>
            <button type="button" onClick={() => editor.chain().focus().deleteRow().run()} className="hover:underline text-red-600">- Ligne</button>
            <span className="text-blue-300">|</span>
            <button type="button" onClick={() => editor.chain().focus().deleteTable().run()} className="hover:underline text-red-600">Supprimer le tableau</button>
          </div>
        )}

        {/* ── Image toolbar (contextual, professional) ── */}
        {editor.isActive("image") && (
          <div className="bg-emerald-50 border-b border-emerald-100 px-3 py-1.5 flex gap-2 flex-wrap items-center text-[12px] text-emerald-700">
            <span className="font-medium">Image :</span>
            <button type="button" onClick={() => setImageAlign("left")} className="hover:underline">Gauche</button>
            <button type="button" onClick={() => setImageAlign("center")} className="hover:underline">Centre</button>
            <button type="button" onClick={() => setImageAlign("right")} className="hover:underline">Droite</button>
            <button type="button" onClick={() => setImageAlign("full")} className="hover:underline">Pleine largeur</button>
            <span className="text-emerald-300">|</span>
            <button type="button" onClick={removeSelectedImage} className="hover:underline text-red-600">Supprimer l’image</button>
            <span className="ml-2 text-[10px] text-emerald-600/70">(astuce : double-clic ou sélection puis outils ci-dessus)</span>
          </div>
        )}

        {/* Note: Floating bubble selection menu removed for TipTap v3 compatibility.
            All formatting, alignment (for images), and actions are available in the main toolbar above.
            Image alignment controls also available when an image is focused via main toolbar or by using the HTML source mode. */}

        {/* ── Editor content ── */}
        <div className={`flex-1 overflow-y-auto ${isFullscreen ? "" : "max-h-[600px]"}`}>
          <EditorContent editor={editor} className="rich-editor px-6 py-4" />
        </div>

        {/* ── Status bar ── */}
        <div className="border-t border-gray-100 px-4 py-1.5 flex items-center justify-between bg-gray-50/50 text-[11px] text-gray-400">
          <div>
            {(() => {
              const text = editor.getText() || "";
              const chars = text.length;
              const words = text.trim() ? text.trim().split(/\s+/).length : 0;
              return `${chars} caractères · ${words} mots`;
            })()}
          </div>
          <div className="flex items-center gap-2">
            <span>{editor.isActive("heading", { level: 1 }) ? "H1" : editor.isActive("heading", { level: 2 }) ? "H2" : editor.isActive("heading", { level: 3 }) ? "H3" : editor.isActive("codeBlock") ? "CODE" : "¶"}</span>
            <button type="button" onClick={openSourceEditor} className="hover:text-[#1d2327] underline decoration-dotted" title="Ouvrir l'éditeur HTML source">Code HTML</button>
          </div>
        </div>
      </div>

      {/* Image modal */}
      {showImagePopup && <ImagePopup onInsert={insertImage} onClose={() => setShowImagePopup(false)} />}

      {/* Professional Source Code (HTML) modal — WordPress style "Code" editor */}
      {showSourceModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={() => setShowSourceModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b">
              <div>
                <div className="font-semibold text-[#1d2327]">Code HTML</div>
                <div className="text-[11px] text-gray-500">Édition directe du HTML — modifications avancées uniquement</div>
              </div>
              <button type="button" onClick={() => setShowSourceModal(false)} className="text-gray-400 hover:text-gray-700"><X size={18} /></button>
            </div>
            <div className="p-4">
              <textarea
                value={sourceHTML}
                onChange={e => setSourceHTML(e.target.value)}
                className="w-full h-[420px] font-mono text-[12.5px] leading-relaxed border border-gray-200 rounded-lg p-4 focus:outline-none focus:border-gray-400 bg-[#0b0f12] text-[#d1d5db] resize-y"
                spellCheck={false}
              />
              <div className="text-[11px] text-amber-600 mt-2">Attention : HTML invalide peut casser l'affichage de l'article.</div>
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t bg-gray-50">
              <button type="button" onClick={() => setShowSourceModal(false)} className="px-4 py-1.5 text-[13px] border border-gray-200 rounded-lg hover:bg-white">Annuler</button>
              <button type="button" onClick={applySourceHTML} className="px-5 py-1.5 text-[13px] bg-[#1d2327] hover:bg-black text-white rounded-lg font-medium">Appliquer les modifications</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function BubbleBtn({ onClick, active = false, children, title }: { onClick: () => void; active?: boolean; children: React.ReactNode; title?: string }) {
  return (
    <button type="button" onClick={onClick} title={title}
      className={`p-1.5 rounded transition-colors text-sm ${active ? "bg-white text-[#1d2327]" : "text-white hover:bg-white/20"}`}>
      {children}
    </button>
  );
}
