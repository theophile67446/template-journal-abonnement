const canvasModule = require("canvas");

// Debug canvas module exports
console.log("Module keys:", Object.keys(canvasModule));
console.log("Canvas type:", typeof canvasModule.Canvas);
console.log("Image type:", typeof canvasModule.Image);
console.log("ImageData type:", typeof canvasModule.ImageData);
console.log("createCanvas type:", typeof canvasModule.createCanvas);

// Create a canvas and check
const c = canvasModule.createCanvas(100, 100);
console.log("\nCanvas object:");
console.log("  constructor name:", c.constructor?.name);
console.log("  instanceof canvasModule.Canvas:", c instanceof canvasModule.Canvas);
console.log("  width:", c.width);
console.log("  height:", c.height);

// Check if c has data property
console.log("  typeof c.data:", typeof c.data);

// Get context
const ctx = c.getContext("2d");
console.log("\nContext object:");
console.log("  constructor:", ctx.constructor?.name);

// Check what drawImage accepts
const img = new canvasModule.Image();
console.log("\nImage object:");
console.log("  constructor:", img.constructor?.name);
console.log("  instanceof canvasModule.Image:", img instanceof canvasModule.Image);

// Test drawImage with canvas
try {
  ctx.drawImage(c, 0, 0);
  console.log("drawImage(canvas) OK");
} catch(e) { console.log("drawImage(canvas):", e.message); }

// Test drawImage with Image
try {
  ctx.drawImage(img, 0, 0);
  console.log("drawImage(image) OK");
} catch(e) { console.log("drawImage(image):", e.message); }

// Test what kind of object pdfjs CanvasFactory creates
// pdfjs uses '@napi-rs/canvas' but we provide our own factory
// Let's simulate what pdfjs does
const canvasEl = canvasModule.createCanvas(100, 100);
const ctx2 = canvasEl.getContext("2d");

// pdfjs's drawImageAtIntegerCoords calls ctx.drawImage(srcImg, ...)
// where srcImg is the .canvas property from our canvas factory result
const factoryCanvas = canvasModule.createCanvas(50, 50);
console.log("\nFactory canvas:");
console.log("  type:", typeof factoryCanvas);
console.log("  constructor:", factoryCanvas.constructor?.name);
console.log("  canvasModule.Canvas:", canvasModule.Canvas?.name);

// Try drawing the factory canvas
try {
  ctx.drawImage(factoryCanvas, 0, 0);
  console.log("drawImage(factoryCanvas) OK");
} catch(e) { console.log("drawImage(factoryCanvas):", e.message); }
