import { factories } from '@strapi/strapi';
import {
  countUniqueFingerprints,
  getDeviceLimitContext,
  isFingerprintInDevices,
  listDevicesForSubscribers,
  resolveEffectiveDeviceLimit,
} from '../../../utils/organization-device-limit';

const REVOKE_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function parseUA(ua: string) {
  let deviceType: 'desktop' | 'mobile' | 'tablet' = 'desktop';
  if (/tablet|ipad/i.test(ua)) deviceType = 'tablet';
  else if (/mobile|android|iphone|ipod/i.test(ua)) deviceType = 'mobile';

  let browser = 'Navigateur inconnu';
  if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\//i.test(ua) || /opera/i.test(ua)) browser = 'Opera';
  else if (/chrome/i.test(ua) && !/edg/i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
  else if (/firefox/i.test(ua)) browser = 'Firefox';

  if (deviceType === 'mobile') browser += ' mobile';
  else if (deviceType === 'tablet') browser += ' tablet';

  return { deviceType, browser };
}

function maskIp(ip: string): string {
  if (!ip || ip === 'unknown') return 'unknown';
  // IPv4
  const v4 = ip.match(/^(\d+\.\d+\.\d+)\.\d+$/);
  if (v4) return `${v4[1]}.xxx`;
  // IPv6 — mask last segment
  const parts = ip.split(':');
  if (parts.length > 1) {
    parts[parts.length - 1] = 'xxx';
    return parts.join(':');
  }
  return ip;
}

export default factories.createCoreController('api::device.device' as any, () => ({
  /**
   * POST /api/devices/register
   * Called at login to register or update the current device.
   * Body: { subscriberId, fingerprint, userAgent, ip }
   * Returns: { device, existingCount, limitReached }
   */
  async register(ctx: any) {
    const { subscriberId, fingerprint, userAgent, ip } = (ctx.request?.body ?? {}) as {
      subscriberId?: string;
      fingerprint?: string;
      userAgent?: string;
      ip?: string;
    };

    if (!subscriberId || !fingerprint) {
      return ctx.badRequest('subscriberId and fingerprint are required.');
    }

    const docs = strapi.documents('api::device.device' as any) as any;

    try {
      const limitCtx = await getDeviceLimitContext(strapi, subscriberId);
      const deviceLimit = resolveEffectiveDeviceLimit(limitCtx);
      const useOrgPool = limitCtx.limitScope === 'organization';

      const existingDevices = await docs.findMany({
        filters: { subscriberId },
      });

      const orgDevices = useOrgPool
        ? await listDevicesForSubscribers(strapi, limitCtx.orgMemberIds)
        : [];
      const poolDevices = useOrgPool ? orgDevices : existingDevices;

      const existingDevice = existingDevices.find((d: any) => d.fingerprint === fingerprint);
      const fingerprintInPool = isFingerprintInDevices(poolDevices, fingerprint);

      const now = new Date()
        .toLocaleString('fr-FR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
        .replace(',', '');

      const { deviceType, browser } = parseUA(userAgent || '');
      const maskedIp = maskIp(ip || 'unknown');

      if (existingDevice) {
        const updated = await docs.update({
          documentId: existingDevice.documentId,
          data: {
            lastActive: now,
            ip: maskedIp,
            browser,
            deviceType,
            userAgent: userAgent || '',
            current: true,
          },
        });

        const others = existingDevices.filter(
          (d: any) => d.documentId !== existingDevice.documentId
        );

        await Promise.all(
          others.map((d: any) =>
            docs.update({
              documentId: d.documentId,
              data: { current: false },
            })
          )
        );

        ctx.body = {
          ok: true,
          device: updated,
          existingCount: existingDevices.length,
          limitReached: false,
          deviceId: existingDevice.documentId,
        };
        return;
      }

      const poolCount = useOrgPool
        ? countUniqueFingerprints(poolDevices)
        : existingDevices.length;
      const poolAtLimit = fingerprintInPool
        ? false
        : poolCount >= deviceLimit;

      if (poolAtLimit) {
        ctx.status = 403;
        ctx.body = {
          ok: false,
          error: useOrgPool ? 'device_limit_reached_org' : 'device_limit_reached',
          message: useOrgPool
            ? `Quota d'appareils de l'organisation atteint (${deviceLimit}). Retirez un appareil d'un collègue ou contactez votre administrateur.`
            : `Limite d'appareils atteinte (${deviceLimit}). Deconnectez un appareil existant pour continuer.`,
          existingCount: poolCount,
          limitReached: true,
          limitScope: limitCtx.limitScope,
          organizationId: limitCtx.organizationId,
          devices: (useOrgPool ? poolDevices : existingDevices).map((d: any) => ({
            id: d.documentId,
            name: d.name,
            browser: d.browser,
            lastActive: d.lastActive,
            ip: d.ip,
            deviceType: d.deviceType,
          })),
        };
        return;
      }

      const deviceNumber = existingDevices.length + 1;
      const deviceName = `Appareil ${deviceNumber}`;

      await Promise.all(
        existingDevices.map((d: any) =>
          docs.update({
            documentId: d.documentId,
            data: { current: false },
          })
        )
      );

      const created = await docs.create({
        data: {
          subscriberId,
          name: deviceName,
          deviceType,
          browser,
          lastActive: now,
          ip: maskedIp,
          current: true,
          fingerprint,
          userAgent: userAgent || '',
        },
      });

      ctx.body = {
        ok: true,
        device: created,
        existingCount: existingDevices.length + 1,
        limitReached: false,
        deviceId: created.documentId,
      };
    } catch (error) {
      strapi.log.error('[device.register] failed', error);
      ctx.status = 500;
      ctx.body = {
        ok: false,
        error: 'device_register_failed',
        message: "Impossible d'enregistrer l'appareil pour le moment.",
      };
    }
  },

  /**
   * GET /api/devices/status?subscriberId=...&fingerprint=...
   * Returns the current device-quota status for an authenticated subscriber.
   *  { devices, deviceLimit, registered, limitReached, cooldownEndsAt }
   */
  async status(ctx: any) {
    const { subscriberId, fingerprint } = ctx.query as {
      subscriberId?: string;
      fingerprint?: string;
    };
    if (!subscriberId) return ctx.badRequest('subscriberId is required.');

    try {
      const limitCtx = await getDeviceLimitContext(strapi, subscriberId);
      const deviceLimit = resolveEffectiveDeviceLimit(limitCtx);
      const useOrgPool = limitCtx.limitScope === 'organization';

      const docs = strapi.documents('api::device.device' as any) as any;
      const devices = await docs.findMany({ filters: { subscriberId } });
      const orgDevices = useOrgPool
        ? await listDevicesForSubscribers(strapi, limitCtx.orgMemberIds)
        : devices;
      const poolDevices = useOrgPool ? orgDevices : devices;
      const poolCount = useOrgPool
        ? countUniqueFingerprints(poolDevices)
        : devices.length;

      const registered = fingerprint
        ? isFingerprintInDevices(poolDevices, fingerprint)
        : false;

      const subDocs = strapi.documents('api::subscriber.subscriber' as any) as any;
      const subscriber = await subDocs.findOne({ documentId: subscriberId });

      let cooldownEndsAt: string | null = null;
      const last = subscriber?.lastDeviceRevocationAt
        ? new Date(subscriber.lastDeviceRevocationAt).getTime()
        : 0;
      if (last) {
        const ends = last + REVOKE_COOLDOWN_MS;
        if (ends > Date.now()) cooldownEndsAt = new Date(ends).toISOString();
      }

      ctx.body = {
        ok: true,
        deviceLimit,
        registered,
        limitReached: !registered && poolCount >= deviceLimit,
        limitScope: limitCtx.limitScope,
        organizationId: limitCtx.organizationId,
        cooldownEndsAt,
        existingCount: poolCount,
        personalDeviceCount: devices.length,
      };
    } catch (error) {
      strapi.log.error('[device.status] failed', error);
      ctx.status = 500;
      ctx.body = { ok: false, error: 'device_status_failed' };
    }
  },

  /**
   * POST /api/devices/revoke
   * User-initiated device revocation with 7-day cooldown.
   * Body: { subscriberId, deviceId }
   */
  async revoke(ctx: any) {
    const { subscriberId, deviceId } = (ctx.request?.body ?? {}) as {
      subscriberId?: string;
      deviceId?: string;
    };
    if (!subscriberId || !deviceId) {
      return ctx.badRequest('subscriberId and deviceId are required.');
    }

    try {
      const docs = strapi.documents('api::device.device' as any) as any;
      const subDocs = strapi.documents('api::subscriber.subscriber' as any) as any;

      const subscriber = await subDocs.findOne({ documentId: subscriberId });
      if (!subscriber) {
        ctx.status = 404;
        ctx.body = { ok: false, error: 'subscriber_not_found' };
        return;
      }

      // Enforce 7-day cooldown
      const last = subscriber?.lastDeviceRevocationAt
        ? new Date(subscriber.lastDeviceRevocationAt).getTime()
        : 0;
      if (last) {
        const ends = last + REVOKE_COOLDOWN_MS;
        if (ends > Date.now()) {
          ctx.status = 403;
          ctx.body = {
            ok: false,
            error: 'revoke_cooldown_active',
            cooldownEndsAt: new Date(ends).toISOString(),
            message:
              "Vous avez deja retire un appareil au cours des 7 derniers jours. Pour toute modification supplementaire, veuillez contacter le support.",
          };
          return;
        }
      }

      const device = await docs.findOne({ documentId: deviceId });
      if (!device || device.subscriberId !== subscriberId) {
        ctx.status = 404;
        ctx.body = { ok: false, error: 'device_not_found' };
        return;
      }

      await docs.delete({ documentId: deviceId });
      await subDocs.update({
        documentId: subscriberId,
        data: { lastDeviceRevocationAt: new Date().toISOString() },
      });

      // Activity log (best-effort)
      try {
        const logs = strapi.documents('api::activity-log.activity-log' as any) as any;
        await logs.create({
          data: {
            actor: `${subscriber.name || 'Abonne'} (Abonne)`,
            action: 'Revocation appareil',
            target: device.name || deviceId,
            date: new Date()
              .toLocaleString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
              .replace(',', ''),
            ip: device.ip || 'unknown',
          },
        });
      } catch (logErr) {
        strapi.log.warn('[device.revoke] activity log failed', logErr);
      }

      ctx.body = {
        ok: true,
        cooldownEndsAt: new Date(Date.now() + REVOKE_COOLDOWN_MS).toISOString(),
      };
    } catch (error) {
      strapi.log.error('[device.revoke] failed', error);
      ctx.status = 500;
      ctx.body = { ok: false, error: 'device_revoke_failed' };
    }
  },

  /**
   * POST /api/devices/admin/reset
   * Admin: delete all devices for a subscriber.
   * Body: { subscriberId, actor? }
   */
  async adminResetAll(ctx: any) {
    const { subscriberId, actor } = (ctx.request?.body ?? {}) as {
      subscriberId?: string;
      actor?: string;
    };
    if (!subscriberId) return ctx.badRequest('subscriberId is required.');

    try {
      const docs = strapi.documents('api::device.device' as any) as any;
      const devices = await docs.findMany({ filters: { subscriberId } });
      await Promise.all(
        devices.map((d: any) => docs.delete({ documentId: d.documentId }))
      );

      try {
        const logs = strapi.documents('api::activity-log.activity-log' as any) as any;
        await logs.create({
          data: {
            actor: actor || 'Admin',
            action: 'Reinitialisation appareils',
            target: subscriberId,
            date: new Date()
              .toLocaleString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
              .replace(',', ''),
            ip: 'admin',
          },
        });
      } catch {}

      ctx.body = { ok: true, removed: devices.length };
    } catch (error) {
      strapi.log.error('[device.adminResetAll] failed', error);
      ctx.status = 500;
      ctx.body = { ok: false, error: 'admin_reset_failed' };
    }
  },

  /**
   * POST /api/devices/admin/reset-quota
   * Admin: clear the 7-day revoke cooldown for a subscriber.
   * Body: { subscriberId, actor? }
   */
  async adminResetQuota(ctx: any) {
    const { subscriberId, actor } = (ctx.request?.body ?? {}) as {
      subscriberId?: string;
      actor?: string;
    };
    if (!subscriberId) return ctx.badRequest('subscriberId is required.');

    try {
      const subDocs = strapi.documents('api::subscriber.subscriber' as any) as any;
      await subDocs.update({
        documentId: subscriberId,
        data: { lastDeviceRevocationAt: null },
      });

      try {
        const logs = strapi.documents('api::activity-log.activity-log' as any) as any;
        await logs.create({
          data: {
            actor: actor || 'Admin',
            action: 'Reset quota appareils',
            target: subscriberId,
            date: new Date()
              .toLocaleString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
              .replace(',', ''),
            ip: 'admin',
          },
        });
      } catch {}

      ctx.body = { ok: true };
    } catch (error) {
      strapi.log.error('[device.adminResetQuota] failed', error);
      ctx.status = 500;
      ctx.body = { ok: false, error: 'admin_reset_quota_failed' };
    }
  },

  /**
   * DELETE /api/devices/admin/:id
   * Admin: delete a single device.
   */
  async adminDelete(ctx: any) {
    const { id } = ctx.params as { id: string };
    if (!id) return ctx.badRequest('id is required.');

    try {
      const docs = strapi.documents('api::device.device' as any) as any;
      const device = await docs.findOne({ documentId: id });
      if (!device) {
        ctx.status = 404;
        ctx.body = { ok: false, error: 'device_not_found' };
        return;
      }
      await docs.delete({ documentId: id });
      ctx.body = { ok: true };
    } catch (error) {
      strapi.log.error('[device.adminDelete] failed', error);
      ctx.status = 500;
      ctx.body = { ok: false, error: 'admin_delete_failed' };
    }
  },
}));

