const DEFAULT_ADMIN_BASE = 'https://srv1603650.hstgr.cloud';

/** Destinataire interne v1 — seul endroit où l'adresse est hardcodée. */
export const SOPECAM_LEAD_NOTIFY_EMAIL = 'mimb.nout@gmail.com';

function resolveAdminBaseUrl(): string {
  return (
    process.env.ABONNEMENT_ADMIN_URL?.replace(/\/$/, '') ||
    process.env.FRONTEND_URL?.replace(/\/$/, '') ||
    DEFAULT_ADMIN_BASE
  );
}

export const ABONNEMENT_ADMIN_LEADS_URL = `${resolveAdminBaseUrl()}/admin/demandes-sopecam`;
