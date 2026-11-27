import { createEmptyAppData, type AppDataState } from "@/lib/data";

const platformStateEndpoint = "/api/platform-state";

export async function fetchPlatformState(): Promise<{
    data: AppDataState;
    source?: string;
}> {
    const response = await fetch(platformStateEndpoint, {
        method: "GET",
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error(`Impossible de charger l'etat applicatif (${response.status}).`);
    }

    const payload = (await response.json()) as {
        data?: AppDataState | null;
        source?: string;
    };
    return {
        data: payload.data ?? createEmptyAppData(),
        source: payload.source,
    };
}

export async function savePlatformState(data: AppDataState): Promise<void> {
    const response = await fetch(platformStateEndpoint, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ data }),
    });

    if (!response.ok) {
        throw new Error(`Impossible de sauvegarder l'etat applicatif (${response.status}).`);
    }
}