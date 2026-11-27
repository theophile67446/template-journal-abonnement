/**
 * Auth session utilities for admin-protected API routes.
 * Minimal implementation — extend with your auth provider as needed.
 */

// For now, allow all requests (auth to be implemented later)
export async function getValidSession(): Promise<boolean> {
  // TODO: Implement proper authentication (JWT, session cookie, etc.)
  return true;
}
