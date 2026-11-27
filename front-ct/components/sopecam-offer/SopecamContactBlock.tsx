import { Globe, Mail, MapPin, Phone } from "lucide-react";
import { SOPECAM_CONTACT } from "@/lib/sopecam-offer/content";

/**
 * Bloc contact encadré — fond contrasté, liens interactifs (Annexe D).
 */
export default function SopecamContactBlock() {
  return (
    <footer className="rounded-xl border border-[#066833]/20 bg-[#f5faf7] px-6 py-7 shadow-sm">
      <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-[#066833]">
        Contact
      </p>
      <p className="mb-5 text-base font-semibold text-[#1D2939]">
        {SOPECAM_CONTACT.direction}
      </p>
      <ul className="space-y-3.5">
        <li className="flex items-center gap-3 text-sm text-[#475467]">
          <Globe className="h-4 w-4 shrink-0 text-[#066833]" aria-hidden="true" />
          <a
            href={`https://${SOPECAM_CONTACT.website}`}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors duration-150 hover:text-[#066833] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833]"
          >
            {SOPECAM_CONTACT.website}
          </a>
        </li>
        <li className="flex items-center gap-3 text-sm text-[#475467]">
          <Phone className="h-4 w-4 shrink-0 text-[#066833]" aria-hidden="true" />
          <a
            href={`tel:${SOPECAM_CONTACT.phone.replace(/\s/g, "")}`}
            className="transition-colors duration-150 hover:text-[#066833] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833]"
          >
            {SOPECAM_CONTACT.phone}
          </a>
        </li>
        <li className="flex items-center gap-3 text-sm text-[#475467]">
          <Mail className="h-4 w-4 shrink-0 text-[#066833]" aria-hidden="true" />
          <a
            href={`mailto:${SOPECAM_CONTACT.email}`}
            className="transition-colors duration-150 hover:text-[#066833] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833]"
          >
            {SOPECAM_CONTACT.email}
          </a>
        </li>
        <li className="flex items-center gap-3 text-sm text-[#475467]">
          <MapPin className="h-4 w-4 shrink-0 text-[#066833]" aria-hidden="true" />
          <span>{SOPECAM_CONTACT.address}</span>
        </li>
      </ul>
    </footer>
  );
}
