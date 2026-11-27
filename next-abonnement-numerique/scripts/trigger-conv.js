// Trigger an image request to force conversion
const http = require("http");

const editionId = process.argv[2] || "hflc7xxfqq1cory1ptee3qai";
const url = `http://localhost:3000/api/reader/editions/${editionId}/pages/1/image`;

console.log(`Triggering: ${url}`);
http.get(url, (res) => {
  let data = "";
  res.on("data", (chunk) => { data += chunk; });
  res.on("end", () => {
    console.log(`Status: ${res.statusCode}`);
    console.log(`Response (first 500 chars): ${data.substring(0, 500)}`);
  });
}).on("error", (err) => {
  console.error(`Error: ${err.message}`);
});
