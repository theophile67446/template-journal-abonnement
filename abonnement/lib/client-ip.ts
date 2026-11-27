/**
 * Capture the real client IP address for activity logging.
 * Uses standard headers set by reverse proxies (Vercel, Cloudflare, etc.)
 */
export async function getClientIp(): Promise<string> {
    try {
        const response = await fetch("/api/client-ip");
        if (response.ok) {
            const data = await response.json();
            return data.ip || "unknown";
        }
    } catch {
        // Silently fail - IP logging is best-effort
    }
    return "unknown";
}

let cachedIp: string | null = null;
let cacheTime = 0;
const CACHE_DURATION = 10 * 60 * 1000; // 10 minutes

/**
 * Returns a cached client IP to avoid repeated API calls.
 */
export async function getCachedClientIp(): Promise<string> {
    const now = Date.now();
    if (cachedIp && now - cacheTime < CACHE_DURATION) {
        return cachedIp;
    }
    cachedIp = await getClientIp();
    cacheTime = now;
    return cachedIp;
}
