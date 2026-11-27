import { CheckCircle2 } from "lucide-react";
import { LANDING_TRUST_ITEMS } from "@/lib/landing/landing-content";
import { LandingContainer } from "@/components/landing/landing-primitives";

export default function LandingTrustBar() {
  return (
    <section className="bg-ct-green py-5 text-white">
      <LandingContainer>
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          {LANDING_TRUST_ITEMS.map((item) => (
            <span key={item} className="inline-flex items-center gap-2 text-sm font-medium">
              <CheckCircle2 className="h-4 w-4 text-ct-gold" />
              {item}
            </span>
          ))}
        </div>
      </LandingContainer>
    </section>
  );
}
