var fs = require("fs");
var canvas = require("canvas");
var sharp = require("sharp");

console.log("Canvas loaded:", typeof canvas.createCanvas);
console.log("Sharp loaded:", typeof sharp);

// Test the exact flow used in pdfConversionService
var c = canvas.createCanvas(100, 100);
var ctx = c.getContext("2d");
if (!ctx) throw new Error("No context");
ctx.fillStyle = "red";
ctx.fillRect(0, 0, 100, 100);
console.log("Canvas context OK");

var dataUrl = c.toDataURL("image/png");
console.log("toDataURL OK, length:", dataUrl.length);

var base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
var buf = Buffer.from(base64, "base64");
console.log("PNG buffer length:", buf.length, "first bytes:", buf.slice(0, 8).toString("hex"));

sharp(buf).webp({ quality: 92 }).toBuffer().then(function(wb) {
  console.log("SUCCESS: WebP generated,", wb.length, "bytes");
}).catch(function(e) {
  console.log("SHARP FAILED:", e.message);
});
