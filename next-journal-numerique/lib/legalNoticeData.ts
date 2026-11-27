export interface LegalNoticeType {
  code: string;
  label: string;
  description: string;
  priceFcf: number;
  order: number;
}

export interface LegalNotice {
  id: string;
  reference: string;
  title: string;
  slug: string;
  noticeType: string;
  noticeTypeLabel: string;
  companyName: string;
  publishDate: string;
  summary: string;
  body: string;
}
