const canvas = require('canvas');
console.log('canvas version:', canvas.version || 'unknown');

const cv = canvas.createCanvas(100, 100);
const ctx = cv.getContext('2d');
ctx.fillStyle = 'red';
ctx.fillRect(0, 0, 100, 100);

const bufSync = cv.toBuffer('image/png');
console.log('toBuffer type:', typeof bufSync, bufSync?.constructor?.name);
console.log('isBuffer:', Buffer.isBuffer(bufSync));
console.log('isPromise:', bufSync instanceof Promise);

if (Buffer.isBuffer(bufSync)) {
  const sharp = require('sharp');
  sharp(bufSync).webp({ quality: 92 }).toBuffer()
    .then(wb => console.log('sharp OK, webp:', wb.length))
    .catch(e => console.error('sharp ERROR:', e.message));
} else {
  console.log('toBuffer returned unexpected type');
}
