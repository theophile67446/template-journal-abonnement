const http = require("http");
const fs = require("fs");
const path = require("path");

// Get PDF URL from Strapi
const editionId = process.argv[2] || "nz66bdnfr0121gvv6wpoz2h2";

console.log("Fetching edition metadata from Strapi...");

const req = http.request({
  hostname: "172.18.0.3",
  port: 1337,
  path: `/api/editions/${editionId}?populate=*`,
  method: "GET",
  headers: { "Content-Type": "application/json" },
}, (res) => {
  let body = "";
  res.on("data", (c) => { body += c.toString(); });
  res.on("end", () => {
    console.log("Response status:", res.statusCode);
    const rawData = JSON.parse(body);
    console.log("Response keys:", Object.keys(rawData));
    const edition = rawData.data || rawData;
    
    if (!edition) {
      console.log("Edition not found or null");
      console.log("Full response:", JSON.stringify(rawData, null, 2).substring(0, 1000));
      return;
    }
    
    console.log("Edition:", edition.documentId);
    
    // Find PDF URL from Strapi response
    let pdfUrl = null;
    if (edition.pdf) {
      if (Array.isArray(edition.pdf)) {
        pdfUrl = edition.pdf[0]?.url;
      } else {
        pdfUrl = edition.pdf.url;
      }
    }
    if (!pdfUrl && edition.pdfUrl) pdfUrl = edition.pdfUrl;
    
    if (!pdfUrl) {
      // Dump available media fields
      console.log("No pdfUrl found. Dumping media fields...");
      for (const key of Object.keys(edition)) {
        const val = edition[key];
        if (val && typeof val === "object" && val.url) {
          console.log(`  ${key}.url = ${val.url}`);
          pdfUrl = val.url;
        } else if (Array.isArray(val) && val.length > 0 && val[0].url) {
          console.log(`  ${key}[0].url = ${val[0].url}`);
          pdfUrl = val[0].url;
        }
      }
    }
    
    console.log("Final pdfUrl:", pdfUrl);
    
    if (!pdfUrl) {
      console.log("No PDF URL. Available:", Object.keys(edition));
      console.log("Full:", JSON.stringify(edition, null, 2).substring(0, 1000));
      return;
    }
    
    const fullPdfUrl = pdfUrl.startsWith("http") ? pdfUrl : "http://172.18.0.3:1337" + pdfUrl;
    console.log("PDF URL:", fullPdfUrl);
    
    // Download PDF
    const urlObj = new URL(fullPdfUrl);
    const proto = urlObj.protocol === "https:" ? require("https") : http;
    proto.get(fullPdfUrl, (pdfRes) => {
      const chunks = [];
      pdfRes.on("data", (c) => chunks.push(c));
      pdfRes.on("end", () => {
        const pdfBuffer = Buffer.concat(chunks);
        const sizeMB = pdfBuffer.length / 1024 / 1024;
        console.log(`PDF downloaded: ${sizeMB.toFixed(1)} MB`);
        testRendering(pdfBuffer);
      });
    }).on("error", (e) => console.log("PDF download error:", e.message));
  });
});

req.on("error", (e) => console.log("Strapi error:", e.message));
req.end();

function testRendering(pdfBuffer) {
  console.log("\n=== RENDERING TEST ===");
  
  const canvasModule = require("canvas");
  
  // Setup polyfills FIRST
  globalThis.DOMMatrix = canvasModule.DOMMatrix;
  globalThis.ImageData = canvasModule.ImageData;
  globalThis.Image = canvasModule.Image;
  
  console.log("Polyfills set up:", {
    DOMMatrix: typeof globalThis.DOMMatrix,
    ImageData: typeof globalThis.ImageData,
    Image: typeof globalThis.Image,
  });
  
  const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.mjs");
  const { pathToFileURL } = require("url");
  
  const workerPath = path.join(process.cwd(), "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.mjs");
  pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;
  pdfjsLib.GlobalWorkerOptions.workerPort = null;
  
  const wasmPath = path.join(process.cwd(), "node_modules", "pdfjs-dist", "wasm", "openjpeg.wasm");
  pdfjsLib.GlobalWorkerOptions.wasmUrl = pathToFileURL(wasmPath).href;
  
  console.log("Worker:", pdfjsLib.GlobalWorkerOptions.workerSrc);
  console.log("WASM:", pdfjsLib.GlobalWorkerOptions.wasmUrl);
  
  // Check if WASM file exists
  console.log("WASM exists:", fs.existsSync(wasmPath));
  console.log("Worker exists:", fs.existsSync(workerPath));
  
  async function renderTest() {
    try {
      console.log("\nLoading PDF...");
      const loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(pdfBuffer),
        useSystemFonts: true,
      });
      
      const pdfDoc = await loadingTask.promise;
      console.log(`PDF loaded: ${pdfDoc.numPages} pages`);
      
      const page = await pdfDoc.getPage(1);
      const viewport = page.getViewport({ scale: 1 });
      console.log(`Page 1 viewport: ${viewport.width}x${viewport.height}`);
      
      const canvasEl = canvasModule.createCanvas(viewport.width, viewport.height);
      const ctx = canvasEl.getContext("2d");
      console.log("Canvas created, context:", typeof ctx);
      
      if (!ctx.createImageData) {
        ctx.createImageData = (w, h) => new canvasModule.ImageData(w, h);
      }
      
      // Create canvasFactory EXACTLY like pdfConversionService.ts
      const canvasFactory = {
        create(w, h, _ct) {
          const c = canvasModule.createCanvas(w, h);
          const context = c.getContext("2d");
          if (!context) throw new Error("No 2d context");
          if (!context.createImageData) {
            context.createImageData = (ww, hh) => new canvasModule.ImageData(ww, hh);
          }
          return { canvas: c, context };
        },
        reset(cctx, w, h) {
          cctx.canvas.width = w;
          cctx.canvas.height = h;
        },
        destroy(cctx) {
          cctx.canvas.width = 0;
          cctx.canvas.height = 0;
          cctx.canvas = null;
          cctx.context = null;
        },
      };
      
      console.log("\nCalling page.render() with full context...");
      
      try {
        const renderTask = page.render({
          canvasContext: ctx,
          viewport: viewport,
          canvasFactory: canvasFactory,
          canvas: canvasEl,
        });
        
        await renderTask.promise;
        console.log("✅ SUCCESS: Page rendered!");
        
        // Test conversion
        const sharp = require("sharp");
        const dataUrl = canvasEl.toDataURL("image/png");
        const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
        const buf = Buffer.from(base64, "base64");
        const webp = await sharp(buf).webp({ quality: 92 }).toBuffer();
        console.log("✅ WebP conversion: " + webp.length + " bytes");
      } catch (renderErr) {
        console.error("❌ RENDER FAILED:", renderErr.message);
        console.error("Type:", renderErr.constructor?.name);
        console.error("Stack (first 2000 chars):", renderErr.stack?.substring(0, 2000));
        
        // Additional diagnostics
        console.log("\nTrying without canvasFactory...");
        try {
          const renderTask2 = page.render({
            canvasContext: ctx,
            viewport: viewport,
          });
          await renderTask2.promise;
          console.log("SUCCESS without canvasFactory");
        } catch (e2) {
          console.log("Also failed without canvasFactory:", e2.message);
        }
      }
    } catch (e) {
      console.error("Setup error:", e.message, e.stack?.substring(0, 500));
    }
  }
  
  renderTest().then(() => console.log("\n=== COMPLETE ==="));
}
