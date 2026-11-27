"use client";

import { pdfjs } from "react-pdf";

/** Worker pdf.js servi depuis public/ (URL stable → preload + cache navigateur). */
export const PDFJS_WORKER_SRC = "/pdfjs/worker/pdf.worker.min.mjs";

/** WASM OpenJPEG / QCMS servis depuis public/ (voir scripts/copy-pdfjs-wasm.mjs). */
export const PDFJS_WASM_URL = "/pdfjs/wasm/";

export const PDFJS_CLIENT_OPTIONS = {
  isImageDecoderSupported: false,
  wasmUrl: PDFJS_WASM_URL,
} as const;

let configured = false;

/** Configure le worker une seule fois (lecteur, admin client). */
export function configurePdfjsClient() {
  if (configured || typeof window === "undefined") return;
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_SRC;
  configured = true;
}

configurePdfjsClient();
