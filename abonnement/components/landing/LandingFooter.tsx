import Link from "next/link";
import { ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { ASSETS } from "@/lib/data";
import { getCtBaseUrl } from "@/lib/ct-links";
import { LandingContainer } from "@/components/landing/landing-primitives";

const currentYear = new Date().getFullYear();
const ctUrl = getCtBaseUrl();

const FOOTER_LINKS = {
  produit: [
    { href: "/about", label: "About" },
    { href: "/welcome", label: "Plateforme" },
    { href: "/pricing", label: "Tarifs" },
    { href: "/fonctionnalites", label: "Fonctionnalités" },
    { href: "/produits", label: "Produits" },
  ],
  compte: [
    { href: "/connexion", label: "Connexion" },
    { href: "/inscription", label: "Inscription" },
    { href: "/espace-abonne", label: "Espace abonné" },
  ],
  ct: [
    { href: ctUrl, label: "Site principal", external: true },
    { href: `${ctUrl}/kiosque`, label: "Kiosque CT", external: true },
    { href: `${ctUrl}/contact`, label: "Contact", external: true },
  ],
};

export default function LandingFooter() {
  return (
    <footer className="border-t border-white/8 bg-[#080d18] text-white/70">
      <LandingContainer className="py-16">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <img src={ASSETS.logo} alt="Cameroon Tribune" className="h-11 w-auto object-contain" />
            <p className="mt-5 max-w-sm text-sm leading-relaxed">
              Plateforme officielle d&apos;abonnement numérique du Cameroon Tribune. Kiosque PDF,
              archives et contenus premium pour une lecture exigeante.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h5 className="mb-4 text-sm font-semibold text-white">Offre</h5>
            <ul className="space-y-2.5 text-sm">
              {FOOTER_LINKS.produit.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h5 className="mb-4 text-sm font-semibold text-white">Compte</h5>
            <ul className="space-y-2.5 text-sm">
              {FOOTER_LINKS.compte.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="transition-colors hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h5 className="mb-4 text-sm font-semibold text-white">Contact</h5>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-ct-green" /> +(237) 222 30 41 47
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-ct-green" /> info@cameroon-tribune.cm
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ct-green" /> BP 1218, Yaoundé,
                Cameroun
              </li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-4 text-sm">
              {FOOTER_LINKS.ct.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-white"
                >
                  {link.label} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/8 pt-8 text-xs text-white/45 md:flex-row">
          <p>© {currentYear} Cameroon Tribune. Tous droits réservés.</p>
          <p>Société de Presse et d&apos;Éditions du Cameroun</p>
        </div>
      </LandingContainer>
    </footer>
  );
}
