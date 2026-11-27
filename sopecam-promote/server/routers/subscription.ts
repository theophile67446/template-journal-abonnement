import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { subscriptions } from "../../drizzle/schema";
import { notifyOwner } from "../_core/notification";
import { generateReceiptPDF } from "../services/pdfService";
import { sendConfirmationEmail } from "../services/emailService";
import { nanoid } from "nanoid";
import { storagePut } from "../storage";

const createSubscriptionInput = z.object({
  offerType: z.enum(["subscription", "advertising"] as const),
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  city: z.string().min(2),
  company: z.string().optional(),
  paymentMethod: z.enum(["cash", "transfer"] as const),
  offerDetails: z.string(), // JSON string
  totalAmount: z.number().int().positive(),
});

function generateReference(): string {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const random = nanoid(6).toUpperCase().replace(/[^A-Z0-9]/g, "X").slice(0, 6);
  return `SPM${year}${month}${day}${random}`;
}

export const subscriptionRouter = router({
  create: publicProcedure
    .input(createSubscriptionInput)
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Base de données indisponible");

      const reference = generateReference();

      // 1. Save to DB
      await db.insert(subscriptions).values({
        reference,
        offerType: input.offerType,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        city: input.city,
        company: input.company ?? null,
        paymentMethod: input.paymentMethod,
        offerDetails: input.offerDetails,
        totalAmount: input.totalAmount,
        status: "pending",
      });

      // 2. Generate PDF receipt
      let receiptUrl: string | null = null;
      try {
        const offerDetails = JSON.parse(input.offerDetails);
        const pdfBuffer = await generateReceiptPDF({
          reference,
          firstName: input.firstName,
          lastName: input.lastName,
          email: input.email,
          phone: input.phone,
          city: input.city,
          company: input.company,
          offerType: input.offerType,
          offerLabel: offerDetails.label ?? "Offre SOPECAM",
          offerDetails: offerDetails.details ?? "",
          totalAmount: input.totalAmount,
          paymentMethod: input.paymentMethod,
          createdAt: new Date(),
        });

        const { url } = await storagePut(
          `receipts/${reference}.pdf`,
          pdfBuffer,
          "application/pdf"
        );
        receiptUrl = url;

        // Update DB with receipt URL
        const { eq } = await import("drizzle-orm");
        await db
          .update(subscriptions)
          .set({ receiptUrl })
          .where(eq(subscriptions.reference, reference));
      } catch (err) {
        console.error("[PDF] Failed to generate receipt:", err);
      }

      // 3. Send confirmation email
      try {
        await sendConfirmationEmail({
          to: input.email,
          firstName: input.firstName,
          lastName: input.lastName,
          reference,
          offerType: input.offerType,
          offerLabel: (() => {
            try { return JSON.parse(input.offerDetails).label ?? "Offre SOPECAM"; } catch { return "Offre SOPECAM"; }
          })(),
          offerDetails: (() => {
            try { return JSON.parse(input.offerDetails).details ?? ""; } catch { return ""; }
          })(),
          totalAmount: input.totalAmount,
          paymentMethod: input.paymentMethod,
          receiptUrl: receiptUrl ?? undefined,
        });
      } catch (err) {
        console.error("[Email] Failed to send confirmation:", err);
      }

      // 4. Notify owner
      try {
        const offerLabel = (() => {
          try { return JSON.parse(input.offerDetails).label ?? "Offre SOPECAM"; } catch { return "Offre SOPECAM"; }
        })();
        await notifyOwner({
          title: `Nouvelle souscription SOPECAM — ${reference}`,
          content: `**${input.firstName} ${input.lastName}** (${input.email}) a souscrit à l'offre **${offerLabel}** pour un montant de **${input.totalAmount.toLocaleString("fr-FR")} FCFA**.\n\nMode de paiement : ${input.paymentMethod === "cash" ? "Espèces" : "Virement bancaire"}\nVille : ${input.city}${input.company ? `\nEntreprise : ${input.company}` : ""}`,
        });
      } catch (err) {
        console.error("[Notify] Failed to notify owner:", err);
      }

      return { reference, receiptUrl };
    }),
});
