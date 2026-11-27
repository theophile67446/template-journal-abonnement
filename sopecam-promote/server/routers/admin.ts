import { z } from "zod";
import { and, asc, count, desc, eq, gte, like, lte, or, sql, sum } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { subscriptions } from "../../drizzle/schema";

// Admin-only guard
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Accès réservé aux administrateurs." });
  }
  return next({ ctx });
});

const listInput = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  offerType: z.enum(["subscription", "advertising", "all"] as const).default("all"),
  status: z.enum(["pending", "confirmed", "paid", "cancelled", "all"] as const).default("all"),
  paymentMethod: z.enum(["cash", "transfer", "all"] as const).default("all"),
  search: z.string().optional(),
  dateFrom: z.string().optional(), // ISO date string
  dateTo: z.string().optional(),
  sortBy: z.enum(["createdAt", "totalAmount", "lastName"] as const).default("createdAt"),
  sortDir: z.enum(["asc", "desc"] as const).default("desc"),
});

export const adminRouter = router({
  // ── List subscriptions with filters & pagination ──────────────────────────
  listSubscriptions: adminProcedure
    .input(listInput)
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB indisponible" });

      const conditions = [];

      if (input.offerType !== "all") {
        conditions.push(eq(subscriptions.offerType, input.offerType));
      }
      if (input.status !== "all") {
        conditions.push(eq(subscriptions.status, input.status));
      }
      if (input.paymentMethod !== "all") {
        conditions.push(eq(subscriptions.paymentMethod, input.paymentMethod));
      }
      if (input.search) {
        const term = `%${input.search}%`;
        conditions.push(
          or(
            like(subscriptions.firstName, term),
            like(subscriptions.lastName, term),
            like(subscriptions.email, term),
            like(subscriptions.reference, term),
            like(subscriptions.company, term),
            like(subscriptions.city, term)
          )
        );
      }
      if (input.dateFrom) {
        conditions.push(gte(subscriptions.createdAt, new Date(input.dateFrom)));
      }
      if (input.dateTo) {
        const to = new Date(input.dateTo);
        to.setHours(23, 59, 59, 999);
        conditions.push(lte(subscriptions.createdAt, to));
      }

      const where = conditions.length > 0 ? and(...conditions) : undefined;

      // Count total
      const [{ total }] = await db
        .select({ total: count() })
        .from(subscriptions)
        .where(where);

      // Sort
      const orderCol =
        input.sortBy === "totalAmount"
          ? subscriptions.totalAmount
          : input.sortBy === "lastName"
          ? subscriptions.lastName
          : subscriptions.createdAt;
      const orderFn = input.sortDir === "asc" ? asc : desc;

      // Paginate
      const offset = (input.page - 1) * input.pageSize;
      const rows = await db
        .select()
        .from(subscriptions)
        .where(where)
        .orderBy(orderFn(orderCol))
        .limit(input.pageSize)
        .offset(offset);

      return {
        data: rows,
        total,
        page: input.page,
        pageSize: input.pageSize,
        totalPages: Math.ceil(total / input.pageSize),
      };
    }),

  // ── Global statistics ─────────────────────────────────────────────────────
  stats: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB indisponible" });

    const [totals] = await db
      .select({
        total: count(),
        totalAmount: sum(subscriptions.totalAmount),
      })
      .from(subscriptions);

    const byStatus = await db
      .select({ status: subscriptions.status, cnt: count() })
      .from(subscriptions)
      .groupBy(subscriptions.status);

    const byType = await db
      .select({ offerType: subscriptions.offerType, cnt: count() })
      .from(subscriptions)
      .groupBy(subscriptions.offerType);

    const byPayment = await db
      .select({ paymentMethod: subscriptions.paymentMethod, cnt: count() })
      .from(subscriptions)
      .groupBy(subscriptions.paymentMethod);

    // Last 7 days trend
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const trend = await db
      .select({
        day: sql<string>`DATE(createdAt)`,
        cnt: count(),
        amount: sum(subscriptions.totalAmount),
      })
      .from(subscriptions)
      .where(gte(subscriptions.createdAt, sevenDaysAgo))
      .groupBy(sql`DATE(createdAt)`)
      .orderBy(asc(sql`DATE(createdAt)`));

    return {
      total: totals.total,
      totalAmount: Number(totals.totalAmount ?? 0),
      byStatus: Object.fromEntries(byStatus.map((r) => [r.status, r.cnt])),
      byType: Object.fromEntries(byType.map((r) => [r.offerType, r.cnt])),
      byPayment: Object.fromEntries(byPayment.map((r) => [r.paymentMethod, r.cnt])),
      trend: trend.map((r) => ({ day: r.day, cnt: r.cnt, amount: Number(r.amount ?? 0) })),
    };
  }),

  // ── Get single subscription ───────────────────────────────────────────────
  getSubscription: adminProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB indisponible" });

      const [row] = await db
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.id, input.id))
        .limit(1);

      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Souscription introuvable" });
      return row;
    }),

  // ── Update subscription status ────────────────────────────────────────────
  updateStatus: adminProcedure
    .input(
      z.object({
        id: z.number().int(),
        status: z.enum(["pending", "confirmed", "paid", "cancelled"] as const),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB indisponible" });

      await db
        .update(subscriptions)
        .set({ status: input.status })
        .where(eq(subscriptions.id, input.id));

      return { success: true };
    }),

  // ── Export CSV ────────────────────────────────────────────────────────────
  exportCsv: adminProcedure
    .input(
      z.object({
        offerType: z.enum(["subscription", "advertising", "all"] as const).default("all"),
        status: z.enum(["pending", "confirmed", "paid", "cancelled", "all"] as const).default("all"),
        dateFrom: z.string().optional(),
        dateTo: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "DB indisponible" });

      const conditions = [];
      if (input.offerType !== "all") conditions.push(eq(subscriptions.offerType, input.offerType));
      if (input.status !== "all") conditions.push(eq(subscriptions.status, input.status));
      if (input.dateFrom) conditions.push(gte(subscriptions.createdAt, new Date(input.dateFrom)));
      if (input.dateTo) {
        const to = new Date(input.dateTo);
        to.setHours(23, 59, 59, 999);
        conditions.push(lte(subscriptions.createdAt, to));
      }

      const rows = await db
        .select()
        .from(subscriptions)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(subscriptions.createdAt))
        .limit(5000);

      // Build CSV
      const headers = [
        "Référence",
        "Type d'offre",
        "Prénom",
        "Nom",
        "Email",
        "Téléphone",
        "Ville",
        "Entreprise",
        "Détails offre",
        "Montant (FCFA)",
        "Mode paiement",
        "Statut",
        "Date de souscription",
      ];

      const escape = (v: unknown) => {
        const s = String(v ?? "").replace(/"/g, '""');
        return `"${s}"`;
      };

      const lines = [
        headers.map(escape).join(";"),
        ...rows.map((r) => {
          let offerLabel = r.offerDetails;
          try {
            const d = JSON.parse(r.offerDetails);
            offerLabel = d.label ?? d.details ?? r.offerDetails;
          } catch {}
          return [
            r.reference,
            r.offerType === "subscription" ? "Abonnement" : "Publicité",
            r.firstName,
            r.lastName,
            r.email,
            r.phone,
            r.city,
            r.company ?? "",
            offerLabel,
            r.totalAmount,
            r.paymentMethod === "cash" ? "Espèces" : "Virement",
            r.status,
            new Intl.DateTimeFormat("fr-FR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }).format(new Date(r.createdAt)),
          ]
            .map(escape)
            .join(";");
        }),
      ];

      return { csv: lines.join("\n"), count: rows.length };
    }),
});
