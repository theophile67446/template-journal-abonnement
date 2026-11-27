export type TenderStatus = "Ouvert" | "En évaluation" | "Attribué" | "Clos";

export interface Tender {
  id: string;
  reference: string;
  title: string;
  slug: string;
  organization: string;
  sector: string;
  publishDate: string;
  deadline: string;
  location: string;
  status: TenderStatus;
  description: string;
  estimatedAmount: string;
  documentsUrl?: string;
  contactEmail?: string;
  documentUrl?: string;
}
