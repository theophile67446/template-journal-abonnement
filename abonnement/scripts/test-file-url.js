var fs = require("fs");
var url = "file:///app/node_modules/pdfjs-dist/wasm/openjpeg.wasm";

// Test readFile with file URL
fs.promises.readFile(url)
  .then(function(d) { console.log("OK:", d.length); })
  .catch(function(e) { console.log("FAIL:", e.message); });

// Also try the URL constructor
var u = new URL(url);
console.log("URL pathname:", u.pathname);
console.log("URL href:", u.href);

// Try fileURLToPath
var url2 = require("url");
console.log("fileURLToPath:", url2.fileURLToPath(url));
