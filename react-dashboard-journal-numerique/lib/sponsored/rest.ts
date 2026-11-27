import "server-only";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";

export async function strapiRestFetch(
  token: string,
  pathWithQuery: string,
  init?: RequestInit
): Promise<Response> {
  const path = pathWithQuery.startsWith("/") ? pathWithQuery : `/${pathWithQuery}`;
  return fetch(`${STRAPI}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.headers as Record<string, string> | undefined),
    },
    cache: "no-store",
  });
}

export async function strapiRestGet(token: string, pathWithQuery: string) {
  return strapiRestFetch(token, pathWithQuery, { method: "GET" });
}

export async function strapiRestPut(
  token: string,
  path: string,
  data: Record<string, unknown>
) {
  return strapiRestFetch(token, path, {
    method: "PUT",
    body: JSON.stringify({ data }),
  });
}
