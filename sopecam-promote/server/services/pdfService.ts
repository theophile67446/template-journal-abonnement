import { jsPDF } from "jspdf";

export interface ReceiptData {
  reference: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  company?: string | null;
  offerType: "subscription" | "advertising";
  offerLabel: string;
  offerDetails: string;
  totalAmount: number;
  paymentMethod: "cash" | "transfer";
  createdAt: Date;
}

function formatFCFA(amount: number): string {
  return new Intl.NumberFormat("fr-FR").format(amount) + " FCFA";
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export async function generateReceiptPDF(data: ReceiptData): Promise<Buffer> {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const pageW = doc.internal.pageSize.getWidth();
  const margin = 20;
  let y = 0;

  // ── Header background ──
  doc.setFillColor(27, 94, 32); // dark green
  doc.rect(0, 0, pageW, 50, "F");

  // ── SOPECAM title ──
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("SOPECAM", margin, 20);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Société de Presse et d'Éditions du Cameroun", margin, 28);
  doc.text("Cameroon Tribune · CBT · Cameroon Insider · Nyanga · WSL", margin, 34);

  // ── Receipt title ──
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("REÇU DE SOUSCRIPTION", pageW - margin, 20, { align: "right" });
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(`Réf : ${data.reference}`, pageW - margin, 28, { align: "right" });
  doc.text(formatDate(data.createdAt), pageW - margin, 34, { align: "right" });

  // ── Yellow accent bar ──
  doc.setFillColor(251, 192, 45);
  doc.rect(0, 50, pageW, 4, "F");

  y = 70;

  // ── Subscriber info ──
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("INFORMATIONS DU SOUSCRIPTEUR", margin, y);

  y += 8;
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  const infoRows: [string, string][] = [
    ["Nom complet", `${data.firstName} ${data.lastName}`],
    ["Email", data.email],
    ["Téléphone", data.phone],
    ["Ville", data.city],
  ];
  if (data.company) infoRows.push(["Entreprise", data.company]);

  doc.setFontSize(10);
  for (const [label, value] of infoRows) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(100, 100, 100);
    doc.text(label, margin, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 30, 30);
    doc.text(value, margin + 55, y);
    y += 7;
  }

  y += 8;

  // ── Offer details ──
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text("DÉTAILS DE L'OFFRE", margin, y);

  y += 8;
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  const offerRows: [string, string][] = [
    ["Type d'offre", data.offerType === "subscription" ? "Abonnement numérique" : "Publicité digitale"],
    ["Offre", data.offerLabel],
    ["Détails", data.offerDetails],
    ["Mode de paiement", data.paymentMethod === "cash" ? "Paiement en espèces" : "Virement bancaire"],
  ];

  doc.setFontSize(10);
  for (const [label, value] of offerRows) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(100, 100, 100);
    doc.text(label, margin, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(30, 30, 30);
    const lines = doc.splitTextToSize(value, pageW - margin - 55 - margin);
    doc.text(lines, margin + 55, y);
    y += Math.max(7, lines.length * 6);
  }

  y += 8;

  // ── Total amount box ──
  doc.setFillColor(232, 245, 233);
  doc.setDrawColor(27, 94, 32);
  doc.roundedRect(margin, y, pageW - 2 * margin, 22, 3, 3, "FD");

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(27, 94, 32);
  doc.text("MONTANT TOTAL (HT)", margin + 8, y + 9);

  doc.setFontSize(16);
  doc.text(formatFCFA(data.totalAmount), pageW - margin - 8, y + 14, { align: "right" });

  y += 32;

  // ── Payment instructions ──
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text("INSTRUCTIONS DE PAIEMENT", margin, y);
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(60, 60, 60);

  if (data.paymentMethod === "cash") {
    const instructions = [
      "1. Présentez-vous au siège de la SOPECAM muni de ce reçu.",
      "2. Effectuez le règlement en espèces à la caisse.",
      "3. Conservez votre reçu de paiement. Votre accès sera activé sous 24h ouvrées.",
      "   Adresse : 1218 Yaoundé, Cameroun",
    ];
    for (const line of instructions) {
      doc.text(line, margin, y);
      y += 6;
    }
  } else {
    const instructions = [
      "1. Les coordonnées bancaires de la SOPECAM vous ont été envoyées par email.",
      `2. Effectuez le virement du montant exact en indiquant la référence ${data.reference}.`,
      "3. Envoyez le justificatif à serviceclient@sopecam.cm.",
      "   Activation sous 48 heures ouvrées après réception du virement.",
    ];
    for (const line of instructions) {
      const lines = doc.splitTextToSize(line, pageW - 2 * margin);
      doc.text(lines, margin, y);
      y += lines.length * 6;
    }
  }

  y += 10;

  // ── Status badge ──
  doc.setFillColor(255, 243, 205);
  doc.setDrawColor(251, 192, 45);
  doc.roundedRect(margin, y, pageW - 2 * margin, 14, 2, 2, "FD");
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(130, 90, 0);
  doc.text("STATUT : EN ATTENTE DE PAIEMENT", pageW / 2, y + 9, { align: "center" });

  // ── Footer ──
  const footerY = doc.internal.pageSize.getHeight() - 20;
  doc.setFillColor(27, 94, 32);
  doc.rect(0, footerY - 5, pageW, 25, "F");

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(200, 230, 200);
  doc.text("SOPECAM — www.sopecam.cm — serviceclient@sopecam.cm — +237 6 99 52 52 03", pageW / 2, footerY + 5, { align: "center" });
  doc.text(`Document généré automatiquement — Réf. ${data.reference}`, pageW / 2, footerY + 11, { align: "center" });

  const arrayBuffer = doc.output("arraybuffer");
  return Buffer.from(arrayBuffer);
}
