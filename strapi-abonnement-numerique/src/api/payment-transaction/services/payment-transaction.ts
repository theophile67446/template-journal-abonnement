import { factories } from '@strapi/strapi';

const uid = 'api::payment-transaction.payment-transaction';

export default factories.createCoreService(uid as any, ({ strapi }) => ({
    async confirm(transactionId: string, actor: { actorId?: string; actorType?: string; ip?: string } = {}) {
        if (actor.actorType !== 'admin') {
            return { ok: false, error: 'forbidden', message: 'Validation réservée aux administrateurs.' };
        }

        const transaction = await (strapi.documents(uid as any) as any).findOne({
            documentId: transactionId,
        });

        if (!transaction) {
            return { ok: false, error: 'not_found', message: 'Transaction introuvable.' };
        }

        if (transaction.transactionStatus === 'failed' || transaction.transactionStatus === 'cancelled') {
            return { ok: false, error: 'invalid_status', message: 'Cette transaction ne peut plus être validée.' };
        }

        await (strapi.documents(uid as any) as any).update({
            documentId: transactionId,
            data: {
                transactionStatus: 'paid',
                providerReference: transaction.providerReference || transaction.internalReference,
                paidAt: new Date().toISOString(),
                lastCheckedAt: new Date().toISOString(),
            } as any,
        });

        return strapi.service('api::renewal-intent.renewal-intent' as any).activatePaidTransaction(transactionId, actor);
    },

    async recheck(transactionId: string, actor: { actorId?: string; actorType?: string } = {}) {
        const transaction = await (strapi.documents(uid as any) as any).findOne({
            documentId: transactionId,
        });

        if (!transaction) {
            return { ok: false, error: 'not_found', message: 'Transaction introuvable.' };
        }

        if (actor.actorType === 'subscriber' && actor.actorId && actor.actorId !== transaction.subscriberId) {
            return { ok: false, error: 'forbidden', message: 'Cette transaction appartient à un autre compte.' };
        }

        const now = new Date().toISOString();
        const nextStatus =
            transaction.transactionStatus === 'initiated'
                ? 'pending_provider'
                : transaction.transactionStatus;

        const updated = await (strapi.documents(uid as any) as any).update({
            documentId: transactionId,
            data: {
                transactionStatus: nextStatus,
                attempts: Number(transaction.attempts ?? 0) + 1,
                lastCheckedAt: now,
            } as any,
        });

        await strapi.service('api::activity-log.activity-log' as any).create({
            data: {
                actor: actor.actorType === 'admin' ? 'Admin' : 'Système',
                action: 'Vérification paiement',
                target: transaction.internalReference ?? transactionId,
                date: now,
                ip: '',
            },
        });

        return {
            ok: true,
            data: updated,
            message: 'Statut transaction vérifié.',
        };
    },
}));
