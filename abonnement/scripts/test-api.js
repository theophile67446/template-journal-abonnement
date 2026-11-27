const http = require("http");

// Call the demo endpoint to trigger conversion (no auth required)
const editionId = "zwjul6lwygj87sgcps9bo2vn";
const url = `http://localhost:3000/api/demo/editions/${editionId}/pages/1/image`;

console.log("Calling:", url);
console.log("This will trigger conversion...");

const start = Date.now();
http.get(url, (res) => {
  console.log("Status:", res.statusCode);
  const chunks = [];
  res.on("data", (c) => chunks.push(c));
  res.on("end", () => {
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    const data = Buffer.concat(chunks);
    console.log(`Elapsed: ${elapsed}s, Body: ${data.length} bytes`);
    if (res.statusCode >= 400) {
      console.log("Error:", data.toString().substring(0, 500));
    }
  });
}).on("error", (e) => console.log("Error:", e.message));
