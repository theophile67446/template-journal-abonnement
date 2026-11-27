const canvas = require("canvas");
const c = canvas.createCanvas(200, 200);
const ctx = c.getContext("2d");

// Test 1: drawImage with canvas Image (should work)
const img = new canvas.Image();
console.log("Image type:", img.constructor.name);

// Test 2: drawImage with ImageData
const imageData = new canvas.ImageData(10, 10);
console.log("ImageData type:", imageData.constructor.name);
console.log("ImageData instanceof ImageData:", imageData instanceof canvas.ImageData);

try {
  ctx.drawImage(imageData, 0, 0);
  console.log("drawImage(ImageData) OK");
} catch (e) {
  console.log("drawImage(ImageData) FAILED:", e.message);
}

// Test 3: drawImage with Buffer
const buf = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==", "base64");
try {
  ctx.drawImage(buf, 0, 0);
  console.log("drawImage(Buffer) OK");
} catch (e) {
  console.log("drawImage(Buffer) FAILED:", e.message);
}

// Test 4: drawImage with a plain object
try {
  ctx.drawImage({width: 10, height: 10, data: new Uint8ClampedArray(40)}, 0, 0);
  console.log("drawImage(plainObj) OK");
} catch (e) {
  console.log("drawImage(plainObj) FAILED:", e.message);
}

// Test 5: Check what types ctx.drawImage accepts
console.log("\nCanvas drawImage signature check...");
console.log("Canvas name:", c.constructor.name);
