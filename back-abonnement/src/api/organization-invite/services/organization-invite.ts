import crypto from 'crypto';
import { factories } from '@strapi/strapi';
import { sendTransactionalEmail } from '../../../utils/mailer';
import { extractOrganizationDocumentId } from '../../../utils/organization-link';

const uid = 'api::organization-invite.organization-invite';
const subscriberUid = 'api::subscriber.subscriber';
const organizationUid = 'api::organization.organization';

const INVITE_TTL_DAYS = 7;
const ORG_ROLES = ['member', 'org_admin', 'billing'] as const;
type OrgRole = (typeof ORG_ROLES)[number];

function normalizeRole(value: unknown): OrgRole {
  if (typeof value === 'string' && (ORG_ROLES as readonly string[]).includes(value)) {
    return value as OrgRole;
  }
  return 'member';
}

function canInvite(role: unknown) {
  return role === 'org_admin';
}

export default factories.createCoreService(uid as any, ({ strapi }) => ({
  async previewByToken(token: string) {
    const trimmed = token.trim();
    if (!trimmed) {
      return { ok: false, error: 'missing_token', message: 'Invitation invalide.' };
    }

    const rows = await (strapi.documents(uid as any) as any).findMany({
      filters: { token: trimmed },
      limit: 1,
    });
    const invite = rows?.[0];
    if (!invite) {
      return { ok: false, error: 'not_found', message: 'Invitation introuvable.' };
    }

    const now = Date.now();
    const expiresAt = invite.expiresAt ? new Date(invite.expiresAt).getTime() : 0;
    if (invite.inviteStatus === 'accepted') {
      return { ok: false, error: 'already_accepted', message: 'Cette invitation a déjà été acceptée.' };
    }
    if (invite.inviteStatus === 'cancelled' || invite.inviteStatus === 'expired' || expiresAt < now) {
      return { ok: false, error: 'expired', message: 'Cette invitation a expiré.' };
    }

    return {
      ok: true,
      data: {
        email: invite.email,
        organizationId: invite.organizationId,
        organizationName: invite.organizationName ?? '',
        role: invite.role ?? 'member',
        expiresAt: invite.expiresAt,
      },
    };
  },

  async acceptInvite(payload: {
    token?: string;
    subscriberId?: string;
    actorType?: string;
    actorId?: string;
  }) {
    const token = String(payload.token ?? '').trim();
    const subscriberId = String(payload.subscriberId ?? '').trim();

    if (!token || !subscriberId) {
      return { ok: false, error: 'missing_payload', message: 'Token et compte requis.' };
    }

    if (
      payload.actorType === 'subscriber' &&
      payload.actorId &&
      payload.actorId !== subscriberId
    ) {
      return { ok: false, error: 'forbidden', message: 'Compte non autorisé.' };
    }

    const preview = await this.previewByToken(token);
    if (!preview.ok || !preview.data) {
      return preview;
    }

    const subscriber = await (strapi.documents(subscriberUid as any) as any).findOne({
      documentId: subscriberId,
      populate: ['organization'],
    });

    if (!subscriber || subscriber.deletedAt || subscriber.isActive === false) {
      return { ok: false, error: 'subscriber_not_found', message: 'Compte abonné introuvable.' };
    }

    const inviteEmail = String(preview.data.email ?? '').trim().toLowerCase();
    const subscriberEmail = String(subscriber.email ?? '').trim().toLowerCase();
    if (inviteEmail !== subscriberEmail) {
      return {
        ok: false,
        error: 'email_mismatch',
        message: 'Cette invitation est destinée à une autre adresse e-mail.',
      };
    }

    const currentOrgId = extractOrganizationDocumentId(subscriber.organization);
    if (currentOrgId && currentOrgId !== preview.data.organizationId) {
      return {
        ok: false,
        error: 'already_in_org',
        message: 'Vous êtes déjà rattaché à une autre organisation.',
      };
    }

    const now = new Date().toISOString();
    await (strapi.documents(subscriberUid as any) as any).update({
      documentId: subscriberId,
      data: {
        organization: preview.data.organizationId,
        organizationRole: preview.data.role ?? 'member',
        company: preview.data.organizationName || subscriber.company,
      } as any,
    });

    const invites = await (strapi.documents(uid as any) as any).findMany({
      filters: { token },
      limit: 1,
    });
    const invite = invites?.[0];
    if (invite?.documentId) {
      await (strapi.documents(uid as any) as any).update({
        documentId: invite.documentId,
        data: {
          inviteStatus: 'accepted',
          acceptedAt: now,
          acceptedBySubscriberId: subscriberId,
        } as any,
      });
    }

    return {
      ok: true,
      data: {
        organizationId: preview.data.organizationId,
        organizationRole: preview.data.role,
      },
    };
  },

  async createInvite(payload: {
    email?: string;
    role?: string;
    organizationId?: string;
    invitedBySubscriberId?: string;
    invitedByName?: string;
  }) {
    const email = String(payload.email ?? '').trim().toLowerCase();
    const organizationId = String(payload.organizationId ?? '').trim();
    const invitedBySubscriberId = String(payload.invitedBySubscriberId ?? '').trim();
    const role = normalizeRole(payload.role);

    if (!email || !organizationId || !invitedBySubscriberId) {
      return { ok: false, error: 'missing_payload', message: 'Champs requis manquants.' };
    }

    const inviter = await (strapi.documents(subscriberUid as any) as any).findOne({
      documentId: invitedBySubscriberId,
      populate: ['organization'],
    });

    if (!inviter) {
      return { ok: false, error: 'forbidden', message: 'Compte invitant introuvable.' };
    }

    const inviterOrgId = extractOrganizationDocumentId(inviter.organization);
    if (!inviterOrgId || inviterOrgId !== organizationId) {
      return { ok: false, error: 'forbidden', message: 'Organisation non autorisée.' };
    }

    if (!canInvite(inviter.organizationRole)) {
      return {
        ok: false,
        error: 'forbidden',
        message: 'Seul un administrateur organisation peut inviter des membres.',
      };
    }

    const organization = await (strapi.documents(organizationUid as any) as any).findOne({
      documentId: organizationId,
    });
    if (!organization || organization.deletedAt) {
      return { ok: false, error: 'organization_not_found', message: 'Organisation introuvable.' };
    }

    const existingSubscriber = await (strapi.documents(subscriberUid as any) as any).findMany({
      filters: { email },
      limit: 1,
    });
    const existing = existingSubscriber?.[0];
    if (existing) {
      const existingOrg = extractOrganizationDocumentId(existing.organization);
      if (existingOrg && existingOrg !== organizationId) {
        return {
          ok: false,
          error: 'email_in_other_org',
          message: 'Cet e-mail est déjà rattaché à une autre organisation.',
        };
      }
    }

    const pending = await (strapi.documents(uid as any) as any).findMany({
      filters: {
        email,
        organizationId,
        inviteStatus: 'pending',
      },
      limit: 1,
    });
    if (pending?.[0]) {
      return {
        ok: false,
        error: 'invite_pending',
        message: 'Une invitation est déjà en attente pour cet e-mail.',
      };
    }

    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const invite = await (strapi.documents(uid as any) as any).create({
      data: {
        email,
        organizationId,
        organizationName: organization.name ?? '',
        role,
        token,
        inviteStatus: 'pending',
        invitedBySubscriberId,
        invitedByName: payload.invitedByName ?? inviter.name ?? '',
        expiresAt,
      } as any,
    });

    const baseUrl = process.env.FRONTEND_URL || 'https://srv1603650.hstgr.cloud';
    const acceptUrl = `${baseUrl}/invitation-organisation/${token}`;

    try {
      await sendTransactionalEmail({
        to: email,
        subject: `Invitation équipe — ${organization.name ?? 'Cameroon Tribune'}`,
        heading: 'Rejoignez votre organisation',
        body: `${payload.invitedByName || inviter.name || 'Un administrateur'} vous invite à rejoindre ${organization.name ?? 'votre organisation'} sur Cameroon Tribune en tant que ${role === 'org_admin' ? 'administrateur' : role === 'billing' ? 'responsable facturation' : 'membre'}.`,
        cta: {
          label: 'Accepter l\'invitation',
          url: acceptUrl,
        },
      });
    } catch (error) {
      strapi.log.warn(
        `[organization-invite] Email non envoyé: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    return { ok: true, data: invite };
  },
}));
