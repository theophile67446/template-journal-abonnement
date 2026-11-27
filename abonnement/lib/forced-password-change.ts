const STORAGE_PREFIX = "ct.mustChangePassword.";

function storageKey(userId: string) {
    return `${STORAGE_PREFIX}${userId}`;
}

export function markForcedPasswordChange(userId: string) {
    if (typeof window === "undefined" || !userId) return;
    window.localStorage.setItem(storageKey(userId), "1");
}

export function clearForcedPasswordChange(userId: string) {
    if (typeof window === "undefined" || !userId) return;
    window.localStorage.removeItem(storageKey(userId));
}

export function hasForcedPasswordChange(userId: string | null | undefined): boolean {
    if (typeof window === "undefined" || !userId) return false;
    return window.localStorage.getItem(storageKey(userId)) === "1";
}

/** Si Strapi indique que le mot de passe est à jour, on ignore le flag local obsolète. */
export function resolveMustChangePassword(
    userId: string | null | undefined,
    fromSubscriber?: boolean,
    fromSession?: boolean
): boolean {
    if (fromSubscriber === false) {
        if (userId) {
            clearForcedPasswordChange(userId);
        }
        return fromSession === true;
    }
    if (fromSubscriber === true || fromSession === true) {
        return true;
    }
    return hasForcedPasswordChange(userId);
}

export function clearAllForcedPasswordChangeFlags() {
    if (typeof window === "undefined") return;
    const keys: string[] = [];
    for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (key?.startsWith(STORAGE_PREFIX)) {
            keys.push(key);
        }
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
}
