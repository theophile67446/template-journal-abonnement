const https = require("https");
const crypto = require("crypto");

// Direct R2 REST API upload test (bypasses S3 SDK)
const accessKeyId = "4a72f1698c2869dafc8af5938da148be";
const secretAccessKey = "d5dc16ced65aa0b8f104c48dfbec33d21cd73254c76e67046611c80b7ceace46";
const bucket = "cameroun-tribune";
const endpoint = "aab5de52b8dd962fb09c18408aa1d09d.r2.cloudflarestorage.com";
const key = "editions-images/test-upload.webp";
const content = Buffer.from("test");

// Build signature
const date = new Date().toUTCString();
const stringToSign = `PUT\n\n\n${date}\n/${bucket}/${key}`;
const signature = crypto.createHmac("sha1", secretAccessKey).update(stringToSign).digest("base64");

console.log("Uploading test file to R2...");

const req = https.request({
  hostname: endpoint,
  port: 443,
  path: `/${bucket}/${key}`,
  method: "PUT",
  headers: {
    "Date": date,
    "Authorization": `AWS ${accessKeyId}:${signature}`,
    "Content-Type": "application/octet-stream",
    "Content-Length": content.length,
  },
  // Try to work around TLS issue
  ciphers: "DEFAULT:@SECLEVEL=0",
  minVersion: "TLSv1.2",
  maxVersion: "TLSv1.2",
}, (res) => {
  console.log("Status:", res.statusCode);
  let data = "";
  res.on("data", (c) => data += c);
  res.on("end", () => console.log("Response:", data.substring(0, 200)));
});

req.on("error", (e) => console.log("Error:", e.message));
req.write(content);
req.end();
