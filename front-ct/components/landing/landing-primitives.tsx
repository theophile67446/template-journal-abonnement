import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function LandingMesh({
  variant = "dark",
  className,
}: {
  variant?: "dark" | "light" | "warm";
  className?: string;
}) {
  const bg =
    variant === "dark"
      ? "bg-[#0b1120]"
      : variant === "warm"
        ? "bg-ct-warm"
        : "bg-white";
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", bg, className)}>
      <div className="absolute -left-32 top-0 h-[420px] w-[420px] rounded-full bg-ct-green/20 blur-[120px]" />
      <div className="absolute -right-20 bottom-0 h-[360px] w-[360px] rounded-full bg-ct-gold/15 blur-[100px]" />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 0)",
          backgroundSize: "32px 32px",
        }}
      />
    </div>
  );
}

export function LandingEyebrow({
  children,
  light,
}: {
  children: React.ReactNode;
  light?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide",
        light
          ? "border-white/15 bg-white/8 text-ct-gold"
          : "border-ct-green/20 bg-ct-green/5 text-ct-green"
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

export function LandingSectionHeader({
  eyebrow,
  title,
  description,
  align = "center",
  light,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  light?: boolean;
}) {
  return (
    <div
      className={cn(
        "mb-14 max-w-3xl",
        align === "center" && "mx-auto text-center",
        align === "left" && "text-left"
      )}
    >
      {eyebrow && (
        <div className={cn("mb-4", align === "center" && "flex justify-center")}>
          <LandingEyebrow light={light}>{eyebrow}</LandingEyebrow>
        </div>
      )}
      <h2
        className={cn(
          "font-serif text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-[2.75rem]",
          light ? "text-white" : "text-foreground"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-4 text-base leading-relaxed sm:text-lg",
            light ? "text-white/65" : "text-muted-foreground"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}

export function LandingPrimaryButton({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "outline-light";
}) {
  const styles = {
    primary:
      "bg-ct-green text-white shadow-lg shadow-ct-green/25 hover:bg-ct-green-dark",
    secondary:
      "bg-ct-gold text-ct-green-dark shadow-lg shadow-ct-gold/20 hover:brightness-95",
    "outline-light":
      "border border-white/25 bg-white/5 text-white backdrop-blur-sm hover:bg-white/10",
  };
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold transition-all duration-200",
        styles[variant]
      )}
    >
      {children}
      <ArrowRight className="h-4 w-4 opacity-80" />
    </Link>
  );
}

export function LandingContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-5 lg:px-8", className)}>{children}</div>
  );
}

export function LandingCard({
  children,
  className,
  highlighted,
}: {
  children: React.ReactNode;
  className?: string;
  highlighted?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-card p-6 shadow-sm transition-all duration-300 hover:shadow-md lg:p-8",
        highlighted
          ? "border-ct-green/40 shadow-ct-green/10 ring-1 ring-ct-green/20"
          : "border-border/80",
        className
      )}
    >
      {highlighted && (
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-ct-green via-ct-gold to-ct-green" />
      )}
      {children}
    </div>
  );
}
