export interface AppCatalogEntry {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  highlights: string[];
  packageName: string;
  accentColor: string;
  badgeText: string;
  initials: string;
  status: "live" | "coming_soon";
}

export const APPS_CATALOG: AppCatalogEntry[] = [
  {
    slug: "fintrack",
    name: "FinTrack",
    tagline: "Personal money, budgets & Splitwise-style group bills in one clean Android app.",
    description:
      "FinTrack tracks your monthly income, expenses, budgets, and personal debts alongside group expense splitting with friends—built for speed, zero ads, and transparent Android permissions.",
    highlights: [
      "Personal income, expenses, budgets & monthly carry-forward balance",
      "Splitwise-style group bills, settlements, and audit history",
      "Direct friend chat with real-time unread badges",
      "SpendSense AI spending summaries & one-tap JSON backups",
      "Clean Android manifest — zero SMS or notification-listener access",
    ],
    packageName: "com.fintrack.app",
    accentColor: "#c6ff00",
    badgeText: "Live APK",
    initials: "FT",
    status: "live",
  },
  {
    slug: "crossd",
    name: "Crossd",
    tagline: "Campus social network built for real college circles.",
    description:
      "Crossd is our upcoming social platform designed around campus communities, events, opportunities, and real-time conversations.",
    highlights: [],
    packageName: "app.crossd",
    accentColor: "#ff2e93",
    badgeText: "Coming Soon",
    initials: "CR",
    status: "coming_soon",
  },
];
