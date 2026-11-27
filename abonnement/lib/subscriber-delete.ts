import type { AppDataState } from "@/lib/data";

const PROXY = "/api/strapi/api";

export type PermanentDeleteSubscriberResult = {
    ok: boolean;
    message?: string;
    subscriberId?: string;
    email?: string;
    deleted?: Record<string, number>;
    error?: string;
};

/**
 * Suppression définitive côté Strapi (cascade serveur).
 * À utiliser après mise en corbeille ou depuis la corbeille admin.
 */
export async function permanentDeleteSubscriberRequest(
    subscriberId: string
): Promise<PermanentDeleteSubscriberResult> {
    const response = await fetch(
        `${PROXY}/subscribers/${encodeURIComponent(subscriberId)}/permanent-delete`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
        }
    );

    const body = (await response.json().catch(() => null)) as PermanentDeleteSubscriberResult | null;

    if (!response.ok || !body?.ok) {
        throw new Error(
            body?.error ||
            body?.message ||
            `Erreur lors de la suppression définitive (${response.status}).`
        );
    }

    return body;
}

type PersistEntity = (
    kind: string,
    action: "create" | "update" | "delete",
    payload?: unknown,
    id?: string
) => Promise<unknown>;

/**
 * Suppression définitive avec repli client si l'endpoint cascade n'est pas encore déployé.
 */
export async function permanentDeleteSubscriberWithFallback(
    subscriberId: string,
    data: Pick<
        AppDataState,
        | "paymentTransactions"
        | "renewalIntents"
        | "invoices"
        | "devices"
        | "notifications"
        | "passwordResets"
        | "supportTickets"
        | "subscriptions"
    >,
    persistEntity: PersistEntity
) {
    try {
        return await permanentDeleteSubscriberRequest(subscriberId);
    } catch (primaryError) {
        const message = primaryError instanceof Error ? primaryError.message : String(primaryError);
        const canFallback =
            message.includes("(404)") ||
            message.includes("(405)") ||
            message.includes("not found") ||
            message.includes("Not Found");

        if (!canFallback) {
            throw primaryError;
        }
    }

    const relatedDeletes: Array<[string, string[]]> = [
        ["paymentTransactions", data.paymentTransactions.filter((e) => e.subscriberId === subscriberId).map((e) => e.id)],
        ["renewalIntents", data.renewalIntents.filter((e) => e.subscriberId === subscriberId).map((e) => e.id)],
        ["invoices", data.invoices.filter((e) => e.subscriberId === subscriberId).map((e) => e.id)],
        ["devices", data.devices.filter((e) => e.subscriberId === subscriberId).map((e) => e.id)],
        ["notifications", data.notifications.filter((e) => e.subscriberId === subscriberId).map((e) => e.id)],
        ["passwordResets", data.passwordResets.filter((e) => e.subscriberId === subscriberId).map((e) => e.id)],
        ["supportTickets", data.supportTickets.filter((e) => e.subscriberId === subscriberId).map((e) => e.id)],
        ["subscriptions", data.subscriptions.filter((e) => e.subscriberId === subscriberId).map((e) => e.id)],
    ];

    for (const [kind, ids] of relatedDeletes) {
        for (const id of ids) {
            await persistEntity(kind, "delete", undefined, id);
        }
    }

    await persistEntity("subscribers", "delete", undefined, subscriberId);
    return { ok: true as const, fallback: true as const };
}
