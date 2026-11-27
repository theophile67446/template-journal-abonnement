"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import type { TargetAndTransition } from "framer-motion";

/**
 * ANIMATIONS D'ENTRÉE AU SCROLL — Cameroon Tribune
 * 
 * Composants réutilisables pour animer les sections au scroll.
 * Animations sobres et professionnelles, conformes aux standards médias.
 * 
 * Variantes disponibles :
 * - fadeUp : Fondu + glissement vers le haut (défaut)
 * - fadeIn : Fondu simple
 * - fadeLeft : Fondu + glissement depuis la gauche
 * - fadeRight : Fondu + glissement depuis la droite
 * - scaleIn : Fondu + zoom léger
 * - slideUp : Glissement vertical plus prononcé
 */

type AnimationVariant = "fadeUp" | "fadeIn" | "fadeLeft" | "fadeRight" | "scaleIn" | "slideUp";

interface ScrollRevealProps {
  children: React.ReactNode;
  variant?: AnimationVariant;
  delay?: number;
  duration?: number;
  className?: string;
  once?: boolean;
  threshold?: number;
}

const hiddenVariants: Record<AnimationVariant, TargetAndTransition> = {
  fadeUp: { opacity: 0, y: 40 },
  fadeIn: { opacity: 0 },
  fadeLeft: { opacity: 0, x: -50 },
  fadeRight: { opacity: 0, x: 50 },
  scaleIn: { opacity: 0, scale: 0.92 },
  slideUp: { opacity: 0, y: 60 },
};

const visibleVariants: Record<AnimationVariant, TargetAndTransition> = {
  fadeUp: { opacity: 1, y: 0 },
  fadeIn: { opacity: 1 },
  fadeLeft: { opacity: 1, x: 0 },
  fadeRight: { opacity: 1, x: 0 },
  scaleIn: { opacity: 1, scale: 1 },
  slideUp: { opacity: 1, y: 0 },
};

export function ScrollReveal({
  children,
  variant = "fadeUp",
  delay = 0,
  duration = 0.6,
  className = "",
  once = true,
  threshold = 0.15,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once, amount: threshold });

  return (
    <motion.div
      ref={ref}
      initial={hiddenVariants[variant]}
      animate={isInView ? visibleVariants[variant] : hiddenVariants[variant]}
      transition={{
        duration,
        delay,
        ease: [0.25, 0.1, 0.25, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * StaggerContainer — Conteneur pour animer les enfants avec un décalage progressif
 * Utiliser avec StaggerItem pour créer des effets de cascade
 */
interface StaggerContainerProps {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
  once?: boolean;
  threshold?: number;
}

export function StaggerContainer({
  children,
  className = "",
  staggerDelay = 0.1,
  once = true,
  threshold = 0.1,
}: StaggerContainerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once, amount: threshold });

  return (
    <motion.div
      ref={ref}
      initial="hidden"
      animate={isInView ? "visible" : "hidden"}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
  variant?: AnimationVariant;
  duration?: number;
}

export function StaggerItem({
  children,
  className = "",
  variant = "fadeUp",
  duration = 0.5,
}: StaggerItemProps) {
  return (
    <motion.div
      variants={{
        hidden: hiddenVariants[variant],
        visible: {
          ...visibleVariants[variant],
          transition: {
            duration,
            ease: [0.25, 0.1, 0.25, 1],
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * AnimatedCounter — Anime un nombre de 0 à la valeur cible
 * Utilisé pour les statistiques et chiffres clés
 */
interface AnimatedCounterProps {
  target: number;
  suffix?: string;
  prefix?: string;
  className?: string;
  duration?: number;
}

export function AnimatedCounter({
  target,
  suffix = "",
  prefix = "",
  className = "",
  duration = 2,
}: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.5 });

  return (
    <motion.span
      ref={ref}
      className={className}
      initial={{ opacity: 0 }}
      animate={isInView ? { opacity: 1 } : { opacity: 0 }}
    >
      {prefix}
      <motion.span
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        {isInView ? (
          <CountUp target={target} duration={duration} />
        ) : (
          "0"
        )}
      </motion.span>
      {suffix}
    </motion.span>
  );
}

function CountUp({ target, duration }: { target: number; duration: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  return (
    <motion.span
      ref={ref}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      onAnimationStart={() => {
        if (!ref.current) return;
        const start = performance.now();
        const durationMs = duration * 1000;
        const animate = (now: number) => {
          const elapsed = now - start;
          const progress = Math.min(elapsed / durationMs, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const value = Math.round(eased * target);
          if (ref.current) {
            ref.current.textContent = value.toLocaleString("fr-FR");
          }
          if (progress < 1) {
            requestAnimationFrame(animate);
          }
        };
        requestAnimationFrame(animate);
      }}
    >
      0
    </motion.span>
  );
}
