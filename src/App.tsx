import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Globe,
  KeyRound,
  Layers,
  Link2,
  Orbit,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import {
  APPS,
  buildAppDeepLink,
  buildHubShareUrl,
  DEFAULT_APP_ID,
  findAppById,
  HUB_CONFIG,
  type AppEntry,
} from "./config";

type RouteState =
  | { kind: "invite"; app: AppEntry; code: string; deepLink: string }
  | { kind: "reset"; app: AppEntry; deepLink: string; hasToken: boolean }
  | { kind: "generic"; app: AppEntry; path: string; deepLink: string }
  | { kind: "home" };

function parseRoute(): RouteState {
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash || "";
  const pathname = window.location.pathname.toLowerCase();

  // Back-compat FinTrack invite: ?invite=CODE, ?code=CODE, #/invite/CODE
  const queryInvite = params.get("invite") || params.get("code");
  const hashInviteMatch = hash.match(/^#\/invite\/([^/?#]+)/i);
  const inviteCode = (queryInvite || (hashInviteMatch ? decodeURIComponent(hashInviteMatch[1]) : "")).trim();
  if (inviteCode) {
    const app = findAppById(params.get("app")) ?? findAppById(DEFAULT_APP_ID)!;
    const cleanCode = inviteCode.toUpperCase();
    return {
      kind: "invite",
      app,
      code: cleanCode,
      deepLink: buildAppDeepLink(app, `invite/${encodeURIComponent(cleanCode)}`),
    };
  }

  // Back-compat password reset: ?reset=1, #type=recovery, #access_token=...
  const isReset =
    params.has("reset") ||
    params.get("type") === "recovery" ||
    pathname.endsWith("/reset") ||
    pathname.endsWith("/reset-password") ||
    hash.includes("type=recovery") ||
    hash.includes("access_token=") ||
    hash.startsWith("#/reset-password");

  if (isReset) {
    const app = findAppById(params.get("app")) ?? findAppById(DEFAULT_APP_ID)!;
    const hasToken =
      hash.includes("access_token=") ||
      hash.includes("type=recovery") ||
      params.has("token_hash") ||
      params.has("code");
    return {
      kind: "reset",
      app,
      deepLink: buildAppDeepLink(app, "reset-password", window.location.search, hash),
      hasToken,
    };
  }

  // Generic multi-app redirect: ?app=crossd&path=post/123
  const appParam = params.get("app");
  const targetApp = findAppById(appParam);
  if (targetApp) {
    const path = (params.get("path") || "").replace(/^\/+/, "");
    return {
      kind: "generic",
      app: targetApp,
      path,
      deepLink: buildAppDeepLink(targetApp, path, "", hash),
    };
  }

  return { kind: "home" };
}

function TickerStrip({
  text,
  bg = "bg-ink",
  color = "text-acid",
  reverse = false,
}: {
  text: string;
  bg?: string;
  color?: string;
  reverse?: boolean;
}) {
  const repeated = Array.from({ length: 10 }, () => text).join("   ✦   ");
  return (
    <div
      className={`w-[110%] -ml-[5%] overflow-hidden border-y-[3px] border-ink py-2.5 ${bg} ${color} select-none`}
    >
      <div
        className={`flex whitespace-nowrap font-mono text-xs sm:text-sm font-bold tracking-widest uppercase ${
          reverse ? "animate-marquee-rev" : "animate-marquee"
        }`}
      >
        <span className="pr-8">{repeated}</span>
        <span className="pr-8">{repeated}</span>
      </div>
    </div>
  );
}

function Starburst({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`animate-spin-slow ${className}`}
      aria-hidden="true"
    >
      <polygon
        fill="currentColor"
        stroke="#0E0E0E"
        strokeWidth="3"
        points="50,2 60,22 82,12 75,34 98,38 78,52 94,72 71,68 72,92 52,78 36,96 34,72 10,78 22,56 4,42 26,35 18,12 40,22"
      />
    </svg>
  );
}

function CopyButton({
  value,
  label = "Copy",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`sticker sticker-press inline-flex items-center justify-center gap-2 px-4 py-2.5 font-mono text-xs sm:text-sm font-bold uppercase tracking-wider ${className}`}
    >
      {copied ? <Check className="h-4 w-4" strokeWidth={3} /> : <Copy className="h-4 w-4" strokeWidth={2.5} />}
      <span>{copied ? "Copied!" : label}</span>
    </button>
  );
}

export default function App() {
  const route = useMemo(() => parseRoute(), []);
  const [fallbackShown, setFallbackShown] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState<string>(APPS[0].id);
  const [customPath, setCustomPath] = useState<string>(APPS[0].samplePath);

  const selectedApp = useMemo(
    () => findAppById(selectedAppId) ?? APPS[0],
    [selectedAppId],
  );

  // Auto-launch the target app whenever a redirect route is opened.
  useEffect(() => {
    if (route.kind === "home") return;
    const launchTimer = window.setTimeout(() => {
      window.location.href = route.deepLink;
    }, 250);
    const fallbackTimer = window.setTimeout(() => {
      setFallbackShown(true);
    }, 1600);
    return () => {
      window.clearTimeout(launchTimer);
      window.clearTimeout(fallbackTimer);
    };
  }, [route]);

  const handleSelectApp = (app: AppEntry) => {
    setSelectedAppId(app.id);
    setCustomPath(app.samplePath);
  };

  const shareUrl = buildHubShareUrl(selectedApp, customPath);
  const deepLinkPreview = buildAppDeepLink(selectedApp, customPath);

  return (
    <div className="min-h-screen bg-halftone overflow-x-hidden flex flex-col">
      {/* Top kinetic marquee */}
      <TickerStrip
        text="BLUEORBIT LINKS // ONE HUB. EVERY APP. // ZERO DATABASE"
        bg="bg-ink"
        color="text-acid"
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 relative">
        {/* Decorative floating starbursts */}
        <Starburst className="hidden sm:block absolute -top-2 right-4 w-20 h-20 text-cobalt pointer-events-none" />
        <Starburst className="hidden sm:block absolute bottom-8 -left-6 w-16 h-16 text-hot pointer-events-none" />

        {/* Header bar */}
        <header className="flex items-center justify-between gap-3 mb-8">
          <a
            href={HUB_CONFIG.pagesBaseUrl}
            className="sticker sticker-press bg-cobalt text-white px-4 py-2 inline-flex items-center gap-2 -rotate-1"
          >
            <Orbit className="h-5 w-5" strokeWidth={2.5} />
            <span className="font-display font-extrabold text-xl tracking-tight">
              {HUB_CONFIG.hubName}
            </span>
          </a>

          <div className="sticker bg-acid text-ink px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest rotate-1">
            {APPS.length} Apps · Link Hub
          </div>
        </header>

        {/* ===================== INVITE REDIRECT VIEW ===================== */}
        {route.kind === "invite" && (
          <section className="space-y-6">
            <div className="sticker bg-white p-6 sm:p-8 relative">
              <div className="absolute -top-4 -right-2 sm:right-6 sticker bg-hot text-white px-3 py-1 font-mono text-xs font-bold uppercase rotate-2">
                {route.app.name} Invite
              </div>

              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-cobalt mb-3">
                <Users className="h-4 w-4" strokeWidth={2.5} />
                <span>{fallbackShown ? "App didn't open?" : `Launching ${route.app.name}...`}</span>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-6xl leading-[0.95] tracking-tight mb-4">
                JOIN IN <span className="bg-acid px-2 border-[3px] border-ink inline-block -rotate-1">{route.app.name.toUpperCase()}</span>
              </h1>

              <p className="font-mono text-xs sm:text-sm text-ink/80 max-w-xl mb-6">
                Tap below to jump straight into {route.app.name}. If it isn't installed yet, copy the invite code and grab the latest build.
              </p>

              <div className="sticker bg-acid p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 -rotate-[0.5deg]">
                <div>
                  <div className="font-mono text-[11px] font-bold uppercase tracking-widest opacity-80">
                    Invite Code
                  </div>
                  <div className="font-display font-extrabold text-3xl sm:text-5xl tracking-wider break-all">
                    {route.code}
                  </div>
                </div>
                <CopyButton value={route.code} label="Copy Code" className="bg-white text-ink shrink-0" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={route.deepLink}
                  className="sticker sticker-press bg-cobalt text-white px-5 py-4 font-display font-extrabold text-lg uppercase tracking-wide inline-flex items-center justify-center gap-2"
                >
                  <span>Open {route.app.name}</span>
                  <ArrowUpRight className="h-5 w-5" strokeWidth={3} />
                </a>

                <a
                  href={route.app.apkDownloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sticker sticker-press bg-mint text-ink px-5 py-4 font-display font-extrabold text-lg uppercase tracking-wide inline-flex items-center justify-center gap-2"
                >
                  <Download className="h-5 w-5" strokeWidth={3} />
                  <span>Get the APK</span>
                </a>
              </div>
            </div>

            <div className="sticker bg-ink text-acid p-4 font-mono text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="truncate">
                Deep link: <span className="text-white">{route.deepLink}</span>
              </span>
              <span className="shrink-0 opacity-80">via BlueOrbit Links</span>
            </div>
          </section>
        )}

        {/* ===================== PASSWORD RESET VIEW ===================== */}
        {route.kind === "reset" && (
          <section className="space-y-6">
            <div className="sticker bg-white p-6 sm:p-8 relative">
              <div className="absolute -top-4 -right-2 sm:right-6 sticker bg-tangerine text-white px-3 py-1 font-mono text-xs font-bold uppercase -rotate-2">
                {route.app.name} Auth
              </div>

              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-hot mb-3">
                <KeyRound className="h-4 w-4" strokeWidth={2.5} />
                <span>{fallbackShown ? "Tap below to continue" : `Opening ${route.app.name}...`}</span>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-6xl leading-[0.95] tracking-tight mb-4">
                SET YOUR <span className="bg-hot text-white px-2 border-[3px] border-ink inline-block rotate-1">NEW</span> PASSWORD
              </h1>

              <p className="font-mono text-xs sm:text-sm text-ink/80 max-w-xl mb-6">
                {route.hasToken
                  ? `Your secure reset token is preserved and ready to hand off directly to ${route.app.name}.`
                  : `This opens the password reset screen inside ${route.app.name}. If your link expired, request a fresh one in the app.`}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                <a
                  href={route.deepLink}
                  className="sticker sticker-press bg-hot text-white px-5 py-4 font-display font-extrabold text-lg uppercase tracking-wide inline-flex items-center justify-center gap-2"
                >
                  <span>Open {route.app.name}</span>
                  <ArrowUpRight className="h-5 w-5" strokeWidth={3} />
                </a>

                <a
                  href={route.app.apkDownloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sticker sticker-press bg-acid text-ink px-5 py-4 font-display font-extrabold text-lg uppercase tracking-wide inline-flex items-center justify-center gap-2"
                >
                  <Download className="h-5 w-5" strokeWidth={3} />
                  <span>Download APK</span>
                </a>
              </div>

              <div className="border-[3px] border-ink bg-paper p-3 font-mono text-xs flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-cobalt" strokeWidth={2.5} />
                <span>Keep this link private—don't forward password reset URLs to anyone.</span>
              </div>
            </div>
          </section>
        )}

        {/* ===================== GENERIC APP REDIRECT VIEW ===================== */}
        {route.kind === "generic" && (
          <section className="space-y-6">
            <div className="sticker bg-white p-6 sm:p-8 relative">
              <div className={`absolute -top-4 -right-2 sm:right-6 sticker ${route.app.accentBg} ${route.app.accentText} px-3 py-1 font-mono text-xs font-bold uppercase rotate-2`}>
                {route.app.name}
              </div>

              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-cobalt mb-3">
                <Orbit className="h-4 w-4" strokeWidth={2.5} />
                <span>{fallbackShown ? "App didn't open?" : `Launching ${route.app.name}...`}</span>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-6xl leading-[0.95] tracking-tight mb-4">
                OPEN <span className={`${route.app.accentBg} ${route.app.accentText} px-2 border-[3px] border-ink inline-block -rotate-1`}>{route.app.name.toUpperCase()}</span>
              </h1>

              <p className="font-mono text-xs sm:text-sm text-ink/80 max-w-xl mb-6">
                {route.app.tagline}. Tap below to open directly inside the app via BlueOrbit Links.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                <a
                  href={route.deepLink}
                  className="sticker sticker-press bg-cobalt text-white px-5 py-4 font-display font-extrabold text-lg uppercase tracking-wide inline-flex items-center justify-center gap-2"
                >
                  <span>Open {route.app.name}</span>
                  <ArrowUpRight className="h-5 w-5" strokeWidth={3} />
                </a>

                <a
                  href={route.app.apkDownloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sticker sticker-press bg-mint text-ink px-5 py-4 font-display font-extrabold text-lg uppercase tracking-wide inline-flex items-center justify-center gap-2"
                >
                  <Download className="h-5 w-5" strokeWidth={3} />
                  <span>Get App</span>
                </a>
              </div>

              <div className="sticker bg-ink text-acid p-3 font-mono text-xs truncate">
                Deep link: <span className="text-white">{route.deepLink}</span>
              </div>
            </div>
          </section>
        )}

        {/* ===================== BLUEORBIT HOME HUB VIEW ===================== */}
        {route.kind === "home" && (
          <section className="space-y-8">
            {/* Hero Poster */}
            <div className="sticker shadow-brutal-lg bg-white p-6 sm:p-10 relative overflow-hidden">
              <div className="h-3 w-full bg-checker -mx-6 -mt-6 mb-6 sm:-mx-10 sm:-mt-10 border-b-[3px] border-ink" />

              <div className="inline-flex items-center gap-2 sticker shadow-brutal-sm bg-cobalt text-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest -rotate-1 mb-5">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>{HUB_CONFIG.hubName} · {HUB_CONFIG.hubTagline}</span>
              </div>

              <h1 className="font-display font-extrabold text-5xl sm:text-7xl leading-[0.9] tracking-tight mb-5">
                ONE HUB. <br />
                <span className="bg-acid px-2 border-[3px] border-ink inline-block rotate-1 mt-1">
                  EVERY
                </span>{" "}
                <span className="text-hot">APP.</span>
              </h1>

              <p className="font-mono text-xs sm:text-sm text-ink/80 max-w-xl mb-7 leading-relaxed">
                Clickable HTTPS gateway for all <strong className="text-ink">BlueOrbit</strong> apps—turning shared links from WhatsApp, Telegram &amp; Gmail into instant native deep-link launches. Zero database. Zero server.
              </p>

              <div className="flex flex-wrap gap-3">
                <a
                  href="#apps"
                  className="sticker sticker-press bg-cobalt text-white px-6 py-3.5 font-display font-extrabold text-base sm:text-lg uppercase inline-flex items-center gap-2"
                >
                  <Layers className="h-5 w-5" strokeWidth={3} />
                  <span>Browse Apps</span>
                </a>
                <a
                  href="#builder"
                  className="sticker sticker-press bg-acid text-ink px-6 py-3.5 font-display font-extrabold text-base sm:text-lg uppercase inline-flex items-center gap-2"
                >
                  <Link2 className="h-5 w-5" strokeWidth={3} />
                  <span>Build a Link</span>
                </a>
              </div>
            </div>

            {/* Registered Apps Directory */}
            <div id="apps" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight">
                  Connected Apps
                </h2>
                <span className="sticker shadow-brutal-sm bg-ink text-acid px-2.5 py-1 font-mono text-[11px] font-bold uppercase">
                  src/config.ts
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {APPS.map((app, i) => (
                  <div
                    key={app.id}
                    className={`sticker ${app.accentBg} ${app.accentText} p-5 flex flex-col justify-between gap-4 ${
                      i % 2 === 0 ? "-rotate-[0.6deg]" : "rotate-[0.6deg]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-display font-extrabold text-2xl">{app.name}</span>
                        <span className="border-2 border-ink bg-white text-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                          {app.scheme}://
                        </span>
                      </div>
                      <p className="font-mono text-xs opacity-90 mb-2">{app.tagline}</p>
                      <code className="text-[11px] font-mono opacity-80">{app.packageId}</code>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={buildAppDeepLink(app, app.samplePath)}
                        className="sticker sticker-press shadow-brutal-sm bg-white text-ink px-3 py-2 font-mono text-xs font-bold uppercase inline-flex items-center gap-1"
                      >
                        <span>{app.sampleLabel}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={3} />
                      </a>
                      <a
                        href={app.apkDownloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="sticker sticker-press shadow-brutal-sm bg-ink text-white px-3 py-2 font-mono text-xs font-bold uppercase inline-flex items-center gap-1"
                      >
                        <Download className="h-3.5 w-3.5" strokeWidth={2.5} />
                        <span>Get App</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Multi-App Deep-Link Generator */}
            <div id="builder" className="sticker bg-white p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-cobalt">
                <Link2 className="h-4 w-4" strokeWidth={3} />
                <span>Multi-App Link Generator &amp; Tester</span>
              </div>

              {/* App selector pills */}
              <div className="flex flex-wrap gap-2">
                {APPS.map((app) => {
                  const active = app.id === selectedApp.id;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => handleSelectApp(app)}
                      className={`sticker sticker-press shadow-brutal-sm px-3.5 py-1.5 font-mono text-xs font-bold uppercase ${
                        active ? `${app.accentBg} ${app.accentText}` : "bg-paper text-ink"
                      }`}
                    >
                      {app.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
                <input
                  type="text"
                  value={customPath}
                  onChange={(e) => setCustomPath(e.target.value)}
                  placeholder="Path (e.g. invite/GOA2026 or home)"
                  className="border-[3px] border-ink bg-paper px-4 py-3 font-mono text-sm font-bold focus:outline-none focus:bg-white"
                />
                <CopyButton
                  value={shareUrl}
                  label="Copy HTTPS Link"
                  className="bg-ink text-acid px-5 py-3"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border-[3px] border-ink bg-paper p-3">
                  <div className="font-mono text-[10px] font-bold uppercase text-ink/60 mb-1">
                    Shareable HTTPS Link
                  </div>
                  <div className="font-mono text-xs break-all font-bold text-cobalt">
                    {shareUrl}
                  </div>
                </div>
                <a
                  href={deepLinkPreview}
                  className="border-[3px] border-ink bg-paper hover:bg-acid/40 p-3 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold uppercase text-ink/60 mb-1">
                      Test Native Deep Link
                    </div>
                    <div className="font-mono text-xs break-all font-bold text-hot">
                      {deepLinkPreview}
                    </div>
                  </div>
                  <ArrowUpRight className="h-5 w-5 shrink-0" strokeWidth={3} />
                </a>
              </div>
            </div>

            {/* Architecture sticker trio */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sticker bg-cobalt text-white p-5 rotate-1">
                <Globe className="h-7 w-7 mb-3" strokeWidth={2.5} />
                <h3 className="font-display font-extrabold text-xl mb-1">Clickable Links</h3>
                <p className="font-mono text-xs opacity-95">
                  Auto-linked everywhere—WhatsApp, Telegram, Gmail &amp; SMS.
                </p>
              </div>

              <div className="sticker bg-acid text-ink p-5 -rotate-1">
                <Layers className="h-7 w-7 mb-3" strokeWidth={2.5} />
                <h3 className="font-display font-extrabold text-xl mb-1">Multi-App Ready</h3>
                <p className="font-mono text-xs">
                  Add any new app in <code>src/config.ts</code> and it works instantly.
                </p>
              </div>

              <div className="sticker bg-mint text-ink p-5 rotate-[0.8deg]">
                <ShieldCheck className="h-7 w-7 mb-3" strokeWidth={2.5} />
                <h3 className="font-display font-extrabold text-xl mb-1">Zero Database</h3>
                <p className="font-mono text-xs">
                  Pure static React + Vite on GitHub Pages. No backend, ₹0 cost.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Bottom counter-scrolling marquee */}
      <TickerStrip
        text="BLUEORBIT // FINTRACK // CROSSD. // MORE COMING SOON"
        bg="bg-hot"
        color="text-white"
        reverse
      />

      <footer className="bg-ink text-paper px-4 py-4 font-mono text-[11px] flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>© {new Date().getFullYear()} BlueOrbit Links · arghya-io/links</span>
        <a
          href={HUB_CONFIG.githubRepoUrl}
          target="_blank"
          rel="noreferrer"
          className="text-acid hover:underline inline-flex items-center gap-1"
        >
          <span>GitHub Repo</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </footer>
    </div>
  );
}
