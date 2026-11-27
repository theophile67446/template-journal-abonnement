import crypto from 'crypto';
import { factories } from '@strapi/strapi';
import {
  findSopecamProduct,
  type SopecamProduct,
} from '../../../config/sopecam-product-catalog';
import { notifyLeadEmails } from './subscription-lead-email';

const uid = 'api::subscription-lead.subscription-lead';

const SUBMIT_RATE_LIMIT_MAX = 5;
const SUBMIT_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

const VALID_CATEGORIES: SopecamProduct['category'][] = [
  'pub_meta',
  'abonnement',
  'prestation',
  'offre_speciale',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface RateBucket {
  count: number;
  resetAt: number;
}

const submitRateBuckets = new Map<string, RateBucket>();

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of submitRateBuckets.entries()) {
    if (now >= bucket.resetAt) {
      submitRateBuckets.delete(key);
    }
  }
}, 5 * 60 * 1000);

function hashIp(ip: string): string {
  return crypto.createHash('sha256').update(ip).digest('hex').slice(0, 32);
}

export function isSubmitRateLimited(clientIp: string): boolean {
  const ip = clientIp.trim() || 'unknown';
  const now = Date.now();
  const bucket = submitRateBuckets.get(ip);

  if (!bucket || now >= bucket.resetAt) {
    submitRateBuckets.set(ip, { count: 1, resetAt: now + SUBMIT_RATE_LIMIT_WINDOW_MS });
    return false;
  }

  bucket.count++;
  return bucket.count > SUBMIT_RATE_LIMIT_MAX;
}

type SubmitPayload = {
  fullName?: unknown;
  email?: unknown;
  phone?: unknown;
  productCode?: unknown;
  productLabel?: unknown;
  productCategory?: unknown;
  priceLabel?: unknown;
};

type SubmitContext = {
  ip?: string;
  userAgent?: string;
};

export default factories.createCoreService(uid as any, ({ strapi }) => ({
  validateSubmitPayload(payload: SubmitPayload) {
    const fullName = String(payload.fullName ?? '').trim();
    const email = String(payload.email ?? '').trim().toLowerCase();
    const phone = String(payload.phone ?? '').trim();
    const productCode = String(payload.productCode ?? '').trim();
    const productLabel = String(payload.productLabel ?? '').trim();
    const productCategory = String(payload.productCategory ?? '').trim();
    const priceLabelRaw = payload.priceLabel;
    const priceLabel =
      priceLabelRaw === undefined || priceLabelRaw === null
        ? ''
        : String(priceLabelRaw).trim();

    if (!fullName || !email || !phone || !productCode || !productLabel || !productCategory) {
      return {
        ok: false as const,
        error: 'missing_fields',
        message: 'Champs requis : fullName, email, phone, productCode, productLabel, productCategory.',
      };
    }

    if (!EMAIL_RE.test(email)) {
      return {
        ok: false as const,
        error: 'invalid_email',
        message: 'Adresse e-mail invalide.',
      };
    }

    if (phone.length < 8) {
      return {
        ok: false as const,
        error: 'invalid_phone',
        message: 'Numéro de téléphone invalide (minimum 8 caractères).',
      };
    }

    if (!VALID_CATEGORIES.includes(productCategory as SopecamProduct['category'])) {
      return {
        ok: false as const,
        error: 'invalid_category',
        message: 'Catégorie produit invalide.',
      };
    }

    const catalogProduct = findSopecamProduct(productCode);
    if (!catalogProduct) {
      return {
        ok: false as const,
        error: 'unknown_product',
        message: 'Produit inconnu ou non disponible.',
      };
    }

    if (catalogProduct.category !== productCategory) {
      return {
        ok: false as const,
        error: 'product_mismatch',
        message: 'Le produit ne correspond pas à la catégorie indiquée.',
      };
    }

    return {
      ok: true as const,
      data: {
        fullName,
        email,
        phone,
        productCode,
        productLabel,
        productCategory: catalogProduct.category,
        priceLabel: priceLabel || catalogProduct.priceLabel || '',
        source: 'promote-landing',
        status: 'pending' as const,
      },
    };
  },

  async submitLead(payload: SubmitPayload, context: SubmitContext = {}) {
    const validation = this.validateSubmitPayload(payload);
    if (!validation.ok) {
      return validation;
    }

    const ip = context.ip?.trim() || 'unknown';
    if (isSubmitRateLimited(ip)) {
      return {
        ok: false as const,
        error: 'rate_limited',
        message: 'Trop de requêtes. Veuillez réessayer dans quelques minutes.',
      };
    }

    const { data } = validation;
    const lead = await (strapi.documents(uid as any) as any).create({
      data: {
        ...data,
        ipHash: hashIp(ip),
        userAgent: context.userAgent?.slice(0, 512) ?? '',
        submittedAt: new Date().toISOString(),
      },
    });

    await notifyLeadEmails(strapi, {
      documentId: lead.documentId,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      productCode: data.productCode,
      productLabel: data.productLabel,
      productCategory: data.productCategory,
      priceLabel: data.priceLabel,
      submittedAt: lead.submittedAt,
    });

    return {
      ok: true as const,
      referenceId: lead.documentId,
    };
  },
}));
