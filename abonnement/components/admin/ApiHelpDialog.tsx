"use client";

import { useState } from "react";
import { HelpCircle, ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type DocStep = {
  title: string;
  body: string;
  link?: { href: string; label: string };
  code?: string;
};

export type ApiDocContent = {
  title: string;
  intro: string;
  prerequisites?: string[];
  steps: DocStep[];
  troubleshooting?: { problem: string; solution: string }[];
  links?: { href: string; label: string }[];
};

export function ApiHelpDialog({
  doc,
  size = "sm",
  className,
}: {
  doc: ApiDocContent;
  size?: "sm" | "md";
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex items-center justify-center rounded-md text-muted-foreground/70 transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          size === "sm" ? "h-6 w-6" : "h-8 w-8",
          className
        )}
        aria-label={`Aide : comment configurer ${doc.title}`}
        title={`Aide : comment configurer ${doc.title}`}
      >
        <HelpCircle className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-ct-green" />
              {doc.title}
            </DialogTitle>
            <DialogDescription>{doc.intro}</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2 text-sm">
            {doc.prerequisites && doc.prerequisites.length > 0 && (
              <section className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-amber-800">
                  Prérequis
                </div>
                <ul className="list-disc space-y-1 pl-5 text-amber-900">
                  {doc.prerequisites.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </section>
            )}

            <section>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Étapes
              </h3>
              <ol className="space-y-3">
                {doc.steps.map((step, i) => (
                  <li key={i} className="rounded-lg border border-border bg-card p-3">
                    <div className="flex items-start gap-2">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ct-green/10 text-[11px] font-semibold text-ct-green">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium text-foreground">{step.title}</div>
                        <p className="mt-0.5 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                          {step.body}
                        </p>
                        {step.code && (
                          <pre className="mt-2 overflow-x-auto rounded-md bg-secondary/60 p-2 text-[11px] leading-relaxed text-foreground">
                            <code>{step.code}</code>
                          </pre>
                        )}
                        {step.link && (
                          <a
                            href={step.link.href}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-ct-green hover:underline"
                          >
                            {step.link.label}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {doc.troubleshooting && doc.troubleshooting.length > 0 && (
              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Dépannage
                </h3>
                <div className="space-y-2">
                  {doc.troubleshooting.map((t, i) => (
                    <div key={i} className="rounded-lg border border-border bg-secondary/30 p-3">
                      <div className="text-xs font-semibold text-foreground">{t.problem}</div>
                      <p className="mt-1 text-xs text-muted-foreground">{t.solution}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {doc.links && doc.links.length > 0 && (
              <section>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Liens utiles
                </h3>
                <ul className="space-y-1">
                  {doc.links.map((l, i) => (
                    <li key={i}>
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 text-xs text-ct-green hover:underline"
                      >
                        {l.label}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
