/** Résolution digital / PDF depuis le libellé d'offre (partagé client + serveur). */

export function resolveOfferEntitlements(
  offerName: string,
  offerDescription = ""
): { coversDigital: boolean; coversPdf: boolean } {
  const text = `${offerName} ${offerDescription}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (/integral|integrale|combine|complet/.test(text)) {
    return { coversDigital: true, coversPdf: true };
  }

  const hasDigital = /article|numerique|digital|premium|lecture/.test(text);
  const hasPdf = /kiosque|pdf|journal|edition/.test(text);

  if (hasDigital && hasPdf) return { coversDigital: true, coversPdf: true };
  if (hasDigital) return { coversDigital: true, coversPdf: false };
  if (hasPdf) return { coversDigital: false, coversPdf: true };

  return { coversDigital: false, coversPdf: true };
}
