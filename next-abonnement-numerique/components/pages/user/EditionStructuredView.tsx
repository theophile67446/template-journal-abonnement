"use client";

import EditionTocPanel from "@/components/EditionTocPanel";
import type { Edition } from "@/lib/data";
import type { EditionToc, TocReaderPage } from "@/lib/edition-toc";

interface EditionStructuredViewProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  edition: Edition;
  readerPages: TocReaderPage[];
  toc?: EditionToc | null;
  articleHighlights?: unknown;
  onGoToPage: (editionId: string, pageNumber: number) => void;
}

/** @deprecated Préférer EditionTocPanel — conservé pour compatibilité kiosque. */
export default function EditionStructuredView(props: EditionStructuredViewProps) {
  return <EditionTocPanel {...props} variant="sheet" />;
}
