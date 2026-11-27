import type { Core } from '@strapi/strapi';

const SUBSCRIBER_UID = 'api::subscriber.subscriber' as any;
const ORG_UID = 'api::organization.organization' as any;
const DEVICE_UID = 'api::device.device' as any;
const SETTINGS_UID = 'api::platform-setting.platform-setting' as any;

export type DeviceLimitContext = {
  platformLimit: number;
  organizationId: string | null;
  orgDeviceLimit: number | null;
  orgMemberIds: string[];
  limitScope: 'platform' | 'organization';
};

export async function getPlatformDeviceLimit(strapi: Core.Strapi): Promise<number> {
  try {
    const settings = await (strapi.documents(SETTINGS_UID) as any).findFirst();
    const limit = Number(settings?.deviceLimit);
    return Number.isFinite(limit) && limit > 0 ? limit : 3;
  } catch {
    return 3;
  }
}

export async function getDeviceLimitContext(
  strapi: Core.Strapi,
  subscriberId: string
): Promise<DeviceLimitContext> {
  const platformLimit = await getPlatformDeviceLimit(strapi);
  let organizationId: string | null = null;
  let orgDeviceLimit: number | null = null;
  const orgMemberIds: string[] = [];

  try {
    const subscriber = await (strapi.documents(SUBSCRIBER_UID) as any).findOne({
      documentId: subscriberId,
      populate: ['organization'],
    });

    const orgRef = subscriber?.organization;
    if (orgRef?.documentId) {
      organizationId = String(orgRef.documentId);
    } else if (typeof subscriber?.organization === 'string') {
      organizationId = subscriber.organization;
    }

    if (organizationId) {
      const organization = await (strapi.documents(ORG_UID) as any).findOne({
        documentId: organizationId,
      });
      const rawLimit = organization?.deviceLimit;
      if (rawLimit != null && rawLimit !== '') {
        const parsed = Number(rawLimit);
        if (Number.isFinite(parsed) && parsed > 0) {
          orgDeviceLimit = parsed;
        }
      }

      const members =
        (await (strapi.documents(SUBSCRIBER_UID) as any).findMany({
          filters: {
            organization: { documentId: organizationId },
            deletedAt: { $null: true },
          },
          pagination: { pageSize: 500 },
        })) || [];

      for (const member of members) {
        if (member?.documentId) {
          orgMemberIds.push(String(member.documentId));
        }
      }
      if (!orgMemberIds.includes(subscriberId)) {
        orgMemberIds.push(subscriberId);
      }
    }
  } catch (error) {
    strapi.log.warn('[organization-device-limit] context failed', error);
  }

  return {
    platformLimit,
    organizationId,
    orgDeviceLimit,
    orgMemberIds,
    limitScope: orgDeviceLimit != null ? 'organization' : 'platform',
  };
}

export async function listDevicesForSubscribers(
  strapi: Core.Strapi,
  subscriberIds: string[]
): Promise<any[]> {
  if (subscriberIds.length === 0) return [];
  const docs = strapi.documents(DEVICE_UID) as any;
  const all: any[] = [];

  for (const subscriberId of subscriberIds) {
    const devices =
      (await docs.findMany({
        filters: { subscriberId },
      })) || [];
    all.push(...devices);
  }

  return all;
}

export function countUniqueFingerprints(devices: Array<{ fingerprint?: string }>): number {
  const seen = new Set<string>();
  for (const device of devices) {
    if (typeof device.fingerprint === 'string' && device.fingerprint.trim()) {
      seen.add(device.fingerprint.trim());
    }
  }
  return seen.size;
}

export function isFingerprintInDevices(
  devices: Array<{ fingerprint?: string }>,
  fingerprint: string
): boolean {
  const needle = fingerprint.trim();
  return devices.some(
    (device) =>
      typeof device.fingerprint === 'string' && device.fingerprint.trim() === needle
  );
}

export function resolveEffectiveDeviceLimit(ctx: DeviceLimitContext): number {
  if (ctx.limitScope === 'organization' && ctx.orgDeviceLimit != null) {
    return ctx.orgDeviceLimit;
  }
  return ctx.platformLimit;
}
