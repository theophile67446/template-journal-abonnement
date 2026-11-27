const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

// Step 1: Check canvas module capabilities
console.log("=== STEP 1: Canvas module checks ===");
const canvas = require("canvas");
console.log("createCanvas type:", typeof canvas.createCanvas);
console.log("Image type:", typeof canvas.Image);
console.log("ImageData type:", typeof canvas.ImageData);
console.log("DOMMatrix type:", typeof canvas.DOMMatrix);

// Step 2: Test Image constructor
console.log("\n=== STEP 2: Image constructor test ===");
try {
  const img = new canvas.Image();
  console.log("new Image() OK, type:", typeof img);
  console.log("img.src property:", typeof img.src);
  console.log("img.width:", img.width);
  console.log("img.naturalWidth:", img.naturalWidth);
  
  // Does it have onload?
  console.log("img.onload type:", typeof img.onload);
  console.log("img.onerror type:", typeof img.onerror);
} catch(e) {
  console.log("new Image() FAILED:", e.message);
}

// Step 3: Set up polyfills like the conversion code does
console.log("\n=== STEP 3: Polyfill + pdfjs test ===");
globalThis.DOMMatrix = canvas.DOMMatrix;
globalThis.ImageData = canvas.ImageData;
globalThis.Image = canvas.Image;

console.log("globalThis.Image:", typeof globalThis.Image);
console.log("globalThis.ImageData:", typeof globalThis.ImageData);
console.log("globalThis.DOMMatrix:", typeof globalThis.DOMMatrix);

// Test new Image() after polyfill
try {
  const img2 = new globalThis.Image();
  console.log("new globalThis.Image() OK");
} catch(e) {
  console.log("new globalThis.Image() FAILED:", e.message);
}

// Step 4: Try loading pdfjs
console.log("\n=== STEP 4: Try rendering a PDF page ===");
const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.mjs");

// Configure worker
const workerPath = path.join(process.cwd(), "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.mjs");
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;
pdfjsLib.GlobalWorkerOptions.workerPort = null;

const wasmPath = path.join(process.cwd(), "node_modules", "pdfjs-dist", "wasm", "openjpeg.wasm");
pdfjsLib.GlobalWorkerOptions.wasmUrl = pathToFileURL(wasmPath).href;

console.log("Pdfjs loaded, workerSrc:", pdfjsLib.GlobalWorkerOptions.workerSrc);
console.log("wasmUrl:", pdfjsLib.GlobalWorkerOptions.wasmUrl);

// Load a PDF from public folder or download a test one
async function test() {
  // Find a PDF to test with
  const publicPdfDirs = fs.readdirSync(path.join(process.cwd(), "public")).filter(d => d.startsWith("pdf"));
  console.log("PDF dirs in public:", publicPdfDirs);
  
  let pdfData;
  const testPdfPath = path.join(process.cwd(), "public", "pdfjs", "worker");
  console.log("Looking for test PDF...");
  
  // Download the edition PDF via fetch
  const https = require("https");
  
  // Try to get the edition by calling the metadata endpoint
  const http = require("http");
  
  // Just test with a minimal PDF embedded directly
  const minimalPdf = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n206\n%%EOF",
    "ascii"
  );
  
  console.log("Testing with minimal PDF:", minimalPdf.length, "bytes");
  
  try {
    const docParams = {
      data: new Uint8Array(minimalPdf),
      useSystemFonts: true,
    };
    console.log("getDocument params:", Object.keys(docParams));
    
    const loadingTask = pdfjsLib.getDocument(docParams);
    const pdfDoc = await loadingTask.promise;
    console.log("PDF loaded:", pdfDoc.numPages, "pages");
    
    const page = await pdfDoc.getPage(1);
    console.log("Page 1 loaded");
    
    const viewport = page.getViewport({ scale: 1 });
    console.log("Viewport:", viewport.width, "x", viewport.height);
    
    const canvasEl = canvas.createCanvas(viewport.width, viewport.height);
    const context = canvasEl.getContext("2d");
    
    if (!context) throw new Error("No 2d context");
    console.log("Canvas created, context:", typeof context);
    
    // Polyfill createImageData
    if (!context.createImageData) {
      context.createImageData = (w, h) => new canvas.ImageData(w, h);
    }
    
    const canvasFactory = {
      create(w, h, _ct) {
        const c = canvas.createCanvas(w, h);
        const ctx = c.getContext("2d");
        if (!ctx) throw new Error("No context in factory");
        return { canvas: c, context: ctx };
      },
      reset(ctx, w, h) { ctx.canvas.width = w; ctx.canvas.height = h; },
      destroy(ctx) { ctx.canvas.width = 0; ctx.canvas.height = 0; ctx.canvas = null; ctx.context = null; },
    };
    
    const renderContext = {
      canvasContext: context,
      viewport,
      canvasFactory,
      canvas: canvasEl,
    };
    
    console.log("Starting page.render()...");
    try {
      await page.render(renderContext).promise;
      console.log("SUCCESS: Page rendered!");
      
      // Test toDataURL
      const dataUrl = canvasEl.toDataURL("image/png");
      console.log("toDataURL OK, length:", dataUrl.length);
    } catch (renderErr) {
      console.error("RENDER FAILED:", renderErr.message);
      console.error("Stack:", renderErr.stack?.substring(0, 1000));
    }
  } catch (err) {
    console.error("Test failed:", err.message);
    console.error("Stack:", err.stack?.substring(0, 1000));
  }
}

test().catch(e => console.error("Fatal:", e));
