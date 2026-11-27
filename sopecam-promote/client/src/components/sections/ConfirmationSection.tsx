import { CheckCircle, Download, Mail, Banknote, Building, RefreshCw, Phone, MapPin } from "lucide-react";
import { formatFCFA } from "@shared/offerData";
import type { ConfirmationData } from "@/pages/Home";

interface ConfirmationSectionProps {
  data: ConfirmationData;
  onRestart: () => void;
}

export default function ConfirmationSection({ data, onRestart }: ConfirmationSectionProps) {
  const { reference, offerSelection, subscriberInfo, receiptUrl } = data;

  return (
    <section className="min-h-screen py-16 bg-gray-50">
      <div className="container">
        <div className="max-w-xl mx-auto">
          {/* Success header */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-700" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">
              Souscription enregistrée !
            </h1>
            <p className="text-gray-500 text-sm max-w-sm mx-auto">
              Votre demande a bien été reçue. Un email de confirmation vous a été envoyé à{" "}
              <strong className="text-gray-700">{subscriberInfo.email}</strong>.
            </p>
          </div>

          {/* Reference */}
          <div className="bg-green-700 rounded-2xl p-5 text-white text-center mb-6">
            <div className="text-green-200 text-xs font-bold uppercase tracking-widest mb-1">Numéro de référence</div>
            <div className="text-3xl font-black tracking-widest">{reference}</div>
            <div className="text-green-200 text-xs mt-1">Conservez ce numéro pour vos échanges avec la SOPECAM</div>
          </div>

          {/* Order summary */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-5">
            <h3 className="font-bold text-gray-800 mb-4 text-sm uppercase tracking-wider">Récapitulatif de commande</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-start text-sm">
                <span className="text-gray-500">Offre</span>
                <span className="font-semibold text-gray-800 text-right max-w-[60%]">{offerSelection.label}</span>
              </div>
              <div className="flex justify-between items-start text-sm">
                <span className="text-gray-500">Détails</span>
                <span className="font-semibold text-gray-800 text-right max-w-[60%]">{offerSelection.details}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Souscripteur</span>
                <span className="font-semibold text-gray-800">{subscriberInfo.firstName} {subscriberInfo.lastName}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Mode de paiement</span>
                <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                  {subscriberInfo.paymentMethod === "cash" ? (
                    <><Banknote className="w-3.5 h-3.5 text-green-700" />Espèces</>
                  ) : (
                    <><Building className="w-3.5 h-3.5 text-green-700" />Virement</>
                  )}
                </span>
              </div>
              <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
                <span className="font-bold text-gray-700">Montant total (HT)</span>
                <span className="text-xl font-black text-green-800">{formatFCFA(offerSelection.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Payment instructions */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-5">
            <h3 className="font-bold text-gray-800 mb-4 text-sm uppercase tracking-wider flex items-center gap-2">
              {subscriberInfo.paymentMethod === "cash" ? (
                <><Banknote className="w-4 h-4 text-green-700" />Instructions — Paiement en espèces</>
              ) : (
                <><Building className="w-4 h-4 text-green-700" />Instructions — Virement bancaire</>
              )}
            </h3>

            {subscriberInfo.paymentMethod === "cash" ? (
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-xl">
                  <div className="w-6 h-6 bg-green-700 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">1</span>
                  </div>
                  <p className="text-sm text-gray-700">Présentez-vous au siège de la SOPECAM muni de votre numéro de référence <strong>{reference}</strong>.</p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-xl">
                  <div className="w-6 h-6 bg-green-700 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">2</span>
                  </div>
                  <p className="text-sm text-gray-700">Effectuez le règlement en espèces du montant de <strong>{formatFCFA(offerSelection.totalAmount)}</strong> à la caisse.</p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-xl">
                  <div className="w-6 h-6 bg-green-700 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">3</span>
                  </div>
                  <p className="text-sm text-gray-700">Conservez votre reçu de paiement. Votre accès sera activé sous 24 heures ouvrées.</p>
                </div>
                <div className="flex items-center gap-2 mt-3 p-3 bg-gray-50 rounded-xl">
                  <MapPin className="w-4 h-4 text-gray-500 flex-shrink-0" />
                  <div className="text-xs text-gray-600">
                    <strong>SOPECAM</strong> — 1218 Yaoundé, Cameroun
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-xl">
                  <div className="w-6 h-6 bg-green-700 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">1</span>
                  </div>
                  <p className="text-sm text-gray-700">Les coordonnées bancaires de la SOPECAM vous ont été envoyées par email à <strong>{subscriberInfo.email}</strong>.</p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-xl">
                  <div className="w-6 h-6 bg-green-700 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">2</span>
                  </div>
                  <p className="text-sm text-gray-700">Effectuez le virement du montant exact de <strong>{formatFCFA(offerSelection.totalAmount)}</strong> en indiquant la référence <strong>{reference}</strong> dans le libellé.</p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-xl">
                  <div className="w-6 h-6 bg-green-700 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">3</span>
                  </div>
                  <p className="text-sm text-gray-700">Envoyez le justificatif de virement à <strong>serviceclient@sopecam.cm</strong>. Votre accès sera activé sous 48 heures ouvrées.</p>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="space-y-3 mb-6">
            {receiptUrl && (
              <a
                href={receiptUrl}
                download={`recu-sopecam-${reference}.pdf`}
                className="w-full flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white font-bold text-sm py-3.5 rounded-xl transition-all active:scale-[0.97] shadow-md"
              >
                <Download className="w-4 h-4" />
                Télécharger mon reçu PDF
              </a>
            )}
            <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-xl">
              <Mail className="w-4 h-4 text-blue-600 flex-shrink-0" />
              <p className="text-xs text-blue-700">
                Un email de confirmation avec votre reçu en pièce jointe a été envoyé à <strong>{subscriberInfo.email}</strong>.
              </p>
            </div>
          </div>

          {/* Contact */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 mb-6">
            <h3 className="font-bold text-gray-700 text-sm mb-3">Besoin d'aide ?</h3>
            <div className="space-y-2">
              <a href="tel:+237699525203" className="flex items-center gap-2 text-sm text-gray-600 hover:text-green-700 transition-colors">
                <Phone className="w-4 h-4 text-green-700" />
                +237 6 99 52 52 03
              </a>
              <a href="mailto:serviceclient@sopecam.cm" className="flex items-center gap-2 text-sm text-gray-600 hover:text-green-700 transition-colors">
                <Mail className="w-4 h-4 text-green-700" />
                serviceclient@sopecam.cm
              </a>
            </div>
          </div>

          <button
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 border border-gray-200 text-gray-600 font-medium text-sm py-3 rounded-xl hover:bg-gray-50 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            Nouvelle souscription
          </button>
        </div>
      </div>
    </section>
  );
}
