const http = require("http");

const path = process.argv[2] || "/api/reader/editions/nz66bdnfr0121gvv6wpoz2h2/pages/1/image";

const opts = {
  hostname: "localhost",
  port: 3000,
  path: path,
  method: "GET",
};

const req = http.request(opts, (res) => {
  const chunks = [];
  res.on("data", (c) => chunks.push(c));
  res.on("end", () => {
    const body = Buffer.concat(chunks);
    console.log("Status:", res.statusCode);
    console.log("Content-Type:", res.headers["content-type"]);
    console.log("Body length:", body.length);
    console.log("First bytes:", body.slice(0, 4).toString("hex"));
    if (res.statusCode >= 400) {
      console.log("Error body:", body.toString().substring(0, 500));
    }
  });
});

req.on("error", (e) => console.log("Request error:", e.message));
req.end();
