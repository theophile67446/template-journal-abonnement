import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const SALT_ROUNDS = 12;

export async function hashPassword(plaintext: string): Promise<string> {
    return bcrypt.hash(plaintext, SALT_ROUNDS);
}

export async function verifyPassword(plaintext: string, hash: string): Promise<boolean> {
    // Legacy check: if stored value is not a bcrypt hash, do direct comparison
    // then return false so caller can trigger a re-hash migration
    if (!hash.startsWith('$2a$') && !hash.startsWith('$2b$') && !hash.startsWith('$2y$')) {
        return plaintext === hash;
    }
    return bcrypt.compare(plaintext, hash);
}

export function isHashed(value: string): boolean {
    return value.startsWith('$2a$') || value.startsWith('$2b$') || value.startsWith('$2y$');
}

export function hashResetToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
}

export function timingSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
