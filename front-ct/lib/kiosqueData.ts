export interface Edition {
  id: string;
  num: string;
  date: string;
  fullDate: Date;
  pages: number;
  price: number;
  coverUrl: string;
  previewUrl: string;
  publication: "Cameroon Tribune" | "Nyanga" | "CT Weekend";
  isPremium: boolean;
  fileSize: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tagline: string;
  icon: any;
  color: string;
  bgLight: string;
  description: string;
  highlights: string[];
  pricing: {
    unit?: number;
    monthly?: number;
    semester?: number;
    annual: number;
  };
  type: "individual" | "team" | "corporate";
  maxUsers: number;
  popular?: boolean;
}