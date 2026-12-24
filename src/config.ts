/**
 * Single place to configure your APK deep-link scheme and download URL.
 * Update APK_DOWNLOAD_URL once you publish your first GitHub Release APK.
 */
export const LINKS_CONFIG = {
  appName: "FinTrack",
  scheme: "fintrack",
  packageId: "com.fintrack.app",
  pagesBaseUrl: "https://arghya-io.github.io/links/",
  apkDownloadUrl: "https://github.com/arghya-io/fin_tracker/releases/latest",
  githubRepoUrl: "https://github.com/arghya-io/links",
} as const;

export function buildInviteDeepLink(code: string): string {
  return `${LINKS_CONFIG.scheme}://invite/${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function buildShareInviteUrl(code: string): string {
  return `${LINKS_CONFIG.pagesBaseUrl}?invite=${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function buildResetDeepLink(search: string, hash: string): string {
  const cleanSearch = search && search !== "?" ? search : "";
  const cleanHash = hash && hash !== "#" ? hash : "";
  return `${LINKS_CONFIG.scheme}://reset-password${cleanSearch}${cleanHash}`;
}
