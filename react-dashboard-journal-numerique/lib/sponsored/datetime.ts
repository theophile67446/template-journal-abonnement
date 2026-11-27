/** Date locale (input type=date) → datetime ISO début de journée UTC. */
export function dateInputToIsoStart(dateStr: string): string {
  if (!dateStr) return "";
  return new Date(`${dateStr}T00:00:00.000Z`).toISOString();
}

/** Date locale → datetime ISO fin de journée UTC. */
export function dateInputToIsoEnd(dateStr: string): string {
  if (!dateStr) return "";
  return new Date(`${dateStr}T23:59:59.999Z`).toISOString();
}
