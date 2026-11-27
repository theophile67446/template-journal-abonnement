const fs = require("fs");
const content = fs.readFileSync("/app/node_modules/pdfjs-dist/legacy/build/pdf.mjs", "utf-8");

// Find paintInlineImageXObject implementation (after the op code definitions)
// It's around line 182800
const opsIdx = content.indexOf("paintInlineImageXObject: 86");
if (opsIdx !== -1) {
  // The actual function is after the op enum
  // Skip forward to find the function implementation
  const funcStart = content.indexOf("function paintInlineImageXObject", opsIdx);
  if (funcStart === -1) {
    // It might be defined differently
    const altSearch = content.substring(opsIdx, opsIdx + 20000);
    const paintIdx = altSearch.indexOf("paintInlineImageXObject(");
    if (paintIdx !== -1) {
      console.log("Found at offset", paintIdx);
      console.log(altSearch.substring(paintIdx - 100, paintIdx + 600));
    } else {
      console.log("Function not found in 20000 chars");
    }
  } else {
    console.log("Function at", funcStart);
    console.log(content.substring(funcStart, funcStart + 600));
  }
}
