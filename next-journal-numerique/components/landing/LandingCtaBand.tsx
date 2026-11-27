import type { LandingViewer } from "@/lib/landing/landing-session";
import {
  buildLandingLoginUrl,
  buildSignupUrl,
  buildViewerSpaceUrl,
  LANDING_FORFAITS_HREF,
} from "@/lib/landing/landing-links";
import {
  LandingContainer,
  LandingMesh,
  LandingPrimaryButton,
} from "@/components/landing/landing-primitives";

type LandingCtaBandProps = {
  viewer?: LandingViewer | null;
};

export default function LandingCtaBand({ viewer }: LandingCtaBandProps) {
  return (
    <section className="relative overflow-hidden">
      <LandingMesh variant="dark" />
      <LandingContainer className="relative z-10 py-20 text-center">
        <h2 className="font-serif text-3xl font-semibold text-white sm:text-4xl">
          {viewer ? "Votre lecture continue ici" : "Rejoignez la communauté des lecteurs CT"}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base text-white/65">
          {viewer
            ? "Retrouvez votre kiosque, vos favoris et la gestion de votre abonnement en un clic."
            : "Créez votre compte en quelques minutes et accédez à l'information de référence du Cameroun."}
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {viewer ? (
            <>
              <LandingPrimaryButton href={buildViewerSpaceUrl(viewer)}>
                Accéder à mon espace
              </LandingPrimaryButton>
              <LandingPrimaryButton href={LANDING_FORFAITS_HREF} variant="outline-light">
                Voir les tarifs
              </LandingPrimaryButton>
            </>
          ) : (
            <>
              <LandingPrimaryButton href={buildSignupUrl()}>Créer un compte gratuit</LandingPrimaryButton>
              <LandingPrimaryButton href={buildLandingLoginUrl()} variant="outline-light">
                J&apos;ai déjà un compte
              </LandingPrimaryButton>
            </>
          )}
        </div>
      </LandingContainer>
    </section>
  );
}
