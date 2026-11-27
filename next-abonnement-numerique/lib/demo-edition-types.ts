/** Données édition démo partagées serveur ↔ client. */
export type DemoEditionPayload = {
  id: string;
  title: string;
  date: string;
  type: string;
  typeLabel: string;
  coverUrl: string;
  pdfUrl: string;
  pageCount: number;
};
