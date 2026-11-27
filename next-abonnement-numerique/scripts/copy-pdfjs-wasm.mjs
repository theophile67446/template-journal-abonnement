import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function copyDir(source, target, label) {
  if (!existsSync(source)) {
    console.warn(`[copy-pdfjs-assets] ${label} introuvable, ignore.`);
    return;
  }
  mkdirSync(path.dirname(target), { recursive: true });
  cpSync(source, target, { recursive: true, force: true });
  console.log(`[copy-pdfjs-assets] Copie ${label} → ${path.relative(root, target)}`);
}

const wasmSource = path.join(root, "node_modules", "pdfjs-dist", "wasm");
const wasmTarget = path.join(root, "public", "pdfjs", "wasm");
copyDir(wasmSource, wasmTarget, "wasm");

const workerSource = path.join(
  root,
  "node_modules",
  "pdfjs-dist",
  "build",
  "pdf.worker.min.mjs"
);
const workerTargetDir = path.join(root, "public", "pdfjs", "worker");
if (existsSync(workerSource)) {
  mkdirSync(workerTargetDir, { recursive: true });
  cpSync(workerSource, path.join(workerTargetDir, "pdf.worker.min.mjs"), {
    force: true,
  });
  console.log("[copy-pdfjs-assets] Copie worker → public/pdfjs/worker");
} else {
  console.warn("[copy-pdfjs-assets] pdf.worker.min.mjs introuvable, ignore.");
}
