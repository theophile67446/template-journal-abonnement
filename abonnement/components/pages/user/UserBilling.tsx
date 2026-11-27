"use client";

import { motion } from "framer-motion";
import { CreditCard, Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useApp } from "@/contexts/AppContext";
import { downloadInvoicePDF } from "@/lib/invoice-pdf";

export default function UserBilling() {
  const { currentInvoices, currentSubscriber, settings, subscriptions, offers, organizations } =
    useApp();

  function handleDownload(invoiceId: string) {
    const invoice = currentInvoices.find((entry) => entry.id === invoiceId);
    if (!invoice) {
      return;
    }

    const subscription = subscriptions.find((s) => s.id === invoice.subscriptionId) ?? null;
    const offer = subscription
      ? offers.find((o) => String(o.id) === String(subscription.offerId)) ?? null
      : null;

    downloadInvoicePDF({
      invoice,
      subscriber: currentSubscriber ?? null,
      subscription,
      offer,
      platform: {
        name: settings.platformName || "Cameroon Tribune",
        contactEmail: settings.contactEmail,
        phone: settings.phone,
        address: settings.address,
      },
      organizations,
    });
    toast.success(`La facture ${invoice.reference || invoice.id} a été téléchargée.`);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-border/60">
          <CardContent className="p-0">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
                <FileText className="h-5 w-5 text-ct-green" />
                Historique des factures
              </h3>
            </div>
            <div className="divide-y divide-border">
              {currentInvoices.map((invoice) => (
                <div key={invoice.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:gap-4 sm:px-6 sm:py-4">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ct-green/5 sm:h-10 sm:w-10">
                      <CreditCard className="h-4 w-4 text-ct-green sm:h-5 sm:w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-foreground">{invoice.id}</div>
                      <div className="text-xs text-muted-foreground">
                        {invoice.period} • {invoice.date}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pl-12 sm:ml-auto sm:shrink-0 sm:pl-0">
                    <div className="text-right">
                      <div className="text-sm font-bold text-foreground">{invoice.amount}</div>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        {invoice.status}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="shrink-0 text-ct-green"
                      onClick={() => handleDownload(invoice.id)}
                      title={invoice.status === "Payée" ? "Telecharger le recu" : "Telecharger la facture"}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
              {currentInvoices.length === 0 && (
                <div className="px-6 py-10 text-center text-sm text-muted-foreground">
                  Aucune facture n'est encore disponible pour ce compte.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
