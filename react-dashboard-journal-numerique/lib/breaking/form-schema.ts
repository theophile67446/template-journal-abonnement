import { z } from "zod";

function isValidUrl(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("/")) return true;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export const breakingNewsFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Le titre est obligatoire")
      .max(200, "Maximum 200 caractères"),
    externalUrl: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.externalUrl && !isValidUrl(data.externalUrl)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["externalUrl"],
        message: "URL invalide (https://… ou chemin /…)",
      });
    }
  });

export type BreakingNewsFormValues = z.infer<typeof breakingNewsFormSchema>;
