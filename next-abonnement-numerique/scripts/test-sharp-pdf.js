const sharp = require("sharp");
console.log("Sharp version:", sharp.versions);
console.log("Sharp formats:", sharp.format);
// Check what formats are supported
for (const key of Object.keys(sharp.format)) {
  const fmt = sharp.format[key];
  if (fmt.input) {
    console.log(`  ${key}: input.file=${fmt.input.file}, input.buffer=${fmt.input.buffer}`);
  }
}
