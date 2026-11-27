import { errors } from "@strapi/utils";

export default {
  async beforeCreate(event: any) {
    const { start_date, end_date, ad_space } = event.params.data;
    await checkOverlap(start_date, end_date, ad_space, null);
  },

  async beforeUpdate(event: any) {
    const { start_date, end_date, ad_space } = event.params.data;

    // Skip if none of the overlap-relevant fields are being changed
    if (!start_date && !end_date && ad_space === undefined) return;

    // DB-level lifecycle: params.where uses numeric id, not documentId
    let documentId: string | null = event.params.where?.documentId ?? null;
    const numericId: number | null = event.params.where?.id ?? null;

    let resolvedStart = start_date;
    let resolvedEnd   = end_date;
    let resolvedSpace = ad_space;

    // Fetch the current record to resolve documentId and fill missing fields
    const whereClause = numericId ? { id: numericId } : documentId ? { documentId } : null;
    if (whereClause) {
      const current = await (strapi as any).db
        .query("api::ad-reservation.ad-reservation")
        .findOne({ where: whereClause, populate: ["ad_space"] });
      if (current) {
        if (!documentId) documentId = current.documentId ?? null;
        resolvedStart = start_date ?? current.start_date;
        resolvedEnd   = end_date   ?? current.end_date;
        if (resolvedSpace === undefined) {
          resolvedSpace = current.ad_space?.id ? { id: current.ad_space.id } : null;
        }
      }
    }

    await checkOverlap(resolvedStart, resolvedEnd, resolvedSpace, documentId);
  },
};

async function resolveSpaceDbId(ad_space: unknown): Promise<number | null> {
  if (!ad_space) return null;

  // Raw DB id (integer)
  if (typeof ad_space === "number") return ad_space;

  if (typeof ad_space === "object") {
    const s = ad_space as Record<string, any>;

    // Already populated object with id
    if (s.id && typeof s.id === "number") return s.id;

    // Strapi content-manager connect syntax: { connect: [{id: N}] }
    if (Array.isArray(s.connect) && s.connect.length > 0) {
      const conn = s.connect[0];
      if (conn?.id) return Number(conn.id);

      // connect by documentId: { connect: [{ documentId: '...' }] }
      if (conn?.documentId) {
        const found = await (strapi as any).db
          .query("api::ad-package.ad-package")
          .findOne({ where: { documentId: conn.documentId } });
        return found?.id ?? null;
      }
    }

    // set syntax (Strapi v5 Document Service): { set: [{documentId: '...'}] }
    if (Array.isArray(s.set) && s.set.length > 0) {
      const entry = s.set[0];
      if (entry?.id) return Number(entry.id);
      if (entry?.documentId) {
        const found = await (strapi as any).db
          .query("api::ad-package.ad-package")
          .findOne({ where: { documentId: entry.documentId } });
        return found?.id ?? null;
      }
    }
  }

  return null;
}

async function checkOverlap(
  start_date: string | undefined,
  end_date: string | undefined,
  ad_space: unknown,
  excludeDocumentId: string | null
) {
  if (!start_date || !end_date || !ad_space) return;

  const spaceId = await resolveSpaceDbId(ad_space);
  if (!spaceId) return;

  // Two date ranges [A,B] and [C,D] overlap when: A <= D AND B >= C
  const where: Record<string, unknown> = {
    ad_space: { id: { $eq: spaceId } },
    booking_status: { $in: ["pending", "confirmed", "active"] },
    start_date: { $lte: end_date },
    end_date:   { $gte: start_date },
  };

  if (excludeDocumentId) {
    where.documentId = { $ne: excludeDocumentId };
  }

  const conflicts: any[] = await (strapi as any).db
    .query("api::ad-reservation.ad-reservation")
    .findMany({ where, populate: ["advertiser", "ad_space"] });

  if (conflicts.length > 0) {
    const c     = conflicts[0];
    const who   = c.advertiser?.company_name ?? "un autre annonceur";
    const space = c.ad_space?.name ?? "cet espace";
    const from  = new Date(c.start_date).toLocaleDateString("fr-FR");
    const to    = new Date(c.end_date).toLocaleDateString("fr-FR");
    throw new errors.ApplicationError(
      `Conflit de planning : "${who}" occupe déjà « ${space} » du ${from} au ${to}. Choisissez des dates qui ne chevauchent pas.`
    );
  }
}
