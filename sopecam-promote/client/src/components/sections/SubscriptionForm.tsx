import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronLeft, ChevronRight, User, FileText, CheckCircle, Loader2, Banknote, Building } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { formatFCFA } from "@shared/offerData";
import type { OfferSelection, SubscriberInfo, ConfirmationData } from "@/pages/Home";
import { toast } from "sonner";

interface SubscriptionFormProps {
  offer: OfferSelection;
  onSubmitted: (data: ConfirmationData) => void;
  onBack: () => void;
}

const personalSchema = z.object({
  firstName: z.string().min(2, "Le prénom doit comporter au moins 2 caractères"),
  lastName: z.string().min(2, "Le nom doit comporter au moins 2 caractères"),
  email: z.string().email("Adresse email invalide"),
  phone: z.string().min(8, "Numéro de téléphone invalide").max(20),
  city: z.string().min(2, "Veuillez indiquer votre ville"),
  company: z.string().optional(),
});

const paymentSchema = z.object({
  paymentMethod: z.enum(["cash", "transfer"] as const, { error: "Choisissez un mode de paiement" }),
});

type PersonalData = z.infer<typeof personalSchema>;
type PaymentData = z.infer<typeof paymentSchema>;

type Step = 1 | 2 | 3;

const STEPS = [
  { id: 1, label: "Informations", icon: User },
  { id: 2, label: "Paiement", icon: Banknote },
  { id: 3, label: "Récapitulatif", icon: CheckCircle },
];

export default function SubscriptionForm({ offer, onSubmitted, onBack }: SubscriptionFormProps) {
  const [step, setStep] = useState<Step>(1);
  const [personalData, setPersonalData] = useState<PersonalData | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "transfer" | null>(null);

  const personalForm = useForm<PersonalData>({
    resolver: zodResolver(personalSchema),
    defaultValues: personalData ?? {},
  });

  const submitMutation = trpc.subscription.create.useMutation({
    onSuccess: (result: { reference: string; receiptUrl: string | null }) => {
      onSubmitted({
        reference: result.reference,
        offerSelection: offer,
        subscriberInfo: {
          ...personalData!,
          paymentMethod: paymentMethod!,
        },
        receiptUrl: result.receiptUrl ?? undefined,
      });
    },
    onError: (err: { message: string }) => {
      toast.error("Une erreur est survenue : " + err.message);
    },
  });

  const handlePersonalSubmit = (data: PersonalData) => {
    setPersonalData(data);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePaymentNext = () => {
    if (!paymentMethod) {
      toast.error("Veuillez choisir un mode de paiement");
      return;
    }
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFinalSubmit = () => {
    if (!personalData || !paymentMethod) return;
    submitMutation.mutate({
      offerType: offer.offerType,
      firstName: personalData.firstName,
      lastName: personalData.lastName,
      email: personalData.email,
      phone: personalData.phone,
      city: personalData.city,
      company: personalData.company,
      paymentMethod,
      offerDetails: JSON.stringify({
        label: offer.label,
        details: offer.details,
        subscriptionProduct: offer.subscriptionProduct,
        subscriptionDuration: offer.subscriptionDuration,
        adFormat: offer.adFormat,
        adPlatform: offer.adPlatform,
        isTechnicalFeesIncluded: offer.isTechnicalFeesIncluded,
        technicalFees: offer.technicalFees,
      }),
      totalAmount: offer.totalAmount,
    });
  };

  return (
    <section className="py-16 bg-gray-50">
      <div className="container">
        <div className="max-w-xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <span className="inline-block text-xs font-bold tracking-widest uppercase text-green-600 mb-2">
              Inscription
            </span>
            <h2 className="text-2xl font-black text-gray-900 mb-1">Finalisez votre souscription</h2>
            <p className="text-gray-500 text-sm">
              <span className="font-semibold text-green-700">{offer.label}</span> — {offer.details}
            </p>
          </div>

          {/* Stepper */}
          <div className="flex items-center justify-center mb-8">
            {STEPS.map((s, idx) => {
              const Icon = s.icon;
              const isActive = step === s.id;
              const isDone = step > s.id;
              return (
                <div key={s.id} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-200 ${
                      isDone ? "bg-green-700 border-green-700" :
                      isActive ? "bg-white border-green-700 shadow-md" :
                      "bg-white border-gray-200"
                    }`}>
                      <Icon className={`w-4 h-4 ${isDone ? "text-white" : isActive ? "text-green-700" : "text-gray-400"}`} />
                    </div>
                    <span className={`text-xs mt-1 font-semibold ${isActive ? "text-green-700" : isDone ? "text-green-600" : "text-gray-400"}`}>
                      {s.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div className={`w-16 sm:w-24 h-0.5 mx-2 mb-5 transition-all duration-300 ${step > s.id ? "bg-green-700" : "bg-gray-200"}`} />
                  )}
                </div>
              );
            })}
          </div>

          {/* STEP 1: Informations personnelles */}
          {step === 1 && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 step-enter">
              <h3 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
                <User className="w-4 h-4 text-green-700" />
                Vos informations personnelles
              </h3>
              <form onSubmit={personalForm.handleSubmit(handlePersonalSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Prénom *</label>
                    <input
                      {...personalForm.register("firstName")}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent transition-all"
                      placeholder="Jean"
                    />
                    {personalForm.formState.errors.firstName && (
                      <p className="text-xs text-red-500 mt-1">{personalForm.formState.errors.firstName.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Nom *</label>
                    <input
                      {...personalForm.register("lastName")}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent transition-all"
                      placeholder="Dupont"
                    />
                    {personalForm.formState.errors.lastName && (
                      <p className="text-xs text-red-500 mt-1">{personalForm.formState.errors.lastName.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Adresse email *</label>
                  <input
                    {...personalForm.register("email")}
                    type="email"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent transition-all"
                    placeholder="jean.dupont@email.com"
                  />
                  {personalForm.formState.errors.email && (
                    <p className="text-xs text-red-500 mt-1">{personalForm.formState.errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Téléphone *</label>
                  <input
                    {...personalForm.register("phone")}
                    type="tel"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent transition-all"
                    placeholder="+237 6XX XXX XXX"
                  />
                  {personalForm.formState.errors.phone && (
                    <p className="text-xs text-red-500 mt-1">{personalForm.formState.errors.phone.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Ville *</label>
                  <input
                    {...personalForm.register("city")}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent transition-all"
                    placeholder="Yaoundé"
                  />
                  {personalForm.formState.errors.city && (
                    <p className="text-xs text-red-500 mt-1">{personalForm.formState.errors.city.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Entreprise / Organisation (optionnel)</label>
                  <input
                    {...personalForm.register("company")}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-transparent transition-all"
                    placeholder="Nom de votre entreprise"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onBack}
                    className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Retour
                  </button>
                  <button
                    type="submit"
                    className="flex-1 flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white font-bold text-sm py-3 rounded-xl transition-all active:scale-[0.97]"
                  >
                    Continuer
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 2: Mode de paiement */}
          {step === 2 && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 step-enter">
              <h3 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
                <Banknote className="w-4 h-4 text-green-700" />
                Mode de paiement
              </h3>

              <div className="mb-2 p-3 bg-green-50 border border-green-200 rounded-xl">
                <p className="text-xs text-green-700 font-medium">
                  Le paiement s'effectue après validation de votre inscription. Vous recevrez les instructions détaillées par email.
                </p>
              </div>

              <div className="space-y-3 mt-5">
                <button
                  onClick={() => setPaymentMethod("cash")}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-150 ${
                    paymentMethod === "cash"
                      ? "border-green-700 bg-green-50"
                      : "border-gray-200 bg-white hover:border-green-300"
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${paymentMethod === "cash" ? "bg-green-700" : "bg-gray-100"}`}>
                    <Banknote className={`w-6 h-6 ${paymentMethod === "cash" ? "text-white" : "text-gray-500"}`} />
                  </div>
                  <div>
                    <div className={`font-bold text-sm ${paymentMethod === "cash" ? "text-green-800" : "text-gray-700"}`}>Paiement en espèces</div>
                    <div className="text-xs text-gray-500 mt-0.5">Règlement en FCFA au siège de la SOPECAM ou à nos guichets</div>
                  </div>
                  {paymentMethod === "cash" && (
                    <CheckCircle className="w-5 h-5 text-green-700 ml-auto flex-shrink-0" />
                  )}
                </button>

                <button
                  onClick={() => setPaymentMethod("transfer")}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all duration-150 ${
                    paymentMethod === "transfer"
                      ? "border-green-700 bg-green-50"
                      : "border-gray-200 bg-white hover:border-green-300"
                  }`}
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${paymentMethod === "transfer" ? "bg-green-700" : "bg-gray-100"}`}>
                    <Building className={`w-6 h-6 ${paymentMethod === "transfer" ? "text-white" : "text-gray-500"}`} />
                  </div>
                  <div>
                    <div className={`font-bold text-sm ${paymentMethod === "transfer" ? "text-green-800" : "text-gray-700"}`}>Virement bancaire</div>
                    <div className="text-xs text-gray-500 mt-0.5">Transfert sur le compte bancaire de la SOPECAM — coordonnées envoyées par email</div>
                  </div>
                  {paymentMethod === "transfer" && (
                    <CheckCircle className="w-5 h-5 text-green-700 ml-auto flex-shrink-0" />
                  )}
                </button>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setStep(1)}
                  className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Retour
                </button>
                <button
                  onClick={handlePaymentNext}
                  className="flex-1 flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 text-white font-bold text-sm py-3 rounded-xl transition-all active:scale-[0.97]"
                >
                  Voir le récapitulatif
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Récapitulatif */}
          {step === 3 && personalData && paymentMethod && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 step-enter">
              <h3 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
                <FileText className="w-4 h-4 text-green-700" />
                Récapitulatif de votre commande
              </h3>

              {/* Personal info recap */}
              <div className="bg-gray-50 rounded-xl p-4 mb-4">
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Vos informations</div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-500 text-xs">Nom complet</span>
                    <div className="font-semibold text-gray-800">{personalData.firstName} {personalData.lastName}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 text-xs">Email</span>
                    <div className="font-semibold text-gray-800 text-xs break-all">{personalData.email}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 text-xs">Téléphone</span>
                    <div className="font-semibold text-gray-800">{personalData.phone}</div>
                  </div>
                  <div>
                    <span className="text-gray-500 text-xs">Ville</span>
                    <div className="font-semibold text-gray-800">{personalData.city}</div>
                  </div>
                  {personalData.company && (
                    <div className="col-span-2">
                      <span className="text-gray-500 text-xs">Entreprise</span>
                      <div className="font-semibold text-gray-800">{personalData.company}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Offer recap */}
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4">
                <div className="text-xs font-bold text-green-700 uppercase tracking-wider mb-3">Offre sélectionnée</div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-gray-800 text-sm">{offer.label}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{offer.details}</div>
                    {offer.isTechnicalFeesIncluded && offer.technicalFees && (
                      <div className="text-xs text-green-700 mt-1">
                        + Frais techniques : {formatFCFA(offer.technicalFees)}
                      </div>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="text-lg font-black text-green-800">{formatFCFA(offer.totalAmount)}</div>
                    <div className="text-xs text-gray-400">HT</div>
                  </div>
                </div>
              </div>

              {/* Payment recap */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6">
                <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Mode de paiement</div>
                <div className="flex items-center gap-2">
                  {paymentMethod === "cash" ? (
                    <><Banknote className="w-4 h-4 text-green-700" /><span className="text-sm font-semibold text-gray-700">Paiement en espèces</span></>
                  ) : (
                    <><Building className="w-4 h-4 text-green-700" /><span className="text-sm font-semibold text-gray-700">Virement bancaire</span></>
                  )}
                </div>
              </div>

              {/* Total */}
              <div className="border-t border-gray-200 pt-4 mb-6">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-700">Montant total (HT)</span>
                  <span className="text-2xl font-black text-green-800">{formatFCFA(offer.totalAmount)}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(2)}
                  className="flex items-center gap-1.5 px-4 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Retour
                </button>
                <button
                  onClick={handleFinalSubmit}
                  disabled={submitMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2 bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white font-bold text-sm py-3 rounded-xl transition-all active:scale-[0.97]"
                >
                  {submitMutation.isPending ? (
                    <><Loader2 className="w-4 h-4 animate-spin" />Traitement en cours…</>
                  ) : (
                    <><CheckCircle className="w-4 h-4" />Confirmer ma souscription</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
