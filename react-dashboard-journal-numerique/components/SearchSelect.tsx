"use client";

import { useState, useRef, useEffect } from "react";
import { Search, X, ChevronDown } from "lucide-react";

interface Option {
  documentId: string;
  title?: string;
  name?: string;
  [key: string]: any;
}

interface SearchSelectProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  labelKey?: "title" | "name";
}

export default function SearchSelect({
  options,
  value,
  onChange,
  placeholder = "Chercher...",
  label,
  labelKey = "title",
}: SearchSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fermer au clic extérieur
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filtrer les options
  const filtered = options.filter((opt) => {
    const text = (opt[labelKey] || "").toLowerCase();
    return text.includes(search.toLowerCase());
  });

  // Trouver l'option sélectionnée
  const selected = options.find((opt) => opt.documentId === value);
  const selectedLabel = selected
    ? (selected[labelKey] || "Aucune")
    : value
      ? "Article sélectionné"
      : "Aucune";

  return (
    <div ref={containerRef} className="relative w-full">
      {label && (
        <label className="text-[13px] text-[#1d2327] font-medium mb-1 block">
          {label}
        </label>
      )}

      {/* Bouton principal */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) setTimeout(() => inputRef.current?.focus(), 0);
        }}
        className="w-full text-[13px] px-3 py-2 border border-gray-100 rounded bg-white text-left flex items-center justify-between hover:border-gray-300 transition-colors focus:outline-none focus:border-gray-400 "
      >
        <span className={selectedLabel === "Aucune" ? "text-[#98a2b3]" : "text-[#1d2327]"}>
          {selectedLabel}
        </span>
        <ChevronDown
          size={14}
          className={`text-[#646970] transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-100 rounded shadow-lg z-50 overflow-hidden">
          {/* Recherche */}
          <div className="p-2 border-b border-gray-100 sticky top-0 bg-white">
            <div className="relative flex items-center">
              <Search size={13} className="absolute left-2.5 text-[#98a2b3]" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={placeholder}
                className="w-full pl-8 pr-2 py-1.5 text-[13px] border border-gray-100 rounded bg-gray-50/50 focus:outline-none focus:border-gray-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 text-[#98a2b3] hover:text-[#1d2327]"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Options */}
          <div className="max-h-[250px] overflow-y-auto">
            {/* Option "Aucune" */}
            <button
              type="button"
              onClick={() => {
                onChange("");
                setIsOpen(false);
                setSearch("");
              }}
              className={`w-full text-left px-3 py-2 text-[13px] transition-colors ${
                value === ""
                  ? "bg-gray-100 text-gray-500 font-medium"
                  : "text-[#1d2327] hover:bg-gray-50/70"
              }`}
            >
              Aucune
            </button>

            {/* Options filtrées */}
            {filtered.length > 0 ? (
              filtered.map((opt) => (
                <button
                  key={opt.documentId}
                  type="button"
                  onClick={() => {
                    onChange(opt.documentId);
                    setIsOpen(false);
                    setSearch("");
                  }}
                  className={`w-full text-left px-3 py-2 text-[13px] transition-colors ${
                    value === opt.documentId
                      ? "bg-gray-100 text-gray-500 font-medium"
                      : "text-[#1d2327] hover:bg-gray-50/70"
                  }`}
                >
                  {opt[labelKey]}
                </button>
              ))
            ) : (
              <div className="px-3 py-3 text-center text-[12px] text-[#98a2b3]">
                Aucun résultat
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
