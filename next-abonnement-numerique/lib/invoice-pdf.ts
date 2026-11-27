"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Invoice, Subscriber, Subscription, SubscriptionOffer } from "@/lib/data";
import { resolveSubscriberCompanyDisplay } from "@/lib/organization";

type PlatformInfo = {
  name: string;
  contactEmail?: string;
  phone?: string;
  address?: string;
};

type InvoicePDFOptions = {
  invoice: Invoice;
  subscriber?: Subscriber | null;
  subscription?: Subscription | null;
  offer?: SubscriptionOffer | null;
  platform: PlatformInfo;
  organizations?: Array<{ id: string; name: string }>;
  /** download | open | datauri */
  output?: "download" | "open" | "datauri";
};

const COLORS = {
  primary: [15, 77, 52] as [number, number, number],
  text: [33, 37, 41] as [number, number, number],
  muted: [108, 117, 125] as [number, number, number],
  border: [220, 222, 226] as [number, number, number],
  greenBg: [232, 245, 233] as [number, number, number],
  greenText: [27, 94, 32] as [number, number, number],
  amberBg: [255, 248, 225] as [number, number, number],
  amberText: [154, 103, 0] as [number, number, number],
  surface: [248, 249, 250] as [number, number, number],
};

function safeFilename(invoice: Invoice) {
  const token = (invoice.reference || invoice.id || "facture")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${token || "facture"}.pdf`;
}

function parseAmountToNumber(amount: string | number | undefined): number | null {
  if (amount === undefined || amount === null || amount === "") return null;
  if (typeof amount === "number") return amount;
  const cleaned = String(amount)
    .replace(/[^\d,.\-]/g, "")
    .replace(/\s+/g, "")
    .replace(",", ".");
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function formatMoney(amount: string | number | undefined): string {
  const n = parseAmountToNumber(amount);
  if (n === null) return String(amount ?? "-");
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(n)} FCFA`;
}

/**
 * Generate a Google-style professional invoice PDF.
 * Layout: clean A4, header brand bar, two-column billing details,
 * single-line item table with subtotal/total, footer notes.
 */
export function downloadInvoicePDF(options: InvoicePDFOptions): jsPDF {
  const {
    invoice,
    subscriber,
    subscription,
    offer,
    platform,
    organizations = [],
    output = "download",
  } = options;

  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;

  // ── Header band ─────────────────────────────────────────────────────────
  doc.setFillColor(...COLORS.primary);
  doc.rect(0, 0, pageWidth, 92, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(platform.name.toUpperCase(), margin, 44);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(217, 178, 81); // ct-gold
  doc.text("PLATEFORME D'ABONNEMENT NUMÉRIQUE", margin, 62);

  // Right side: FACTURE label
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  const isPaid = invoice.status === "Payée";
  const docLabel = isPaid ? "REÇU" : "FACTURE";
  const docLabelW = doc.getTextWidth(docLabel);
  doc.text(docLabel, pageWidth - margin - docLabelW, 50);

  // ── Document meta ───────────────────────────────────────────────────────
  let cursorY = 130;

  // Reference + date row
  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("RÉFÉRENCE", margin, cursorY);
  doc.text("DATE D'ÉMISSION", margin + 180, cursorY);
  doc.text("PÉRIODE", margin + 360, cursorY);

  doc.setTextColor(...COLORS.text);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(invoice.reference || invoice.id, margin, cursorY + 16);
  doc.text(invoice.date || "-", margin + 180, cursorY + 16);
  const periodText = invoice.period || "-";
  const periodLines = doc.splitTextToSize(periodText, 180);
  doc.text(periodLines, margin + 360, cursorY + 16);

  cursorY += 50;

  // Status pill
  const statusBg = isPaid ? COLORS.greenBg : COLORS.amberBg;
  const statusFg = isPaid ? COLORS.greenText : COLORS.amberText;
  const statusLabel = isPaid ? "PAYÉE" : "EN ATTENTE";
  const statusW = doc.getTextWidth(statusLabel) + 24;
  doc.setFillColor(...statusBg);
  doc.roundedRect(margin, cursorY, statusW, 22, 11, 11, "F");
  doc.setTextColor(...statusFg);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(statusLabel, margin + 12, cursorY + 14);

  cursorY += 50;

  // ── Billing parties (From / To) ─────────────────────────────────────────
  const colW = (contentWidth - 24) / 2;

  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("ÉMETTEUR", margin, cursorY);
  doc.text("FACTURÉ À", margin + colW + 24, cursorY);

  doc.setTextColor(...COLORS.text);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(platform.name, margin, cursorY + 18);
  const invoiceOrg = invoice.organizationId
    ? organizations.find((entry) => entry.id === invoice.organizationId)
    : undefined;
  const billedToName =
    invoiceOrg?.name ??
    subscriber?.name ??
    invoice.subscriberId ??
    "-";
  doc.text(billedToName, margin + colW + 24, cursorY + 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.muted);

  const issuerLines: string[] = [];
  if (platform.address) issuerLines.push(platform.address);
  if (platform.phone) issuerLines.push(`Tél : ${platform.phone}`);
  if (platform.contactEmail) issuerLines.push(platform.contactEmail);

  const customerLines: string[] = [];
  if (subscriber?.email) customerLines.push(subscriber.email);
  if (subscriber?.phone) customerLines.push(`Tél : ${subscriber.phone}`);
  if (invoiceOrg) {
    customerLines.push("Facturation organisation");
  } else {
    const companyDisplay = subscriber
      ? resolveSubscriberCompanyDisplay(subscriber, organizations)
      : "";
    if (companyDisplay) customerLines.push(companyDisplay);
  }
  if (subscriber?.category) customerLines.push(`Catégorie : ${subscriber.category}`);

  let lineY = cursorY + 36;
  for (const line of issuerLines) {
    doc.text(line, margin, lineY);
    lineY += 14;
  }

  let lineY2 = cursorY + 36;
  for (const line of customerLines) {
    doc.text(line, margin + colW + 24, lineY2);
    lineY2 += 14;
  }

  cursorY = Math.max(lineY, lineY2) + 24;

  // ── Items table ─────────────────────────────────────────────────────────
  const description = offer?.name
    ? `Abonnement ${offer.name}`
    : subscription?.offer
      ? `Abonnement ${subscription.offer}`
      : "Abonnement Cameroon Tribune";

  const period = invoice.period || "-";
  const amountStr = formatMoney(invoice.amount || subscription?.amount || offer?.price);

  autoTable(doc, {
    startY: cursorY,
    head: [["Description", "Période", "Quantité", "Montant"]],
    body: [[description, period, "1", amountStr]],
    theme: "plain",
    margin: { left: margin, right: margin },
    headStyles: {
      fillColor: COLORS.surface,
      textColor: COLORS.muted,
      fontStyle: "bold",
      fontSize: 9,
      cellPadding: { top: 10, bottom: 10, left: 12, right: 12 },
      lineWidth: 0,
    },
    bodyStyles: {
      textColor: COLORS.text,
      fontSize: 10.5,
      cellPadding: { top: 14, bottom: 14, left: 12, right: 12 },
      lineColor: COLORS.border,
      lineWidth: { bottom: 0.5, top: 0, left: 0, right: 0 },
    },
    columnStyles: {
      0: { cellWidth: contentWidth * 0.46 },
      1: { cellWidth: contentWidth * 0.26 },
      2: { cellWidth: contentWidth * 0.1, halign: "center" },
      3: { cellWidth: contentWidth * 0.18, halign: "right", fontStyle: "bold" },
    },
    didDrawPage: () => {
      // we don't repeat header – single page expected
    },
  });

  // @ts-expect-error - autoTable attaches lastAutoTable
  cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 18;

  // ── Totals ──────────────────────────────────────────────────────────────
  const totalsX = margin + contentWidth - 220;
  const totalsW = 220;
  const amountNum = parseAmountToNumber(invoice.amount || subscription?.amount || offer?.price) ?? 0;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...COLORS.muted);
  doc.text("Sous-total", totalsX, cursorY);
  doc.setTextColor(...COLORS.text);
  doc.text(formatMoney(amountNum), totalsX + totalsW, cursorY, { align: "right" });

  cursorY += 18;
  doc.setTextColor(...COLORS.muted);
  doc.text("TVA", totalsX, cursorY);
  doc.setTextColor(...COLORS.text);
  doc.text("Incluse", totalsX + totalsW, cursorY, { align: "right" });

  cursorY += 14;
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.5);
  doc.line(totalsX, cursorY, totalsX + totalsW, cursorY);

  cursorY += 20;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...COLORS.text);
  doc.text("Total", totalsX, cursorY);
  doc.setTextColor(...COLORS.primary);
  doc.text(formatMoney(amountNum), totalsX + totalsW, cursorY, { align: "right" });

  cursorY += 40;

  // ── Notes ───────────────────────────────────────────────────────────────
  doc.setFillColor(...COLORS.surface);
  const notesH = 70;
  doc.roundedRect(margin, cursorY, contentWidth, notesH, 6, 6, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.text("NOTES", margin + 16, cursorY + 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.text);
  const noteText = isPaid
    ? "Ce document confirme l'enregistrement du paiement et l'activation de l'abonnement pour la période indiquée. Conservez-le précieusement."
    : "Cette facture a été émise automatiquement. L'accès reste conditionné par la validation du paiement.";
  const noteLines = doc.splitTextToSize(noteText, contentWidth - 32);
  doc.text(noteLines, margin + 16, cursorY + 36);

  // ── Footer ──────────────────────────────────────────────────────────────
  const footerY = pageHeight - 36;
  doc.setDrawColor(...COLORS.border);
  doc.line(margin, footerY - 18, pageWidth - margin, footerY - 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...COLORS.muted);
  const footerLeft = `${platform.name} · Document généré le ${new Date().toLocaleDateString("fr-FR")}`;
  doc.text(footerLeft, margin, footerY);

  const footerRight = `Page 1 / 1`;
  const fwR = doc.getTextWidth(footerRight);
  doc.text(footerRight, pageWidth - margin - fwR, footerY);

  // ── Output ──────────────────────────────────────────────────────────────
  if (output === "open") {
    window.open(doc.output("bloburl"), "_blank");
  } else if (output === "datauri") {
    // no-op: caller can use returned doc
  } else {
    doc.save(safeFilename(invoice));
  }

  return doc;
}
