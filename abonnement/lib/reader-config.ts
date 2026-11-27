import "server-only";

export const USE_IMAGE_READER = process.env.USE_IMAGE_READER === "true";

if (typeof process !== "undefined") {
  console.log(`[reader-config] USE_IMAGE_READER = ${USE_IMAGE_READER}`);
}
