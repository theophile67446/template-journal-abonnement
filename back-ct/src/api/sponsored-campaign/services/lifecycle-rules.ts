/**
 * CT-DOC-SPONSOR-001 — Service lifecycle-rules (M2)
 *
 * Fonctions PURES — zéro effet de bord, zéro import Strapi runtime.
 * Les mutations retournées sont appliquées par l'appelant (lifecycle-runner M3).
 * Testable en isolation sans instance Strapi.
 *
 * Couvre : 4 modèles × 3 transitions = 12 cas (§M2.1, §M2.2, §M2.3, §6.2–6.5)
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SponsorshipModel =
  | 'evergreen'
  | 'featured_window'
  | 'auto_archive'
  | 'full_unpublish';

export type CampaignStatus =
  | 'draft'
  | 'scheduled'
  | 'active'
  | 'boost_ended'
  | 'completed'
  | 'cancelled';

export interface SponsoredCampaign {
  id?: number;
  documentId?: string;
  sponsorshipModel: SponsorshipModel;
  status: CampaignStatus;
  startAt: string | Date;
  endAt?: string | Date | null;
  boostDays: number;
  boostEndsAt?: string | Date | null;
  isPermanentBadge: boolean;
  priceAmount?: number | null;
  priceCurrency?: string;
  contractReference?: string | null;
  article?: ArticleRef | null;
  advertiser?: { documentId?: string } | null;
}

export interface ArticleRef {
  id?: number;
  documentId?: string;
  isFeatured?: boolean;
  isArchived?: boolean;
  isSponsored?: boolean;
  sponsoredBadgeActive?: boolean;
  featuredUntil?: string | Date | null;
  publishedAt?: string | null;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  /** Corrections auto-appliquables (ex: isPermanentBadge forcé à true) */
  corrections: Partial<SponsoredCampaign>;
}

/** Mutations à appliquer sur la campagne et l'article en DB */
export interface CampaignMutation {
  campaign: Partial<SponsoredCampaign>;
  article: Partial<ArticleRef>;
  /** publishedAt = null → unpublish (modèle 4) ; "now" → republish */
  articlePublishState?: 'publish' | 'unpublish' | null;
}

export interface VisibilityResult {
  /** Article présent dans les listes/rubriques/homepage */
  listed: boolean;
  /** Badge « Sponsorisé » affiché */
  badge: boolean;
  /** Article mis en avant (isFeatured zone hero) */
  featured: boolean;
  /** URL directe accessible publiquement */
  directUrl: boolean;
}

// ---------------------------------------------------------------------------
// 1. validateCampaignPayload — §M2.1 + §M2.4
// ---------------------------------------------------------------------------

export function validateCampaignPayload(
  data: Partial<SponsoredCampaign>
): ValidationResult {
  const errors: string[] = [];
  const corrections: Partial<SponsoredCampaign> = {};

  if (!data.sponsorshipModel) {
    errors.push('sponsorshipModel est obligatoire.');
  }

  if (!data.startAt) {
    errors.push('startAt est obligatoire.');
  }

  // Règle : endAt obligatoire sauf pour evergreen
  if (data.sponsorshipModel !== 'evergreen' && !data.endAt) {
    errors.push(
      `endAt est obligatoire pour le modèle "${data.sponsorshipModel}".`
    );
  }

  // Règle : endAt doit être postérieur à startAt
  if (data.startAt && data.endAt) {
    const start = new Date(data.startAt);
    const end = new Date(data.endAt);
    if (end <= start) {
      errors.push('endAt doit être postérieur à startAt.');
    }
  }

  // Règle : boostDays doit être > 0 si un boost est attendu
  if (
    data.boostDays !== undefined &&
    data.boostDays !== null &&
    data.boostDays < 0
  ) {
    errors.push('boostDays ne peut pas être négatif.');
  }

  // Règle auto-correction : evergreen force isPermanentBadge=true (§M2.4)
  if (data.sponsorshipModel === 'evergreen' && !data.isPermanentBadge) {
    corrections.isPermanentBadge = true;
  }

  // Règle : annonceur obligatoire (R-01)
  if (!data.advertiser) {
    errors.push('advertiser est obligatoire (R-01).');
  }

  // Règle : article obligatoire
  if (!data.article) {
    errors.push('article est obligatoire.');
  }

  return {
    valid: errors.length === 0,
    errors,
    corrections,
  };
}

// ---------------------------------------------------------------------------
// 2. computeBoostEndsAt — §M2.1 + §6.2
// ---------------------------------------------------------------------------

export function computeBoostEndsAt(campaign: SponsoredCampaign): Date | null {
  if (!campaign.boostDays || campaign.boostDays <= 0) return null;
  const start = new Date(campaign.startAt);
  const endsAt = new Date(start);
  endsAt.setDate(endsAt.getDate() + campaign.boostDays);
  return endsAt;
}

// ---------------------------------------------------------------------------
// 3. applyCampaignStart — §M2.1 + §6.2–6.5 (transition scheduled → active)
// ---------------------------------------------------------------------------

export function applyCampaignStart(
  campaign: SponsoredCampaign,
  article: ArticleRef
): CampaignMutation {
  const boostEndsAt = computeBoostEndsAt(campaign);

  return {
    campaign: {
      status: 'active',
      boostEndsAt: boostEndsAt ?? null,
    },
    article: {
      isFeatured: campaign.boostDays > 0,
      featuredUntil: boostEndsAt ?? null,
      sponsoredBadgeActive: true,
      isSponsored: true,
      isArchived: false,
    },
    articlePublishState: 'publish',
  };
}

// ---------------------------------------------------------------------------
// 4. applyBoostEnd — §M2.1 + §M2.2 (boost expiré — commun à tous les modèles)
// ---------------------------------------------------------------------------

export function applyBoostEnd(
  campaign: SponsoredCampaign,
  _article: ArticleRef
): CampaignMutation {
  // Pour evergreen : status → boost_ended (reste actif en longue traîne)
  // Pour les autres : status reste active jusqu'à endAt (applyBoostEnd n'est
  // déclenché que si boostEndsAt < endAt, sinon applyCampaignEnd prend le relai)
  const newStatus: CampaignStatus =
    campaign.sponsorshipModel === 'evergreen' ? 'boost_ended' : campaign.status;

  return {
    campaign: {
      status: newStatus,
      boostEndsAt: null,
    },
    article: {
      isFeatured: false,
      featuredUntil: null,
    },
  };
}

// ---------------------------------------------------------------------------
// 5. applyCampaignEnd — §M2.1 + §M2.3 (matrice d'effets fin de campagne)
// ---------------------------------------------------------------------------

export function applyCampaignEnd(
  campaign: SponsoredCampaign,
  _article: ArticleRef
): CampaignMutation {
  switch (campaign.sponsorshipModel) {
    /**
     * Modèle 1 — Evergreen (§6.2)
     * Badge permanent ON · featured OFF · publié · URL directe OK
     */
    case 'evergreen':
      return {
        campaign: { status: 'completed' },
        article: {
          isFeatured: false,
          featuredUntil: null,
          sponsoredBadgeActive: true, // isPermanentBadge → badge à vie
          isArchived: false,
        },
        articlePublishState: 'publish',
      };

    /**
     * Modèle 2 — Featured window (§6.3)
     * Badge OFF · featured OFF · publié normalement · URL directe OK
     */
    case 'featured_window':
      return {
        campaign: { status: 'completed' },
        article: {
          isFeatured: false,
          featuredUntil: null,
          sponsoredBadgeActive: false,
          isArchived: false,
        },
        articlePublishState: 'publish',
      };

    /**
     * Modèle 3 — Auto archive (§6.4)
     * Badge OFF · featured OFF · isArchived=true · publié mais hors listes
     */
    case 'auto_archive':
      return {
        campaign: { status: 'completed' },
        article: {
          isFeatured: false,
          featuredUntil: null,
          sponsoredBadgeActive: false,
          isArchived: true,
        },
        articlePublishState: 'publish',
      };

    /**
     * Modèle 4 — Full unpublish (§6.5)
     * Badge OFF · featured OFF · dépublié (draft) · 404 public
     */
    case 'full_unpublish':
      return {
        campaign: { status: 'completed' },
        article: {
          isFeatured: false,
          featuredUntil: null,
          sponsoredBadgeActive: false,
          isArchived: false,
        },
        articlePublishState: 'unpublish',
      };
  }
}

// ---------------------------------------------------------------------------
// 7. applyCampaignCancel — annulation manuelle (revert article + log lifecycle)
// ---------------------------------------------------------------------------

export function applyCampaignCancel(
  _campaign: SponsoredCampaign,
  _article: ArticleRef
): CampaignMutation {
  return {
    campaign: { status: 'cancelled' },
    article: {
      isFeatured: false,
      featuredUntil: null,
      sponsoredBadgeActive: false,
      isSponsored: false,
      isArchived: false,
    },
    articlePublishState: null,
  };
}

// ---------------------------------------------------------------------------
// 6. getPublicVisibility — §M2.1 (visibilité publique selon état courant)
// ---------------------------------------------------------------------------

export function getPublicVisibility(
  campaign: SponsoredCampaign,
  article: ArticleRef
): VisibilityResult {
  const isPublished = !!article.publishedAt;
  const isArchived = !!article.isArchived;

  // Campagne inactive ou annulée → visibilité selon état article seul
  if (
    campaign.status === 'cancelled' ||
    campaign.status === 'draft'
  ) {
    return {
      listed: isPublished && !isArchived,
      badge: false,
      featured: !!article.isFeatured,
      directUrl: isPublished,
    };
  }

  // Campagne completed → appliquer les règles post-fin par modèle
  if (campaign.status === 'completed') {
    switch (campaign.sponsorshipModel) {
      case 'evergreen':
        return { listed: true, badge: true, featured: false, directUrl: true };
      case 'featured_window':
        return { listed: true, badge: false, featured: false, directUrl: true };
      case 'auto_archive':
        return { listed: false, badge: false, featured: false, directUrl: true };
      case 'full_unpublish':
        return { listed: false, badge: false, featured: false, directUrl: false };
    }
  }

  // Campagne active ou boost_ended → visibilité normale avec badge
  return {
    listed: isPublished && !isArchived,
    badge: !!article.sponsoredBadgeActive,
    featured: !!article.isFeatured,
    directUrl: isPublished,
  };
}
