"use client";

import type { Invoice } from "@/lib/data";

type ReceiptOptions = {
    invoice: Invoice;
    subscriberName: string;
    platformName?: string;
};

const RECEIPT_WIDTH = 1400;
const RECEIPT_HEIGHT = 1900;

function formatReceiptFilename(invoice: Invoice) {
    const token = (invoice.reference || invoice.id || "recu")
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-");
    return `${token}-recu.png`;
}

function drawRoundedRect(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + width - radius, y);
    context.quadraticCurveTo(x + width, y, x + width, y + radius);
    context.lineTo(x + width, y + height - radius);
    context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    context.lineTo(x + radius, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - radius);
    context.lineTo(x, y + radius);
    context.quadraticCurveTo(x, y, x + radius, y);
    context.closePath();
}

function drawWrappedText(params: {
    context: CanvasRenderingContext2D;
    text: string;
    x: number;
    y: number;
    maxWidth: number;
    lineHeight: number;
    color: string;
    font: string;
}) {
    const { context, text, x, y, maxWidth, lineHeight, color, font } = params;
    context.fillStyle = color;
    context.font = font;

    const words = text.split(/\s+/).filter(Boolean);
    let line = "";
    let offsetY = y;

    for (const word of words) {
        const nextLine = line ? `${line} ${word}` : word;
        if (context.measureText(nextLine).width > maxWidth && line) {
            context.fillText(line, x, offsetY);
            line = word;
            offsetY += lineHeight;
        } else {
            line = nextLine;
        }
    }

    if (line) {
        context.fillText(line, x, offsetY);
    }

    return offsetY;
}

function drawDetailRow(params: {
    context: CanvasRenderingContext2D;
    label: string;
    value: string;
    x: number;
    y: number;
    width: number;
}) {
    const { context, label, value, x, y, width } = params;

    context.fillStyle = "#6b7280";
    context.font = "600 28px Arial";
    context.fillText(label.toUpperCase(), x, y);

    drawWrappedText({
        context,
        text: value || "-",
        x,
        y: y + 54,
        maxWidth: width,
        lineHeight: 42,
        color: "#111827",
        font: "700 34px Arial",
    });
}

export function downloadInvoiceReceipt(options: ReceiptOptions) {
    if (typeof document === "undefined") {
        return;
    }

    const { invoice, subscriberName, platformName = "Cameroon Tribune" } = options;
    const canvas = document.createElement("canvas");
    canvas.width = RECEIPT_WIDTH;
    canvas.height = RECEIPT_HEIGHT;

    const context = canvas.getContext("2d");
    if (!context) {
        throw new Error("Impossible de generer le recu.");
    }

    const gradient = context.createLinearGradient(0, 0, 0, RECEIPT_HEIGHT);
    gradient.addColorStop(0, "#f5f1e8");
    gradient.addColorStop(1, "#ffffff");
    context.fillStyle = gradient;
    context.fillRect(0, 0, RECEIPT_WIDTH, RECEIPT_HEIGHT);

    context.fillStyle = "#0d3f2d";
    drawRoundedRect(context, 60, 60, RECEIPT_WIDTH - 120, 300, 40);
    context.fill();

    context.fillStyle = "#d9b251";
    context.font = "700 34px Arial";
    context.fillText("RECU D'ABONNEMENT", 110, 145);

    context.fillStyle = "#ffffff";
    context.font = "700 76px Arial";
    context.fillText(platformName.toUpperCase(), 110, 235);

    context.fillStyle = "rgba(255,255,255,0.78)";
    context.font = "500 30px Arial";
    context.fillText("Document genere automatiquement depuis l'espace abonnement", 110, 295);

    context.fillStyle = invoice.status === "Payée" ? "#e6f8ee" : "#fff4db";
    drawRoundedRect(context, 980, 105, 260, 82, 24);
    context.fill();
    context.fillStyle = invoice.status === "Payée" ? "#18794e" : "#9a6700";
    context.font = "700 30px Arial";
    context.fillText(invoice.status, 1045, 157);

    context.fillStyle = "#ffffff";
    drawRoundedRect(context, 80, 410, RECEIPT_WIDTH - 160, 620, 36);
    context.fill();
    context.strokeStyle = "#d1d5db";
    context.lineWidth = 2;
    context.stroke();

    drawDetailRow({
        context,
        label: "Reference",
        value: invoice.reference || invoice.id,
        x: 130,
        y: 500,
        width: 460,
    });
    drawDetailRow({
        context,
        label: "Abonne",
        value: subscriberName,
        x: 720,
        y: 500,
        width: 500,
    });
    drawDetailRow({
        context,
        label: "Date",
        value: invoice.date,
        x: 130,
        y: 690,
        width: 460,
    });
    drawDetailRow({
        context,
        label: "Periode",
        value: invoice.period,
        x: 720,
        y: 690,
        width: 500,
    });
    drawDetailRow({
        context,
        label: "Montant",
        value: invoice.amount,
        x: 130,
        y: 880,
        width: 460,
    });
    drawDetailRow({
        context,
        label: "Type de document",
        value: invoice.status === "Payée" ? "Recu de paiement" : "Facture en attente",
        x: 720,
        y: 880,
        width: 500,
    });

    context.fillStyle = "#ffffff";
    drawRoundedRect(context, 80, 1090, RECEIPT_WIDTH - 160, 500, 36);
    context.fill();
    context.strokeStyle = "#d1d5db";
    context.stroke();

    context.fillStyle = "#111827";
    context.font = "700 40px Arial";
    context.fillText("Notes", 130, 1170);

    drawWrappedText({
        context,
        text:
            invoice.status === "Payée"
                ? "Ce recu confirme l'enregistrement du paiement et l'activation de l'abonnement selon la periode indiquee."
                : "Cette facture a ete emise automatiquement. L'acces reste conditionne par la validation du paiement.",
        x: 130,
        y: 1245,
        maxWidth: RECEIPT_WIDTH - 260,
        lineHeight: 52,
        color: "#374151",
        font: "500 32px Arial",
    });

    context.fillStyle = "#0d3f2d";
    drawRoundedRect(context, 80, 1645, RECEIPT_WIDTH - 160, 165, 32);
    context.fill();

    context.fillStyle = "#f9fafb";
    context.font = "600 28px Arial";
    context.fillText("Cameroon Tribune", 130, 1725);
    context.fillText("Administration des abonnements", 130, 1768);
    context.fillText("Document telechargeable depuis l'espace personnel abonne", 130, 1811);

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = formatReceiptFilename(invoice);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
