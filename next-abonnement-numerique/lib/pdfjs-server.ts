import "server-only";

import path from "node:path";
import { pathToFileURL } from "node:url";

function getServerWasmUrl(): string {
  const wasmDir = path.join(process.cwd(), "node_modules", "pdfjs-dist", "wasm");
  return pathToFileURL(`${wasmDir}${path.sep}`).href;
}

export const PDFJS_SERVER_OPTIONS = {
  useSystemFonts: true,
  isImageDecoderSupported: false,
  wasmUrl: getServerWasmUrl(),
} as const;
