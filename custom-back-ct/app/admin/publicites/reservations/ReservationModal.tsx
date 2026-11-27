"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import ReservationForm from "./ReservationForm";

interface AdSpace {
  documentId: string;
  name: string;
  placement?: string;
  format?: string;
  pricingMonthly?: number;
}

interface Advertiser {
  documentId: string;
  company_name: string;
}

interface Props {
  adSpaces: AdSpace[];
  advertisers: Advertiser[];
  defaultSpaceId?: string;
}

export default function ReservationModal({ adSpaces, advertisers, defaultSpaceId }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 bg-[#1d2327] hover:bg-black text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
      >
        <Plus size={16} />
        Nouvelle réservation
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm overflow-y-auto py-8">
          <div className="bg-white rounded-xl w-full max-w-5xl mx-4 shadow-lg overflow-hidden border border-gray-100">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between z-10">
              <div>
                <h2 className="text-base font-semibold text-[#1d2327]">Nouvelle réservation</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {defaultSpaceId
                    ? `Package : ${adSpaces.find((s) => s.documentId === defaultSpaceId)?.name ?? "Sélectionné"}`
                    : "Remplissez les informations ci-dessous"}
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-2 hover:bg-gray-50 rounded-lg transition-colors text-gray-500"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <div className="p-6">
              <ReservationForm
                adSpaces={adSpaces}
                advertisers={advertisers}
                defaultSpaceId={defaultSpaceId}
                onSuccess={() => {
                  setOpen(false);
                  window.location.reload();
                }}
                onCancel={() => setOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
