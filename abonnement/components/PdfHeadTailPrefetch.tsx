import { PDF_HEAD_PREFETCH_RANGE } from "@/lib/pdf-reader-config";
import { PDFJS_WORKER_SRC } from "@/lib/pdfjs-client";

type PdfHeadTailPrefetchProps = {
  pdfUrl: string;
  /** credentials pour /api/reader/* ; omit pour /uploads démo */
  credentials?: "omit" | "include";
};

/**
 * Préfetch synchrone dès le parse HTML (avant React) + preload worker pdf.js.
 * Un Range tête suffit avec PDF linearisés (Fast Web View / qpdf).
 */
export default function PdfHeadTailPrefetch({
  pdfUrl,
  credentials = "omit",
}: PdfHeadTailPrefetchProps) {
  const url = pdfUrl.trim();
  if (!url) return null;

  const safeUrl = JSON.stringify(url);
  const creds = JSON.stringify(credentials);

  return (
    <>
      <link rel="modulepreload" href={PDFJS_WORKER_SRC} />
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){try{var u=${safeUrl},c=${creds};fetch(u,{credentials:c,headers:{Range:${JSON.stringify(PDF_HEAD_PREFETCH_RANGE)}}});}catch(e){}})();`,
        }}
      />
    </>
  );
}
