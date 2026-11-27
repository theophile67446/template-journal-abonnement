import { Globe, Phone, Mail, MapPin } from "lucide-react";

const productLogos = [
  { src: "/manus-storage/logo-ct_0537d39f.png",     alt: "Cameroon Tribune" },
  { src: "/manus-storage/logo-cbt_6e3f50dd.png",    alt: "Cameroon Business Today" },
  { src: "/manus-storage/logo-insider_3a23d834.png", alt: "Cameroon Insider" },
  { src: "/manus-storage/logo-nyanga_c947eb4a.png",  alt: "Nyanga" },
  { src: "/manus-storage/logo-weekend_5a348276.png", alt: "Week-End Sports & Loisirs" },
];

export default function FooterSection() {
  return (
    <footer className="bg-green-950 text-white">
      {/* Publications strip */}
      <div className="border-b border-green-800/60 py-6">
        <div className="container">
          <p className="text-center text-green-400 text-xs font-bold uppercase tracking-widest mb-4">
            Nos publications numériques
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            {productLogos.map((logo) => (
              <div
                key={logo.alt}
                className="bg-white rounded-xl px-3 py-2 flex items-center justify-center h-10 sm:h-12"
                style={{ minWidth: "80px", maxWidth: "120px" }}
              >
                <img
                  src={logo.src}
                  alt={logo.alt}
                  className="h-full w-auto object-contain"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main footer content */}
      <div className="py-10">
        <div className="container">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">

            {/* Brand */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-white rounded-xl p-2 w-14 h-14 flex items-center justify-center shadow-lg">
                  <img
                    src="/manus-storage/logo-sopecam_225bcb3b.png"
                    alt="SOPECAM"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <p className="font-black text-lg leading-none text-white">SOPECAM</p>
                  <p className="text-green-400 text-[10px] leading-tight mt-0.5">
                    Société de Presse et d'Éditions du Cameroun
                  </p>
                </div>
              </div>
              <p className="text-green-300 text-sm leading-relaxed">
                Créée le 18 juillet 1977 par décret présidentiel. Premier groupe de presse
                publique du Cameroun.
              </p>
              <p className="text-green-500 text-xs mt-2">
                Direction de la Production Numérique et du Marketing Digital
              </p>
            </div>

            {/* Publications list */}
            <div>
              <h4 className="font-bold text-xs uppercase tracking-wider text-green-400 mb-4">
                Nos publications
              </h4>
              <ul className="space-y-2">
                {[
                  "Cameroon Tribune",
                  "Cameroon Business Today",
                  "Cameroon Insider",
                  "Nyanga",
                  "Weekend Sports et Loisirs",
                ].map((p) => (
                  <li key={p} className="text-green-200 text-sm flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full flex-shrink-0" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h4 className="font-bold text-xs uppercase tracking-wider text-green-400 mb-4">
                Contact
              </h4>
              <div className="space-y-3">
                <a
                  href="https://www.sopecam.cm"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-green-200 text-sm hover:text-yellow-300 transition-colors"
                >
                  <Globe className="w-4 h-4 text-green-500 flex-shrink-0" />
                  www.sopecam.cm
                </a>
                <a
                  href="https://www.cameroon-tribune.cm"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-green-200 text-sm hover:text-yellow-300 transition-colors"
                >
                  <Globe className="w-4 h-4 text-green-500 flex-shrink-0" />
                  www.cameroon-tribune.cm
                </a>
                <a
                  href="tel:+237699525203"
                  className="flex items-center gap-2.5 text-green-200 text-sm hover:text-yellow-300 transition-colors"
                >
                  <Phone className="w-4 h-4 text-green-500 flex-shrink-0" />
                  +237 6 99 52 52 03
                </a>
                <a
                  href="mailto:serviceclient@sopecam.cm"
                  className="flex items-center gap-2.5 text-green-200 text-sm hover:text-yellow-300 transition-colors"
                >
                  <Mail className="w-4 h-4 text-green-500 flex-shrink-0" />
                  serviceclient@sopecam.cm
                </a>
                <div className="flex items-start gap-2.5 text-green-200 text-sm">
                  <MapPin className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                  <span>B.P. 1218 Yaoundé, Cameroun</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-green-800/60 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-green-500 text-xs text-center sm:text-left">
              © {new Date().getFullYear()} SOPECAM — Tous droits réservés
            </p>
            <div className="flex items-center gap-2 text-green-500 text-xs">
              <span>Plateforme officielle</span>
              <span className="font-black text-yellow-400 uppercase tracking-wider">Salon Promote</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
