import bcrypt from "bcryptjs";

export function isPasswordHashed(value: string): boolean {
  return /^\$2[aby]\$/.test(value);
}

/** Normalise les codes temporaires (5 chiffres, codes admin, etc.). */
export function normalizeTempCode(value: string) {
  return value.replace(/[^a-z0-9]/gi, "").toUpperCase();
}

export function passwordCandidates(password: string) {
  const trimmed = password.trim();
  const normalized = normalizeTempCode(trimmed);
  const candidates = [trimmed];
  if (normalized && normalized !== trimmed) {
    candidates.push(normalized);
  }
  return candidates;
}

export async function verifyStoredPassword(plain: string, stored: string): Promise<boolean> {
  if (!stored || stored.trim().length === 0) return false;
  if (isPasswordHashed(stored)) {
    return bcrypt.compare(plain, stored);
  }
  return stored === plain;
}

/**
 * Vérifie le mot de passe saisi contre le mot de passe du compte et/ou le mot de passe par défaut (création admin).
 * N'utilise pas les codes de réinitialisation (table password-resets / lien e-mail).
 */
export async function verifySubscriberLoginPassword(
  password: string,
  storedPassword?: string | null,
  storedDefaultPassword?: string | null
): Promise<boolean> {
  const fields = [storedPassword, storedDefaultPassword].filter(
    (value): value is string => typeof value === "string" && value.trim().length > 0
  );

  for (const candidate of passwordCandidates(password)) {
    for (const stored of fields) {
      if (await verifyStoredPassword(candidate, stored)) {
        return true;
      }
    }
  }

  return false;
}

export function subscriberHasLoginSecret(
  storedPassword?: string | null,
  storedDefaultPassword?: string | null
): boolean {
  return Boolean(
    (typeof storedPassword === "string" && storedPassword.trim().length > 0) ||
      (typeof storedDefaultPassword === "string" && storedDefaultPassword.trim().length > 0)
  );
}
