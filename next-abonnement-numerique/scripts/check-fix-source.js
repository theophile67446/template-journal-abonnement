const fs = require("fs");
const src = fs.readFileSync("/app/packages/image-document-reader/server/pdfConversionService.ts", "utf-8");
const lines = src.split("\n");
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("CanvasImage") || lines[i].includes("globalThis") || lines[i].includes("g.Image")) {
    console.log(`${i + 1}: ${lines[i].trim()}`);
  }
}
