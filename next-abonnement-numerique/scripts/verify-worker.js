const fs = require("fs");
const path = require("path");

const chunksDir = path.join("/app", ".next", "server", "chunks");
const items = fs.readdirSync(chunksDir);

for (const item of items) {
  const fp = path.join(chunksDir, item);
  if (!fs.statSync(fp).isFile()) continue;
  const content = fs.readFileSync(fp, "utf-8");
  
  if (content.includes("convertPdfBuffer") && content.includes("pdfjs")) {
    console.log(`Analyzing ${item}...`);
    // Check for keys
    if (content.includes('"disableWorker"')) {
      console.log("  ❌ disableWorker still present");
    } else {
      console.log("  ✅ disableWorker removed");
    }
    if (content.includes("workerSrc")) {
      console.log("  ✅ workerSrc present");
    }
    if (content.includes("wasmUrl") || content.includes("wasm")) {
      console.log("  ✅ wasmUrl/WASM config present");
    }
    // Show the getDocument call area
    const idx = content.indexOf("getDocument");
    if (idx !== -1) {
      console.log("  getDocument area:", content.substring(idx - 20, idx + 60).replace(/\n/g, ' '));
    }
    break;
  }
}
