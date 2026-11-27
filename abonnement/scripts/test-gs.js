const https = require("https");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const sharp = require("sharp");

// Download a test PDF
const pdfUrl = "https://pub-c4034f5b149a4a7ca623c606aa9b7fb8.r2.dev/CT_du_08_04_2026_033339e3b9.pdf";
console.log("Downloading PDF...");
https.get(pdfUrl, (res) => {
  const chunks = [];
  res.on("data", (c) => chunks.push(c));
  res.on("end", async () => {
    const pdfBuffer = Buffer.concat(chunks);
    console.log("Downloaded:", (pdfBuffer.length / 1024 / 1024).toFixed(1), "MB");
    
    // Save to temp
    const tmpPath = "/tmp/test-gs-pdf.pdf";
    fs.writeFileSync(tmpPath, pdfBuffer);
    
    // Count pages
    const pageCount = await countPages(tmpPath);
    console.log("Pages:", pageCount);
    
    // Render page 1
    console.log("Rendering page 1...");
    const start = Date.now();
    const pngBuffer = await renderPage(tmpPath, 1);
    console.log(`Page 1: ${pngBuffer.length} bytes (${Date.now() - start}ms)`);
    
    // Convert to WebP
    const webpBuffer = await sharp(pngBuffer).webp({ quality: 92 }).toBuffer();
    console.log("WebP:", webpBuffer.length, "bytes");
    
    // Save for verification
    fs.writeFileSync("/tmp/test-gs-page1.webp", webpBuffer);
    console.log("Saved!");
    
    // Cleanup
    fs.unlinkSync(tmpPath);
  });
});

function countPages(pdfPath) {
  return new Promise((resolve, reject) => {
    execFile("gs", [
      "-q", "-dNODISPLAY", "-dNOSAFER", "-c",
      `(${pdfPath}) (r) file runpdfbegin pdfpagecount = quit`,
    ], { maxBuffer: 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) { reject(error); return; }
      const match = stdout.match(/(\d+)/);
      resolve(match ? parseInt(match[1], 10) : 0);
    });
  });
}

function renderPage(pdfPath, page) {
  return new Promise((resolve, reject) => {
    execFile("gs", [
      "-q", "-dNOPAUSE", "-dBATCH", "-dSAFER",
      "-dTextAlphaBits=4", "-dGraphicsAlphaBits=4", "-dUseCropBox",
      `-dFirstPage=${page}`, `-dLastPage=${page}`,
      "-r150", "-sDEVICE=png16m", "-sOutputFile=-",
      pdfPath,
    ], {
      maxBuffer: 500 * 1024 * 1024,
      encoding: "buffer",
    }, (error, stdout, stderr) => {
      if (error && !stdout?.length) {
        console.error("GS error:", error.message);
        if (stderr) console.error("GS stderr:", stderr.toString().substring(0, 500));
        reject(error);
        return;
      }
      if (!stdout || stdout.length === 0) {
        reject(new Error("No output from GS"));
        return;
      }
      if (stderr && stderr.length > 0) {
        console.warn("GS stderr:", stderr.toString().substring(0, 200));
      }
      resolve(stdout);
    });
  });
}
