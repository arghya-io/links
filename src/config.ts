/**
 * BlueOrbit Links — Central multi-app deep-link registry.
 * Add any new APK/app below and it automatically shows up in the hub directory
 * and works with:
 *   https://arghya-io.github.io/links/?app=<id>&path=<deep/path>
 *   https://arghya-io.github.io/links/<id>/<deep/path>
 */
export const HUB_CONFIG = {
  hubName: "BlueOrbit",
  hubTagline: "Central App Redirect Hub",
  pagesBaseUrl: "https://arghya-io.github.io/links/",
  githubRepoUrl: "https://github.com/arghya-io/links",
} as const;

export interface AppEntry {
  id: string;
  name: string;
  tagline: string;
  scheme: string;
  packageId: string;
  apkDownloadUrl: string;
  accentBg: string;
  accentText: string;
  samplePath: string;
  sampleLabel: string;
}

export const APPS: AppEntry[] = [
  {
    id: "fintrack",
    name: "FinTrack",
    tagline: "Personal finance & Split groups APK",
    scheme: "fintrack",
    packageId: "com.fintrack.app",
    apkDownloadUrl: "https://github.com/arghya-io/fin_tracker/releases/latest",
    accentBg: "bg-acid",
    accentText: "text-ink",
    samplePath: "invite/GOA2026",
    sampleLabel: "Split Invite",
  },
  {
    id: "crossd",
    name: "crossd.",
    tagline: "College social network app",
    scheme: "crossd",
    packageId: "app.crossd.mobile",
    apkDownloadUrl: "https://github.com/arghya-io",
    accentBg: "bg-hot",
    accentText: "text-white",
    samplePath: "home",
    sampleLabel: "Open Feed",
  },
];

export const DEFAULT_APP_ID = "fintrack";

export function findAppById(id: string | null | undefined): AppEntry | undefined {
  if (!id) return undefined;
  const clean = id.trim().toLowerCase();
  return APPS.find((a) => a.id === clean);
}

export function buildAppDeepLink(app: AppEntry, path: string, search = "", hash = ""): string {
  const cleanPath = path.replace(/^\/+/, "");
  const cleanSearch = search && search !== "?" ? search : "";
  const cleanHash = hash && hash !== "#" ? hash : "";
  return `${app.scheme}://${cleanPath}${cleanSearch}${cleanHash}`;
}

export function buildHubShareUrl(app: AppEntry, path: string): string {
  const cleanPath = path.replace(/^\/+/, "");
  if (app.id === "fintrack" && /^invite\//i.test(cleanPath)) {
    const code = cleanPath.replace(/^invite\//i, "");
    return `${HUB_CONFIG.pagesBaseUrl}?invite=${encodeURIComponent(code.toUpperCase())}`;
  }
  const params = new URLSearchParams({ app: app.id });
  if (cleanPath) params.set("path", cleanPath);
  return `${HUB_CONFIG.pagesBaseUrl}?${params.toString()}`;
}
