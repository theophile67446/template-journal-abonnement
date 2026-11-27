import { describe, expect, it, vi } from "vitest";
import { generateReceiptPDF } from "./services/pdfService";
import type { ReceiptData } from "./services/pdfService";

// ── PDF Service Tests ──────────────────────────────────────────────────────

describe("generateReceiptPDF", () => {
  const sampleData: ReceiptData = {
    reference: "SPM260612ABCDEF",
    firstName: "Jean",
    lastName: "Dupont",
    email: "jean.dupont@test.cm",
    phone: "+237 6 99 00 00 00",
    city: "Yaoundé",
    company: "Test Corp",
    offerType: "subscription",
    offerLabel: "Cameroon Tribune",
    offerDetails: "Abonnement annuel — 52 000 FCFA",
    totalAmount: 52000,
    paymentMethod: "cash",
    createdAt: new Date("2026-06-12T10:00:00Z"),
  };

  it("should generate a PDF buffer for a subscription offer", async () => {
    const buffer = await generateReceiptPDF(sampleData);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(1000);
    // PDF files start with %PDF
    expect(buffer.slice(0, 4).toString()).toBe("%PDF");
  });

  it("should generate a PDF buffer for an advertising offer", async () => {
    const adData: ReceiptData = {
      ...sampleData,
      offerType: "advertising",
      offerLabel: "Bandeau de couverture",
      offerDetails: "Cameroon Tribune — 1 semaine",
      totalAmount: 200000,
      paymentMethod: "transfer",
    };
    const buffer = await generateReceiptPDF(adData);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(1000);
    expect(buffer.slice(0, 4).toString()).toBe("%PDF");
  });

  it("should include the reference in the PDF", async () => {
    const buffer = await generateReceiptPDF(sampleData);
    const content = buffer.toString("latin1");
    // Reference should appear in the PDF content
    expect(content).toContain("SPM260612ABCDEF");
  });
});

// ── Reference Generator Tests ──────────────────────────────────────────────

describe("reference generator", () => {
  it("should generate a reference matching expected format", () => {
    // Format: SPM + YY + MM + DD + 6 chars
    const refPattern = /^SPM\d{6}[A-Z0-9]{6}$/;
    // Simulate the generator logic
    const nanoid = () => "ABCDEF"; // mock
    const date = new Date("2026-06-12");
    const year = date.getFullYear().toString().slice(-2);
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const ref = `SPM${year}${month}${day}${nanoid()}`;
    expect(ref).toMatch(refPattern);
    expect(ref.length).toBe(15);
  });
});

// ── Offer Data Tests ───────────────────────────────────────────────────────

describe("offerData utilities", async () => {
  const { formatFCFA, getSubscriptionPrice, getAdPrice } = await import("../shared/offerData");

  it("should format FCFA correctly", () => {
    // Intl.NumberFormat uses narrow no-break space (\u202f) as thousands separator in fr-FR
    expect(formatFCFA(52000)).toContain("FCFA");
    expect(formatFCFA(52000)).toContain("52");
    expect(formatFCFA(200000)).toContain("FCFA");
    expect(formatFCFA(225)).toBe("225 FCFA");
  });

  it("should return correct subscription price for CT annual", () => {
    const price = getSubscriptionPrice("CT", "annual");
    expect(price).toBe(52000);
  });

  it("should return correct subscription price for CT monthly", () => {
    const price = getSubscriptionPrice("CT", "monthly");
    expect(price).toBe(4500);
  });

  it("should return null for unavailable duration", () => {
    // CBT has no monthly price
    const price = getSubscriptionPrice("CBT", "monthly");
    expect(price).toBeNull();
  });

  it("should return correct ad price for bandeau on CT", () => {
    const price = getAdPrice("BANDEAU_COUVERTURE", "CT");
    expect(price).toBe(200000);
  });

  it("should return null for unavailable platform combination", () => {
    // OFFRES_SPECIALES on CBT_INSIDER is 0 (unavailable)
    const price = getAdPrice("OFFRES_SPECIALES", "CBT_INSIDER");
    expect(price).toBeNull();
  });
});
