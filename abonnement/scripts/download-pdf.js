const https = require("https");
const fs = require("fs");

const pdfUrl = "https://pub-c4034f5b149a4a7ca623c606aa9b7fb8.r2.dev/CT_du_08_04_2026_033339e3b9.pdf";
console.log("Downloading from R2:", pdfUrl);

https.get(pdfUrl, (res) => {
  const chunks = [];
  res.on("data", (c) => chunks.push(c));
  res.on("end", () => {
    const buf = Buffer.concat(chunks);
    fs.writeFileSync("/tmp/test-edition.pdf", buf);
    console.log("Downloaded:", buf.length, "bytes (", (buf.length/1024/1024).toFixed(1), "MB)");
  });
}).on("error", (e) => console.log("Error:", e.message));
