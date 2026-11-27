import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/AppContext";

export default function PDFReader() {
  const { editions, readingEdition, setReadingEdition, setData } = useApp();
  const [zoom, setZoom] = useState(100);
  const [page, setPage] = useState(1);
  const edition = editions.find((item) => item.id === readingEdition);

  if (!edition) {
    return null;
  }

  const currentEdition = edition;



  async function handleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      toast.info("Le mode plein ecran n'est pas disponible sur ce navigateur.");
    }
  }

  return (
    <div className="flex h-screen flex-col bg-gray-900">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-700 bg-gray-800 px-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setReadingEdition(null)}
            className="gap-1.5 text-gray-300 hover:bg-gray-700 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Button>
          <div className="h-5 w-px bg-gray-600" />
          <div>
            <div className="text-sm font-semibold text-white">{currentEdition.title}</div>
            <div className="text-[11px] text-gray-400">
              {currentEdition.date} - {currentEdition.typeLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setZoom((value) => Math.max(50, value - 10))}
            className="text-gray-300 hover:bg-gray-700 hover:text-white"
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="w-12 text-center text-xs text-gray-400">{zoom}%</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setZoom((value) => Math.min(200, value + 10))}
            className="text-gray-300 hover:bg-gray-700 hover:text-white"
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <div className="mx-1 h-5 w-px bg-gray-600" />

          <Button
            variant="ghost"
            size="sm"
            onClick={handleFullscreen}
            className="text-gray-300 hover:bg-gray-700 hover:text-white"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center overflow-auto p-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="rounded-sm bg-white shadow-2xl"
          style={{ transform: `scale(${zoom / 100})`, transformOrigin: "center center" }}
        >
          <div className="border-b border-gray-100 px-4 py-3 text-xs uppercase tracking-[0.25em] text-gray-400">
            <BookOpen className="mr-2 inline h-3.5 w-3.5" />
            Lecture securisee - page {page}
          </div>
          <img
            src={currentEdition.cover}
            alt={currentEdition.title}
            className="max-h-[72vh] w-auto"
          />
        </motion.div>
      </div>

      <footer className="flex h-12 shrink-0 items-center justify-center gap-4 border-t border-gray-700 bg-gray-800 px-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setPage((value) => Math.max(1, value - 1))}
          disabled={page === 1}
          className="text-gray-300 hover:bg-gray-700 hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm text-gray-300">
          Page <span className="font-semibold text-white">{page}</span> / {currentEdition.pages}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setPage((value) => Math.min(currentEdition.pages, value + 1))}
          disabled={page === currentEdition.pages}
          className="text-gray-300 hover:bg-gray-700 hover:text-white"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </footer>
    </div>
  );
}
