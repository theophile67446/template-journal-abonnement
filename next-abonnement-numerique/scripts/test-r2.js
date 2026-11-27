const https = require("https");

const endpoint = "https://aab5de52b8dd962fb09c18408aa1d09d.r2.cloudflarestorage.com";

console.log("Testing HTTPS connection to R2...");
const req = https.request(endpoint, { method: "HEAD" }, (res) => {
  console.log("Status:", res.statusCode);
  console.log("Headers:", JSON.stringify(res.headers).substring(0, 300));
  let data = "";
  res.on("data", (c) => data += c);
  res.on("end", () => console.log("Body length:", data.length));
});

req.on("error", (e) => console.error("Error:", e.message));
req.on("socket", (s) => {
  s.on("secureConnect", () => console.log("TLS connected successfully"));
});
req.end();
