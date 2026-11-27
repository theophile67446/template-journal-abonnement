import { useState, useRef } from "react";
import HeroSection from "@/components/sections/HeroSection";
import StatsSection from "@/components/sections/StatsSection";
import ProductsSection from "@/components/sections/ProductsSection";
import OfferConfigurator from "@/components/sections/OfferConfigurator";
import SubscriptionForm from "@/components/sections/SubscriptionForm";
import ConfirmationSection from "@/components/sections/ConfirmationSection";
import FooterSection from "@/components/sections/FooterSection";
import type { OfferType } from "../../../shared/offerData";

export type OfferSelection = {
  offerType: OfferType;
  // Abonnement
  subscriptionProduct?: string;
  subscriptionDuration?: string;
  // Publicité
  adFormat?: string;
  adPlatform?: string;
  // Commun
  totalAmount: number;
  isTechnicalFeesIncluded?: boolean;
  technicalFees?: number;
  label: string;
  details: string;
};

export type SubscriberInfo = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  company?: string;
  paymentMethod: "cash" | "transfer";
};

export type ConfirmationData = {
  reference: string;
  offerSelection: OfferSelection;
  subscriberInfo: SubscriberInfo;
  receiptUrl?: string;
};

type PageState = "landing" | "form" | "confirmation";

export default function Home() {
  const [pageState, setPageState] = useState<PageState>("landing");
  const [selectedOffer, setSelectedOffer] = useState<OfferSelection | null>(null);
  const [confirmationData, setConfirmationData] = useState<ConfirmationData | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const handleOfferSelected = (offer: OfferSelection) => {
    setSelectedOffer(offer);
    setPageState("form");
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const handleFormSubmitted = (data: ConfirmationData) => {
    setConfirmationData(data);
    setPageState("confirmation");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRestart = () => {
    setPageState("landing");
    setSelectedOffer(null);
    setConfirmationData(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (pageState === "confirmation" && confirmationData) {
    return (
      <div className="min-h-screen bg-background font-[Montserrat,sans-serif]">
        <ConfirmationSection data={confirmationData} onRestart={handleRestart} />
        <FooterSection />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-[Montserrat,sans-serif]">
      {/* Hero */}
      <HeroSection
        onSubscribeClick={() => {
          document.getElementById("configurator")?.scrollIntoView({ behavior: "smooth" });
        }}
        onAdvertiseClick={() => {
          document.getElementById("configurator")?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      {/* Stats */}
      <StatsSection />

      {/* Products */}
      <ProductsSection />

      {/* Configurateur */}
      <OfferConfigurator onOfferSelected={handleOfferSelected} />

      {/* Formulaire multi-étapes */}
      {pageState === "form" && selectedOffer && (
        <div ref={formRef} id="subscription-form">
          <SubscriptionForm
            offer={selectedOffer}
            onSubmitted={handleFormSubmitted}
            onBack={() => {
              setPageState("landing");
              setTimeout(() => {
                document.getElementById("configurator")?.scrollIntoView({ behavior: "smooth" });
              }, 100);
            }}
          />
        </div>
      )}

      {/* Footer */}
      <FooterSection />
    </div>
  );
}
