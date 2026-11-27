const fs = require("fs");
const path = require("path");

// Search chunks for wasmBinary pattern
const chunksDir = path.join("/app", ".next", "server", "chunks");
const items = fs.readdirSync(chunksDir);

let foundBinary = false;
let foundWasm = false;

for (const item of items) {
  const fp = path.join(chunksDir, item);
  if (!fs.statSync(fp).isFile()) continue;
  const content = fs.readFileSync(fp, "utf-8");
  
  if (content.includes("wasmBinary")) {
    foundBinary = true;
    const idx = content.indexOf("wasmBinary");
    console.log(`Found "wasmBinary" in ${item}: ...${content.substring(Math.max(0, idx - 40), idx + 80).replace(/\n/g, ' ')}...`);
  }
  if (content.includes("readFileSync") && content.includes("openjpeg")) {
    foundWasm = true;
    console.log(`Found openjpeg readFileSync in ${item}`);
  }
}

if (!foundBinary) console.log("wasmBinary NOT found in any chunk");
if (!foundWasm) console.log("openjpeg readFileSync NOT found in any chunk");

// Check source
const srcPath = "/app/packages/image-document-reader/server/pdfConversionService.ts";
if (fs.existsSync(srcPath)) {
  const src = fs.readFileSync(srcPath, "utf-8");
  console.log("\n--- Source checks ---");
  console.log("Has wasmBinary:", src.includes("wasmBinary"));
  console.log("Has readFileSync(wasmPath):", src.includes('fs.readFileSync(wasmPath)'));
}
