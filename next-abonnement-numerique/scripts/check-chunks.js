const fs = require("fs");
const dir = "/app/.next/server/chunks/";

const files = fs.readdirSync(dir).filter(f => f.startsWith("[root"));

files.forEach(f => {
  const c = fs.readFileSync(dir + f, "utf8");
  
  // Check if has canvas.toBuffer (old code, sync)
  if (c.includes("canvas.toBuffer") || c.includes(".toBuffer(")) {
    // Find ALL instances
    const matches = c.match(/\.toBuffer\(['"]image[\/\\]/g);
    if (matches) {
      console.log(f + " : canvas.toBuffer image (OLD SYNC API) : " + matches.length + " instances");
    }
  }
});

console.log("\n---\nChunks with toDataURL:");
files.forEach(f => {
  const c = fs.readFileSync(dir + f, "utf8");
  if (c.includes("toDataURL")) {
    console.log(f + " : toDataURL present");
  }
});
