const fs = require("fs");
const path = require("path");

console.log("=== STEP 1: Canvas module deep check ===");
const canvasModule = require("canvas");

// Check Image constructor deeply
const Img = canvasModule.Image;
console.log("Image constructor:", typeof Img);
console.log("Image prototype:", typeof Img?.prototype);

const img = new Img();
console.log("new Image() succeeded");
console.log("img.src:", typeof img.src);
console.log("img.onload:", typeof img.onload);
console.log("img.onerror:", typeof img.onerror);
console.log("img.width:", img.width);
console.log("img.naturalWidth:", img.naturalWidth);
console.log("img.complete:", img.complete);

// Check what happens when we set img.src on node-canvas Image
img.onload = () => console.log("onload fired");
img.onerror = (e) => console.log("onerror fired:", e);

// Set up global polyfills
globalThis.DOMMatrix = canvasModule.DOMMatrix;
globalThis.ImageData = canvasModule.ImageData;
globalThis.Image = canvasModule.Image;

console.log("\n=== STEP 2: Pdfjs load ===");
const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.mjs");

const workerPath = path.join(process.cwd(), "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.mjs");
const { pathToFileURL } = require("url");
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;
pdfjsLib.GlobalWorkerOptions.workerPort = null;

const wasmPath = path.join(process.cwd(), "node_modules", "pdfjs-dist", "wasm", "openjpeg.wasm");
pdfjsLib.GlobalWorkerOptions.wasmUrl = pathToFileURL(wasmPath).href;

console.log("workerSrc:", pdfjsLib.GlobalWorkerOptions.workerSrc);
console.log("wasmUrl:", pdfjsLib.GlobalWorkerOptions.wasmUrl);

console.log("\n=== STEP 3: Test with minimal PDF ===");
const minimalPdf = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n206\n%%EOF",
  "ascii"
);

async function runTest() {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(minimalPdf),
    useSystemFonts: true,
  });

  const pdfDoc = await loadingTask.promise;
  console.log("PDF loaded:", pdfDoc.numPages, "pages");

  const page = await pdfDoc.getPage(1);
  const viewport = page.getViewport({ scale: 1 });
  console.log("Page viewport:", viewport.width, "x", viewport.height);

  const canvasEl = canvasModule.createCanvas(viewport.width, viewport.height);
  const ctx = canvasEl.getContext("2d");
  if (!ctx) throw new Error("No 2d context");

  console.log("Canvas created, calling page.render()...");

  try {
    const renderTask = page.render({
      canvasContext: ctx,
      viewport: viewport,
    });
    await renderTask.promise;
    console.log("SUCCESS: Page rendered successfully!");

    // Test sharp conversion
    const sharp = require("sharp");
    const dataUrl = canvasEl.toDataURL("image/png");
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
    const buf = Buffer.from(base64, "base64");
    const webp = await sharp(buf).webp({ quality: 92 }).toBuffer();
    console.log("WebP conversion OK:", webp.length, "bytes");
  } catch (e) {
    console.error("RENDER FAILED:", e.message);
    console.error("Stack:", e.stack?.substring(0, 1500));
    console.error("Error type:", e.constructor?.name);
    console.error("Error code:", e.code);
  }
}

runTest().then(() => console.log("\n=== DONE ===")).catch(e => console.error("Fatal:", e.message, e.stack?.substring(0, 500)));
