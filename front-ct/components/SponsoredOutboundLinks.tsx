"use client";

import { trackEvent } from "@/lib/sponsoredTracking";
import type { OutboundLink } from "@/lib/sponsored-display";

interface Props {
  campaignId: string;
  links: OutboundLink[];
}

export default function SponsoredOutboundLinks({ campaignId, links }: Props) {
  if (!campaignId || !links.length) return null;

  return (
    <div className="my-8 p-4 rounded-lg border border-[#1D2939]/10 bg-gray-50">
      <p className="text-[11px] font-bold uppercase tracking-widest text-gray-500 mb-3">
        En savoir plus
      </p>
      <ul className="space-y-2">
        {links.map((link) => (
          <li key={`${link.url}-${link.trackId ?? "link"}`}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer sponsored"
              data-sponsored-track={link.trackId ?? "primary"}
              className="text-[#0A8A43] font-semibold text-sm hover:underline"
              onClick={() =>
                trackEvent(campaignId, "outbound_click", {
                  url: link.url,
                  trackId: link.trackId ?? "primary",
                })
              }
            >
              {link.label ?? link.url}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
