"use client";

import { useState, useEffect } from "react";
import { ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * COMPONENT: ScrollToTop
 * Un bouton flottant premium qui apparaît après un certain défilement
 * pour ramener l'utilisateur en haut de la page avec fluidité.
 */

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  // Gérer la visibilité du bouton en fonction du scroll
  useEffect(() => {
    const toggleVisibility = () => {
      if (window.scrollY > 400) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", toggleVisibility);
    return () => window.removeEventListener("scroll", toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          initial={{ opacity: 0, scale: 0.5, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.5, y: 20 }}
          whileHover={{ scale: 1.1, translateY: -5 }}
          whileTap={{ scale: 0.9 }}
          onClick={scrollToTop}
          className="fixed bottom-8 left-8 z-[60] flex h-12 w-12 items-center justify-center rounded-full bg-[#0A8A43] text-white shadow-lg shadow-[#0A8A43]/20 transition-colors hover:bg-[#066833] focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:ring-offset-2"
          aria-label="Remonter en haut de la page"
        >
          <ChevronUp className="h-6 w-6" strokeWidth={2.5} />
          
          {/* Effet de brillance subtil */}
          <span className="absolute inset-0 rounded-full bg-gradient-to-tr from-white/20 to-transparent pointer-events-none" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
