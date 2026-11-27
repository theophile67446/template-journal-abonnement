import fs from 'fs';
import path from 'path';
import type { Core } from '@strapi/strapi';
import { getDocuments } from './strapi-types';
import { getDefaultSubscriberEmailTemplates } from './subscriber-email-templates';

const SEED_FILE = path.resolve(process.cwd(), 'data', 'cameroon-tribune-seed.json');

interface SeedData {
  editions: any[];
  editionTypes: any[];
  subscribers: any[];
  offers: any[];
  subscriptions: any[];
  devices: any[];
  notifications: any[];
  notificationBatches: any[];
  activityLogs: any[];
  invoices: any[];
  supportTickets: any[];
  campaigns: any[];
  settings: any;
  adminAccounts: any[];
}

export async function seedCollections(strapi: Core.Strapi, force = false) {
  const existing = await getDocuments(strapi, 'api::edition.edition').findMany({});
  if (existing.length > 0 && !force) {
    console.log('[seed-collections] Collections already seeded, skipping.');
    return;
  }

  if (!fs.existsSync(SEED_FILE)) {
    console.warn('[seed-collections] Seed file not found:', SEED_FILE);
    return;
  }

  const raw = fs.readFileSync(SEED_FILE, 'utf-8');
  const seed: SeedData = JSON.parse(raw);

  console.log('[seed-collections] Seeding all collections...');

  // ID maps: old numeric ID â†’ new documentId
  const subscriberMap = new Map<number, string>();
  const offerMap = new Map<number, string>();
  const subscriptionMap = new Map<number, string>();
  const editionTypeMap = new Map<number, string>();

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Phase 1: Independent entities (no foreign keys)
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // Edition Types
  for (const et of seed.editionTypes) {
    const entry = await getDocuments(strapi, 'api::edition-type.edition-type').create({
      data: {
        name: et.name,
        code: et.code,
        description: et.description,
        active: et.active,
        displayOrder: et.displayOrder,
        namingPattern: et.namingPattern,
      },
    } as any);
    editionTypeMap.set(et.id, entry.documentId);
  }
  console.log(`  âœ“ ${seed.editionTypes.length} edition types`);

  // Subscribers
  for (const sub of seed.subscribers) {
    const entry = await getDocuments(strapi, 'api::subscriber.subscriber').create({
      data: {
        name: sub.name,
        email: sub.email,
        category: sub.category,
        accountStatus: sub.status,
        subscription: sub.subscription,
        expiry: sub.expiry,
        phone: sub.phone,
        registeredAt: sub.createdAt,
        lastAccess: sub.lastAccess,
        password: sub.password,
      },
    } as any);
    subscriberMap.set(sub.id, entry.documentId);
  }
  console.log(`  âœ“ ${seed.subscribers.length} subscribers`);

  // Subscription Offers
  for (const offer of seed.offers) {
    const entry = await getDocuments(strapi, 'api::subscription-offer.subscription-offer').create({
      data: {
        name: offer.name,
        duration: offer.duration,
        durationMonths: offer.durationMonths,
        price: offer.price,
        priceNum: offer.priceNum,
        active: offer.active,
        description: offer.description,
      },
    } as any);
    offerMap.set(offer.id, entry.documentId);
  }
  console.log(`  âœ“ ${seed.offers.length} subscription offers`);

  // Admin Accounts
  for (const admin of seed.adminAccounts) {
    await getDocuments(strapi, 'api::admin-account.admin-account').create({
      data: {
        name: admin.name,
        email: admin.email,
        role: admin.role,
        password: admin.password,
      },
    } as any);
  }
  console.log(`  âœ“ ${seed.adminAccounts.length} admin accounts`);

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Phase 2: Entities with foreign keys
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // Editions (references editionTypes via type code, not ID)
  for (const ed of seed.editions) {
    await getDocuments(strapi, 'api::edition.edition').create({
      data: {
        title: ed.title,
        date: ed.date,
        type: ed.type,
        typeLabel: ed.typeLabel,
        publicationStatus: ed.status,
        coverUrl: ed.cover,
        views: ed.views,
        summary: ed.summary ?? '',
        pages: ed.pages,
      },
    } as any);
  }
  console.log(`  âœ“ ${seed.editions.length} editions`);

  // Subscriptions
  for (const sub of seed.subscriptions) {
    const entry = await getDocuments(strapi, 'api::subscription.subscription').create({
      data: {
        subscriberId: subscriberMap.get(sub.subscriberId) ?? '',
        subscriberName: sub.subscriberName,
        offerId: offerMap.get(sub.offerId) ?? '',
        offer: sub.offer,
        startDate: sub.startDate,
        endDate: sub.endDate,
        subscriptionStatus: sub.status,
        amount: sub.amount,
        paymentMethod: sub.paymentMethod,
      },
    } as any);
    subscriptionMap.set(sub.id, entry.documentId);
  }
  console.log(`  âœ“ ${seed.subscriptions.length} subscriptions`);

  // Devices
  for (const dev of seed.devices) {
    await getDocuments(strapi, 'api::device.device').create({
      data: {
        subscriberId: subscriberMap.get(dev.subscriberId) ?? '',
        name: dev.name,
        deviceType: dev.type,
        browser: dev.browser,
        lastActive: dev.lastActive,
        ip: dev.ip,
        current: dev.current,
      },
    } as any);
  }
  console.log(`  âœ“ ${seed.devices.length} devices`);

  // Notifications
  for (const notif of seed.notifications) {
    await getDocuments(strapi, 'api::notification.notification').create({
      data: {
        subscriberId: subscriberMap.get(notif.subscriberId) ?? '',
        title: notif.title,
        message: notif.message,
        notificationType: notif.type,
        date: notif.date,
        read: notif.read,
      },
    } as any);
  }
  console.log(`  âœ“ ${seed.notifications.length} notifications`);

  // Notification Batches
  for (const batch of seed.notificationBatches) {
    await getDocuments(strapi, 'api::notification-batch.notification-batch').create({
      data: {
        title: batch.title,
        message: batch.message,
        audience: batch.audience,
        recipients: batch.recipients,
        date: batch.date,
      },
    } as any);
  }
  console.log(`  âœ“ ${seed.notificationBatches.length} notification batches`);

  // Activity Logs
  for (const log of seed.activityLogs) {
    await getDocuments(strapi, 'api::activity-log.activity-log').create({
      data: {
        actor: log.actor,
        action: log.action,
        target: log.target,
        date: log.date,
        ip: log.ip,
      },
    } as any);
  }
  console.log(`  âœ“ ${seed.activityLogs.length} activity logs`);

  // Invoices
  for (const inv of seed.invoices) {
    await getDocuments(strapi, 'api::invoice.invoice').create({
      data: {
        reference: inv.id,
        subscriberId: subscriberMap.get(inv.subscriberId) ?? '',
        subscriptionId: subscriptionMap.get(inv.subscriptionId) ?? '',
        date: inv.date,
        period: inv.period,
        amount: inv.amount,
        paymentStatus: inv.status,
      },
    } as any);
  }
  console.log(`  âœ“ ${seed.invoices.length} invoices`);

  // Support Tickets
  for (const ticket of seed.supportTickets) {
    await getDocuments(strapi, 'api::support-ticket.support-ticket').create({
      data: {
        reference: ticket.id,
        subscriberId: subscriberMap.get(ticket.subscriberId) ?? '',
        subject: ticket.subject,
        message: ticket.message,
        ticketStatus: ticket.status,
        date: ticket.date,
        lastUpdatedAt: ticket.updatedAt,
      },
    } as any);
  }
  console.log(`  âœ“ ${seed.supportTickets.length} support tickets`);

  // Campaigns
  for (const camp of seed.campaigns) {
    await getDocuments(strapi, 'api::campaign.campaign').create({
      data: {
        name: camp.name,
        subject: camp.subject,
        content: camp.content,
        campaignStatus: camp.status,
        date: camp.date,
        audience: camp.audience,
        recipients: camp.recipients,
        opened: camp.opened,
        clicked: camp.clicked,
      },
    } as any);
  }
  console.log(`  âœ“ ${seed.campaigns.length} campaigns`);

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Phase 3: Single types
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  // Platform Settings
  const s = seed.settings;
  try {
    await getDocuments(strapi, 'api::platform-setting.platform-setting').create({
      data: {
        platformName: s.platformName,
        subscriberEmailTemplates: getDefaultSubscriberEmailTemplates(),
        contactEmail: s.contactEmail,
        phone: s.phone,
        address: s.address,
        archiveBeforeDate: s.archiveBeforeDate,
        deviceLimit: s.deviceLimit,
        autoBlock: s.autoBlock,
        twoFactorForAdmins: s.twoFactorForAdmins,
        watermarkPdf: s.watermarkPdf,
        notifReminder30: s.notifications.reminder30,
        notifReminder7: s.notifications.reminder7,
        notifNewEdition: s.notifications.newEdition,
        notifPaymentConfirmation: s.notifications.paymentConfirmation,
        notifDeviceOverflow: s.notifications.deviceOverflow,
      },
    } as any);
  } catch {
    // Single type might already exist, try update
    const existing = await getDocuments(strapi, 'api::platform-setting.platform-setting').findFirst({});
    if (existing) {
      await getDocuments(strapi, 'api::platform-setting.platform-setting').update({
        documentId: existing.documentId,
        data: {
          platformName: s.platformName,
          subscriberEmailTemplates: getDefaultSubscriberEmailTemplates(),
          contactEmail: s.contactEmail,
          phone: s.phone,
          address: s.address,
          archiveBeforeDate: s.archiveBeforeDate,
          deviceLimit: s.deviceLimit,
          autoBlock: s.autoBlock,
          twoFactorForAdmins: s.twoFactorForAdmins,
          watermarkPdf: s.watermarkPdf,
          notifReminder30: s.notifications.reminder30,
          notifReminder7: s.notifications.reminder7,
          notifNewEdition: s.notifications.newEdition,
          notifPaymentConfirmation: s.notifications.paymentConfirmation,
          notifDeviceOverflow: s.notifications.deviceOverflow,
        },
      } as any);
    }
  }
  console.log('  âœ“ platform settings');

  console.log('[seed-collections] Seeding complete.');
}




