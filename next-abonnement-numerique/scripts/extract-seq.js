const fs = require("fs");
const c = fs.readFileSync(".next/server/chunks/[root-of-the-server]__0-z6y9o._.js", "utf8");
// Find toDataURL in context
const idx = c.indexOf("toDataURL");
if (idx >= 0) {
  console.log("Found toDataURL at index", idx);
  console.log("Context:", c.substring(Math.max(0, idx - 50), idx + 200));
} else {
  console.log("toDataURL NOT FOUND in 0-z6y9o!");
  // Try other chunks
  const files = fs.readdirSync(".next/server/chunks/").filter(f => f.startsWith("[root"));
  files.forEach(f => {
    if (f.includes("z6y9o")) return;
    const content = fs.readFileSync(".next/server/chunks/" + f, "utf8");
    if (content.includes("toDataURL")) {
      console.log("toDataURL found in:", f);
    }
  });
}
