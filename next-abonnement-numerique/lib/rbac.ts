import type { AdminRole } from "./data";

/**
 * Role-Based Access Control (RBAC) for admin operations.
 *
 * Super Admin  — Full access
 * Editeur      — Editions, edition types, view subscribers
 * Support      — Subscribers, support tickets, notifications (read-only campaigns)
 * Marketing    — Campaigns, notifications, view subscribers
 */

export type Permission =
    | "settings.view"
    | "settings.edit"
    | "admin-accounts.view"
    | "admin-accounts.create"
    | "admin-accounts.edit"
    | "admin-accounts.delete"
    | "subscribers.view"
    | "subscribers.create"
    | "subscribers.edit"
    | "subscribers.delete"
    | "subscribers.import"
    | "editions.view"
    | "editions.create"
    | "editions.edit"
    | "editions.delete"
    | "edition-types.view"
    | "edition-types.create"
    | "edition-types.edit"
    | "edition-types.delete"
    | "subscriptions.view"
    | "subscriptions.create"
    | "subscriptions.edit"
    | "campaigns.view"
    | "campaigns.create"
    | "campaigns.edit"
    | "campaigns.delete"
    | "notifications.view"
    | "notifications.create"
    | "support.view"
    | "support.respond"
    | "activity-logs.view"
    | "dashboard.view"
    | "leads-sopecam.view";

const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
    "Super Admin": [
        "settings.view", "settings.edit",
        "admin-accounts.view", "admin-accounts.create", "admin-accounts.edit", "admin-accounts.delete",
        "subscribers.view", "subscribers.create", "subscribers.edit", "subscribers.delete", "subscribers.import",
        "editions.view", "editions.create", "editions.edit", "editions.delete",
        "edition-types.view", "edition-types.create", "edition-types.edit", "edition-types.delete",
        "subscriptions.view", "subscriptions.create", "subscriptions.edit",
        "campaigns.view", "campaigns.create", "campaigns.edit", "campaigns.delete",
        "notifications.view", "notifications.create",
        "support.view", "support.respond",
        "activity-logs.view", "dashboard.view",
        "leads-sopecam.view",
    ],
    Editeur: [
        "editions.view", "editions.create", "editions.edit", "editions.delete",
        "edition-types.view", "edition-types.create", "edition-types.edit", "edition-types.delete",
        "subscribers.view",
        "subscriptions.view",
        "notifications.view",
        "dashboard.view",
    ],
    Support: [
        "subscribers.view", "subscribers.edit",
        "subscriptions.view", "subscriptions.create", "subscriptions.edit",
        "support.view", "support.respond",
        "notifications.view", "notifications.create",
        "campaigns.view",
        "dashboard.view",
    ],
    Marketing: [
        "campaigns.view", "campaigns.create", "campaigns.edit", "campaigns.delete",
        "notifications.view", "notifications.create",
        "subscribers.view",
        "subscriptions.view",
        "editions.view",
        "dashboard.view",
    ],
    Manager: [
        "settings.view",
        "subscribers.view", "subscribers.edit",
        "subscriptions.view", "subscriptions.create", "subscriptions.edit",
        "notifications.view", "notifications.create",
        "support.view", "support.respond",
        "activity-logs.view", "dashboard.view",
    ],
    "Comptabilité": [
        "settings.view",
        "subscribers.view",
        "subscriptions.view", "subscriptions.create", "subscriptions.edit",
        "activity-logs.view", "dashboard.view",
    ],
    "Opérateur abonnement": [
        "subscribers.view", "subscribers.create", "subscribers.edit",
        "subscriptions.view", "subscriptions.create", "subscriptions.edit",
        "notifications.view", "notifications.create",
        "support.view", "dashboard.view",
    ],
    "Support client": [
        "subscribers.view", "subscribers.edit",
        "subscriptions.view",
        "notifications.view", "notifications.create",
        "support.view", "support.respond",
        "dashboard.view",
    ],
    "Commercial SOPECAM": [
        "leads-sopecam.view",
        "dashboard.view",
    ],
};

/** Normalise le nom du rôle pour être insensible à la casse et gérer les synonymes courants */
function normalizeRole(role: string | undefined | null): AdminRole | null {
    if (!role) return null;
    const lower = role.trim().toLowerCase();

    // Mappage des alias courants
    if (lower === "admin" || lower === "administrateur" || lower === "super admin" || lower === "superadmin") {
        return "Super Admin";
    }
    if (lower === "editeur" || lower === "editor" || lower === "édition" || lower === "edition") {
        return "Editeur";
    }
    if (lower === "support" || lower === "assistance" || lower === "sav") {
        return "Support";
    }
    if (lower === "marketing" || lower === "commercial") {
        return "Marketing";
    }
    if (lower === "manager" || lower === "responsable") {
        return "Manager";
    }
    if (lower === "comptabilité" || lower === "comptabilite" || lower === "finance") {
        return "Comptabilité";
    }
    if (lower === "opérateur abonnement" || lower === "operateur abonnement" || lower === "abonnement") {
        return "Opérateur abonnement";
    }
    if (lower === "support client" || lower === "client support") {
        return "Support client";
    }
    if (lower === "commercial sopecam" || lower === "sopecam" || lower === "commercial-sopecam") {
        return "Commercial SOPECAM";
    }

    // Recherche insensible à la casse dans les clés existantes
    const keys = Object.keys(ROLE_PERMISSIONS) as AdminRole[];
    const match = keys.find((k) => k.toLowerCase() === lower);
    return match || null;
}

export function hasPermission(role: string | undefined | null, permission: Permission): boolean {
    const normalized = normalizeRole(role);
    if (!normalized) return false;
    const perms = ROLE_PERMISSIONS[normalized];
    return perms ? perms.includes(permission) : false;
}

export function getPermissions(role: string | undefined | null): Permission[] {
    const normalized = normalizeRole(role);
    if (!normalized) return [];
    return ROLE_PERMISSIONS[normalized] ?? [];
}

/** Check whether the role can access a given admin sidebar section */
export function canAccessSection(role: string | undefined | null, section: string): boolean {
    const normalized = normalizeRole(role);
    const map: Record<string, Permission> = {
        dashboard: "dashboard.view",
        subscribers: "subscribers.view",
        editions: "editions.view",
        "edition-types": "edition-types.view",
        subscriptions: "subscriptions.view",
        campaigns: "campaigns.view",
        notifications: "notifications.view",
        support: "support.view",
        settings: "settings.view",
        "activity-logs": "activity-logs.view",
        "leads-sopecam": "leads-sopecam.view",
    };
    const perm = map[section];
    return perm ? hasPermission(normalized, perm) : false;
}
