/**
 * Generates a lightweight browser fingerprint for device identification.
 * This is NOT a security feature — it's a best-effort device recognizer.
 * Combines stable browser properties into a hash.
 */

const DEVICE_FP_KEY = "ct-device-fp";

async function sha256(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function collectSignals(): string {
  const parts: string[] = [];

  // User agent
  parts.push(navigator.userAgent);

  // Screen resolution
  parts.push(`${screen.width}x${screen.height}x${screen.colorDepth}`);

  // Timezone
  parts.push(Intl.DateTimeFormat().resolvedOptions().timeZone);

  // Language
  parts.push(navigator.language);

  // Platform
  parts.push(navigator.platform || "unknown");

  // Hardware concurrency
  parts.push(String(navigator.hardwareConcurrency || 0));

  // Touch support
  parts.push(String(navigator.maxTouchPoints || 0));

  return parts.join("|");
}

/**
 * Returns a stable fingerprint for the current browser/device.
 * Cached in sessionStorage so it remains the same within a session.
 */
export async function getDeviceFingerprint(): Promise<string> {
  // Check session cache first
  try {
    const cached = sessionStorage.getItem(DEVICE_FP_KEY);
    if (cached) return cached;
  } catch { /* SSR or disabled storage */ }

  const signals = collectSignals();
  const fp = await sha256(signals);

  try {
    sessionStorage.setItem(DEVICE_FP_KEY, fp);
  } catch { /* ignore */ }

  return fp;
}

/**
 * Detects basic device type from user agent.
 */
export function detectDeviceType(): "desktop" | "mobile" | "tablet" {
  const ua = navigator.userAgent;
  if (/tablet|ipad/i.test(ua)) return "tablet";
  if (/mobile|android|iphone|ipod/i.test(ua)) return "mobile";
  return "desktop";
}

/**
 * Detects the browser name from user agent.
 */
export function detectBrowser(): string {
  const ua = navigator.userAgent;
  let browser = "Navigateur";

  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/opr\//i.test(ua) || /opera/i.test(ua)) browser = "Opera";
  else if (/chrome/i.test(ua) && !/edg/i.test(ua)) browser = "Chrome";
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = "Safari";
  else if (/firefox/i.test(ua)) browser = "Firefox";

  const type = detectDeviceType();
  if (type === "mobile") return `${browser} mobile`;
  if (type === "tablet") return `${browser} tablet`;
  return browser;
}
