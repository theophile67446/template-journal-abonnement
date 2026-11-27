export async function trashOrganizationRequest(organizationId: string) {
  const response = await fetch(
    `/api/admin/organizations/${encodeURIComponent(organizationId)}/trash`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }
  );
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.ok) {
    throw new Error(body?.error || "Mise en corbeille impossible.");
  }
  return body as { ok: true; deletedAt: string; organizationId: string };
}

export async function restoreOrganizationRequest(organizationId: string) {
  const response = await fetch(
    `/api/admin/organizations/${encodeURIComponent(organizationId)}/restore`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }
  );
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.ok) {
    throw new Error(body?.error || "Restauration impossible.");
  }
  return body;
}
