"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { X, Tag } from "lucide-react";

// ── Liste prédéfinie générée pour un site d'édition numérique ──────────────────
const PRESET_TAGS = [
  // Actualités & Politique
  "Politique", "Gouvernement", "Parlement", "Élections", "Diplomatie",
  "Relations internationales", "Géopolitique", "Sécurité nationale", "Défense",
  "Justice", "Droits de l'homme", "Démocratie", "Opposition", "Réforme",

  // Économie & Finance
  "Économie", "Finance", "Budget", "Fiscalité", "Commerce", "Investissement",
  "Croissance", "Emploi", "Chômage", "Inflation", "Marché financier",
  "Banque", "Monnaie", "Dette publique", "CEMAC", "Zone franc",

  // Société & Culture
  "Société", "Éducation", "Santé", "Culture", "Arts", "Musique", "Cinéma",
  "Littérature", "Tradition", "Patrimoine", "Religion", "Famille", "Jeunesse",
  "Femme", "Genre", "Inclusion", "Sport",

  // Technologie & Numérique
  "Technologie", "Numérique", "Intelligence artificielle", "Innovation",
  "Start-up", "Internet", "Cybersécurité", "Blockchain", "Mobile", "Télécoms",
  "Transformation digitale", "E-commerce", "Réseaux sociaux",

  // Environnement & Développement
  "Environnement", "Climat", "Développement durable", "Énergie",
  "Agriculture", "Eau", "Forêt", "Biodiversité", "Urbanisme", "Infrastructure",
  "Transport", "Logement", "Énergie renouvelable",

  // Cameroun & Afrique
  "Cameroun", "Afrique centrale", "Afrique", "CEMAC", "Union africaine",
  "Yaoundé", "Douala", "Régions", "Francophonie",

  // Médias & Communication
  "Médias", "Presse", "Journalisme", "Communication", "Publicité",
  "Opinion", "Éditorial", "Interview", "Reportage", "Enquête", "Tribune",
  "Analyse", "Décryptage", "Fact-check",

  // Humanitaire & Social
  "Humanitaire", "ONG", "Solidarité", "Pauvreté", "Réfugiés", "Migration",
  "Aide internationale", "Développement humain",

  // Santé
  "Santé publique", "Médecine", "Pandémie", "Vaccin", "Hôpital",
  "Nutrition", "Bien-être", "Maladie", "Épidémie",

  // Business
  "Business", "Entreprise", "PME", "Industrie", "Pétrole", "Mines",
  "BTP", "Agroalimentaire", "Exportation", "Importation",
];

const MAX_TAGS = 4;

interface Props {
  value: string[];
  onChange: (tags: string[]) => void;
}

export default function TagInput({ value, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = value.filter(Boolean);
  const maxReached = selected.length >= MAX_TAGS;

  // Filtrage : suggestions basées sur le mot-clé, sans les déjà sélectionnés
  const suggestions = query.trim().length > 0
    ? PRESET_TAGS.filter(
        t => t.toLowerCase().includes(query.toLowerCase()) && !selected.includes(t)
      ).slice(0, 12)
    : PRESET_TAGS.filter(t => !selected.includes(t)).slice(0, 30);

  const addTag = useCallback((tag: string) => {
    const clean = tag.trim();
    if (!clean || selected.includes(clean) || maxReached) return;
    onChange([...selected, clean]);
    setQuery("");
    inputRef.current?.focus();
  }, [selected, maxReached, onChange]);

  const removeTag = useCallback((tag: string) => {
    onChange(selected.filter(t => t !== tag));
  }, [selected, onChange]);

  // Ajout par Entrée ou virgule
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if ((e.key === "Enter" || e.key === ",") && query.trim()) {
      e.preventDefault();
      addTag(query);
    }
    if (e.key === "Backspace" && !query && selected.length > 0) {
      removeTag(selected[selected.length - 1]);
    }
  }

  // Fermer la liste si clic extérieur
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={containerRef} className="space-y-3">
      {/* Zone de saisie + tags sélectionnés (style WordPress) */}
      <div
        className={`flex flex-wrap gap-1.5 items-center min-h-[38px] px-2.5 py-1.5 border rounded-lg bg-white cursor-text transition-colors
          ${focused ? "border-gray-400 ring-1 ring-gray-200" : "border-gray-200 hover:border-gray-300"}`}
        onClick={() => { if (!maxReached) inputRef.current?.focus(); }}
      >
        {selected.map(tag => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1d2327] text-white text-[12px] font-medium rounded-md select-none"
          >
            {tag}
            <button
              type="button"
              onClick={e => { e.stopPropagation(); removeTag(tag); }}
              className="text-white/70 hover:text-white ml-0.5 leading-none"
            >
              <X size={10} />
            </button>
          </span>
        ))}

        {!maxReached && (
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onKeyDown={handleKeyDown}
            placeholder={selected.length === 0 ? "Rechercher ou saisir un tag…" : ""}
            className="flex-1 min-w-[140px] text-[13px] bg-transparent outline-none text-[#1d2327] placeholder:text-gray-400"
          />
        )}
        {maxReached && (
          <span className="text-[11px] text-amber-600 italic ml-1">Maximum {MAX_TAGS} tags atteint</span>
        )}
      </div>

      {/* Compteur */}
      <div className="flex items-center justify-between text-[11px] text-gray-400 -mt-1">
        <span>{selected.length} / {MAX_TAGS} tags sélectionnés</span>
        {query.trim() && !selected.includes(query.trim()) && !maxReached && (
          <button
            type="button"
            onClick={() => addTag(query)}
            className="text-[#0A8A43] hover:underline font-medium"
          >
            Ajouter « {query.trim()} »
          </button>
        )}
      </div>

      {/* Liste des suggestions (style WordPress : grille de tags cliquables) */}
      {focused && !maxReached && (
        <div className="border border-gray-100 rounded-xl bg-white shadow-sm overflow-hidden">
          <div className="px-3 pt-3 pb-1 flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wide border-b border-gray-50">
            <Tag size={11} />
            {query.trim() ? `Résultats pour « ${query.trim()} »` : "Tags suggérés"}
            {suggestions.length === 0 && (
              <span className="ml-1 text-gray-300 normal-case font-normal">— aucun résultat</span>
            )}
          </div>
          <div className="p-3 flex flex-wrap gap-1.5 max-h-[200px] overflow-y-auto">
            {suggestions.map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => addTag(tag)}
                className="inline-flex items-center px-2.5 py-1 rounded-full border border-gray-200 text-[12px] text-[#374151] bg-gray-50 hover:bg-[#1d2327] hover:text-white hover:border-[#1d2327] transition-colors font-medium"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tags déjà sélectionnés (rappel visuel quand liste fermée) */}
      {!focused && selected.length > 0 && (
        <div className="text-[11px] text-gray-400">
          Cliquez dans la zone pour modifier les tags
        </div>
      )}
    </div>
  );
}
