"use client";

import { useMemo } from "react";
import { truncateHtmlParagraphs } from "@/lib/article-body";

type ArticleBodyProps = {
  html: string;
  theme?: "light" | "sepia" | "dark";
  fontSize?: "normal" | "large" | "extra";
  /** Limite aux N premiers paragraphes (aperçu premium). */
  maxParagraphs?: number;
  className?: string;
};

const themeText: Record<NonNullable<ArticleBodyProps["theme"]>, string> = {
  light: "text-[#1D2939]",
  sepia: "text-[#5F4B32]",
  dark: "text-gray-300",
};

const themeDropCap: Record<NonNullable<ArticleBodyProps["theme"]>, string> = {
  light: "[&_p:first-of-type]:first-letter:text-[#066833]",
  sepia: "[&_p:first-of-type]:first-letter:text-[#8C6D46]",
  dark: "[&_p:first-of-type]:first-letter:text-[#0A8A43]",
};

const fontSizeClass: Record<NonNullable<ArticleBodyProps["fontSize"]>, string> = {
  normal: "text-[17px] sm:text-lg",
  large: "text-xl sm:text-2xl",
  extra: "text-2xl sm:text-3xl",
};

const proseClass = [
  "article-body font-serif leading-[1.75]",
  "[&_p]:mb-7 [&_p]:leading-[1.75]",
  "[&_p:first-of-type]:first-letter:float-left [&_p:first-of-type]:first-letter:mr-3",
  "[&_p:first-of-type]:first-letter:mt-1 [&_p:first-of-type]:first-letter:text-5xl",
  "[&_p:first-of-type]:first-letter:font-bold [&_p:first-of-type]:first-letter:font-serif",
  "[&_p:first-of-type]:first-letter:leading-none",
  "[&_h1]:text-3xl [&_h1]:font-bold [&_h1]:mb-5 [&_h1]:mt-10 [&_h1]:font-sans",
  "[&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mb-4 [&_h2]:mt-8 [&_h2]:font-sans",
  "[&_h3]:text-xl [&_h3]:font-bold [&_h3]:mb-3 [&_h3]:mt-6 [&_h3]:font-sans",
  "[&_strong]:font-bold [&_em]:italic [&_u]:underline [&_s]:line-through",
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-6",
  "[&_li]:mb-2 [&_li>p]:mb-2",
  "[&_blockquote]:border-l-4 [&_blockquote]:border-[#0A8A43] [&_blockquote]:pl-4",
  "[&_blockquote]:italic [&_blockquote]:my-6 [&_blockquote]:text-[#475467]",
  "[&_a]:text-[#0A8A43] [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-[#066833]",
  "[&_hr]:my-10 [&_hr]:border-gray-200",
  "[&_mark]:bg-[#E8C21A]/30 [&_mark]:px-0.5",
  "[&_code]:rounded [&_code]:bg-gray-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-sm",
  "[&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-gray-100 [&_pre]:p-4 [&_pre]:text-sm",
  "[&_table]:my-8 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm",
  "[&_th]:border [&_th]:border-gray-200 [&_th]:bg-gray-50 [&_th]:p-2 [&_th]:text-left [&_th]:font-bold",
  "[&_td]:border [&_td]:border-gray-200 [&_td]:p-2 [&_td]:align-top",
  "[&_img]:my-6 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg",
  "[&_img[data-align=left],&_img.align-left]:float-left [&_img[data-align=left],&_img.align-left]:mr-4",
  "[&_img[data-align=left],&_img.align-left]:mb-4 [&_img[data-align=left],&_img.align-left]:max-w-[45%]",
  "[&_img[data-align=right],&_img.align-right]:float-right [&_img[data-align=right],&_img.align-right]:ml-4",
  "[&_img[data-align=right],&_img.align-right]:mb-4 [&_img[data-align=right],&_img.align-right]:max-w-[45%]",
  "[&_img[data-align=center],&_img.align-center]:mx-auto [&_img[data-align=center],&_img.align-center]:block",
  "[&_img[data-align=full],&_img.align-full]:w-full [&_img[data-align=full],&_img.align-full]:max-w-none",
  "after:content-[''] after:table after:clear-both",
].join(" ");

export default function ArticleBody({
  html,
  theme = "light",
  fontSize = "normal",
  maxParagraphs,
  className = "",
}: ArticleBodyProps) {
  const renderedHtml = useMemo(() => {
    if (!html?.trim()) return "";
    if (typeof maxParagraphs === "number") {
      return truncateHtmlParagraphs(html, maxParagraphs).html;
    }
    return html;
  }, [html, maxParagraphs]);

  if (!renderedHtml) return null;

  return (
    <div
      className={`${proseClass} ${fontSizeClass[fontSize]} ${themeText[theme]} ${themeDropCap[theme]} ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
      suppressHydrationWarning
    />
  );
}
