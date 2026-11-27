const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const canvasModule = require("canvas");

// Setup polyfills
globalThis.DOMMatrix = canvasModule.DOMMatrix;
globalThis.ImageData = canvasModule.ImageData;
globalThis.Image = canvasModule.Image;

const pdfjsLib = require("pdfjs-dist/legacy/build/pdf.mjs");

const workerPath = path.join(process.cwd(), "node_modules", "pdfjs-dist", "legacy", "build", "pdf.worker.mjs");
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;

const wasmBasePath = path.join(process.cwd(), "node_modules", "pdfjs-dist", "wasm");
const wasmUrl = pathToFileURL(wasmBasePath + "/").href;

// Custom WasmFactory
class FsWasmFactory {
  constructor({ baseUrl }) { this.baseUrl = baseUrl; }
  async fetch({ filename }) {
    const urlObj = new URL(this.baseUrl);
    const filePath = path.join(urlObj.pathname, filename);
    return new Uint8Array(fs.readFileSync(filePath));
  }
}

const pdfBuffer = fs.readFileSync("/tmp/test-edition.pdf");

async function test() {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(pdfBuffer),
    disableWorker: true,
    useSystemFonts: true,
    wasmUrl: wasmUrl,
    WasmFactory: FsWasmFactory,
    isOffscreenCanvasSupported: false,
    isImageDecoderSupported: false,
  });

  const pdfDoc = await loadingTask.promise;
  console.log("Loaded:", pdfDoc.numPages, "pages");

  const page = await pdfDoc.getPage(1);
  const viewport = page.getViewport({ scale: 1.5 });
  const canvasEl = canvasModule.createCanvas(viewport.width, viewport.height);
  const ctx = canvasEl.getContext("2d");

  if (!ctx.createImageData) {
    ctx.createImageData = (w, h) => new canvasModule.ImageData(w, h);
  }
  
  // MONKEY-PATCH: Debug what's passed to drawImage
  const origDrawImage = ctx.drawImage.bind(ctx);
  let callCount = 0;
  ctx.drawImage = function(img, ...args) {
    if (callCount < 5) {
      console.log("drawImage call #" + callCount);
      console.log("  typeof img:", typeof img);
      console.log("  constructor:", img?.constructor?.name);
      console.log("  keys:", Object.keys(img || {}).slice(0, 10));
      console.log("  img.src:", typeof img?.src);
      console.log("  img.width:", img?.width);
      console.log("  img.height:", img?.height);
      console.log("  img.data:", typeof img?.data);
      console.log("  img instanceof canvas.Image:", img instanceof canvasModule.Image);
      console.log("  img instanceof canvas.Canvas:", img instanceof canvasModule.Canvas);
      if (img instanceof canvasModule.Canvas) console.log("  IS CANVAS!");
      if (img instanceof canvasModule.Image) console.log("  IS IMAGE!");
      callCount++;
    }
    
    // Try to handle ImageData
    if (img && img.data && img.width && img.height && !img.src) {
      try {
        const tempCanvas = canvasModule.createCanvas(img.width, img.height);
        const tempCtx = tempCanvas.getContext("2d");
        tempCtx.putImageData(img, 0, 0);
        return origDrawImage(tempCanvas, ...args);
      } catch (e2) { /* fall through */ }
    }
    return origDrawImage(img, ...args);
  };

  const canvasFactory = {
    create(w, h) {
      const c = canvasModule.createCanvas(w, h);
      const context = c.getContext("2d");
      if (!context.createImageData) {
        context.createImageData = (ww, hh) => new canvasModule.ImageData(ww, hh);
      }
      // Same monkey-patch for factory canvases
      const origDraw = context.drawImage.bind(context);
      context.drawImage = function(img, ...args) {
        if (img && img.data && img.width && img.height && !img.src) {
          try {
            const tempCanvas = canvasModule.createCanvas(img.width, img.height);
            const tempCtx = tempCanvas.getContext("2d");
            tempCtx.putImageData(tempCanvas, img, 0, 0);
            return origDraw(tempCanvas, ...args);
          } catch (e2) { /* fall through */ }
        }
        return origDraw(img, ...args);
      };
      return { canvas: c, context };
    },
    reset(cctx, w, h) { cctx.canvas.width = w; cctx.canvas.height = h; },
    destroy(cctx) { cctx.canvas.width = 0; cctx.canvas.height = 0; cctx.canvas = null; cctx.context = null; },
  };

  console.log("Rendering page 1...");
  try {
    const renderTask = page.render({
      canvasContext: ctx,
      viewport: viewport,
      canvasFactory: canvasFactory,
      canvas: canvasEl,
    });
    await renderTask.promise;
    console.log("✅ RENDERED!");

    const sharp = require("sharp");
    const dataUrl = canvasEl.toDataURL("image/png");
    const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
    const buf = Buffer.from(base64, "base64");
    const webp = await sharp(buf).webp({ quality: 92 }).toBuffer();
    console.log("✅ WebP:", webp.length, "bytes");
    
    fs.writeFileSync("/tmp/test-page1.webp", webp);
    console.log("✅ Saved");
  } catch (e) {
    console.error("❌ FAILED:", e.message);
    console.error("Stack:", e.stack?.substring(0, 1000));
  }
}

test().catch(e => console.error("Fatal:", e));
