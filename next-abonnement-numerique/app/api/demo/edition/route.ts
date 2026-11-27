import { NextResponse } from "next/server";
import { getDemoEditionPayload } from "@/lib/demo-edition";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const edition = await getDemoEditionPayload();

    if (!edition) {
      return NextResponse.json(
        { error: "Aucune édition disponible." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { edition },
      {
        headers: {
          "Cache-Control": "public, max-age=300",
        },
      }
    );
  } catch (error) {
    const message =
      error instanceof Error && error.name === "AbortError"
        ? "Strapi met trop de temps à répondre."
        : "Impossible de contacter Strapi.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
