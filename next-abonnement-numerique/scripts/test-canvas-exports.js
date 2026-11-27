var c = require("canvas");
console.log("Image:", typeof c.Image);
console.log("ImageData:", typeof c.ImageData);
console.log("DOMMatrix:", typeof c.DOMMatrix);

// Check what's missing from globalThis
var g = globalThis;
console.log("--- globalThis ---");
console.log("Image:", typeof g.Image);
console.log("ImageData:", typeof g.ImageData);
console.log("DOMMatrix:", typeof g.DOMMatrix);
