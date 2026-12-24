import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  KeyRound,
  Link2,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import {
  buildInviteDeepLink,
  buildResetDeepLink,
  buildShareInviteUrl,
  LINKS_CONFIG,
} from "./config";

type RouteState =
  | { kind: "invite"; code: string; deepLink: string }
  | { kind: "reset"; deepLink: string; hasToken: boolean }
  | { kind: "home" };

function parseRoute(): RouteState {
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash || "";
  const pathname = window.location.pathname.toLowerCase();

  // 1. Invite link: ?invite=CODE, ?code=CODE, #/invite/CODE, or /invite.html
  const queryInvite = params.get("invite") || params.get("code");
  const hashInviteMatch = hash.match(/^#\/invite\/([^/?#]+)/i);
  const inviteCode = (queryInvite || (hashInviteMatch ? decodeURIComponent(hashInviteMatch[1]) : "")).trim();
  if (inviteCode) {
    const cleanCode = inviteCode.toUpperCase();
    return {
      kind: "invite",
      code: cleanCode,
      deepLink: buildInviteDeepLink(cleanCode),
    };
  }

  // 2. Password reset link: ?reset=1, #/reset-password, /reset.html, or Supabase recovery hash tokens
  const isReset =
    params.has("reset") ||
    params.get("type") === "recovery" ||
    pathname.endsWith("/reset") ||
    pathname.endsWith("/reset-password") ||
    hash.includes("type=recovery") ||
    hash.includes("access_token=") ||
    hash.startsWith("#/reset-password");

  if (isReset) {
    const hasToken =
      hash.includes("access_token=") ||
      hash.includes("type=recovery") ||
      params.has("token_hash") ||
      params.has("code");
    return {
      kind: "reset",
      deepLink: buildResetDeepLink(window.location.search, hash),
      hasToken,
    };
  }

  return { kind: "home" };
}

function TickerStrip({
  text,
  bg = "bg-ink",
  color = "text-acid",
  reverse = false,
  rotate = "",
}: {
  text: string;
  bg?: string;
  color?: string;
  reverse?: boolean;
  rotate?: string;
}) {
  const repeated = Array.from({ length: 10 }, () => text).join("   ✦   ");
  return (
    <div
      className={`w-[110%] -ml-[5%] overflow-hidden border-y-[3px] border-ink py-2.5 ${bg} ${color} ${rotate} select-none`}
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
  const [testCode, setTestCode] = useState("GOA2026");

  // Auto-launch the FinTrack APK when opened on an invite or password reset link.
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

  const cleanTestCode = testCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const testShareUrl = cleanTestCode ? buildShareInviteUrl(cleanTestCode) : LINKS_CONFIG.pagesBaseUrl;
  const testDeepLink = cleanTestCode ? buildInviteDeepLink(cleanTestCode) : `${LINKS_CONFIG.scheme}://`;

  return (
    <div className="min-h-screen bg-halftone overflow-x-hidden flex flex-col">
      {/* Top kinetic strip */}
      <TickerStrip
        text="FINTRACK APK LINKS // ZERO DATABASE // INSTANT REDIRECT"
        bg="bg-ink"
        color="text-acid"
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 relative">
        {/* Decorative floating starbursts */}
        <Starburst className="hidden sm:block absolute -top-2 right-4 w-20 h-20 text-hot pointer-events-none" />
        <Starburst className="hidden sm:block absolute bottom-8 -left-6 w-16 h-16 text-acid pointer-events-none" />

        {/* Header bar */}
        <header className="flex items-center justify-between gap-3 mb-8">
          <a
            href={LINKS_CONFIG.pagesBaseUrl}
            className="sticker sticker-press bg-acid px-4 py-2 inline-flex items-center gap-2 -rotate-1"
          >
            <Zap className="h-5 w-5 fill-ink" strokeWidth={2.5} />
            <span className="font-display font-extrabold text-xl tracking-tight">
              {LINKS_CONFIG.appName}
            </span>
          </a>

          <div className="sticker bg-cobalt text-white px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest rotate-1">
            {LINKS_CONFIG.packageId}
          </div>
        </header>

        {/* ===================== INVITE REDIRECT VIEW ===================== */}
        {route.kind === "invite" && (
          <section className="space-y-6">
            <div className="sticker bg-white p-6 sm:p-8 relative">
              <div className="absolute -top-4 -right-2 sm:right-6 sticker bg-hot text-white px-3 py-1 font-mono text-xs font-bold uppercase rotate-2">
                Split Invite
              </div>

              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-cobalt mb-3">
                <Users className="h-4 w-4" strokeWidth={2.5} />
                <span>{fallbackShown ? "App didn't open?" : "Launching FinTrack APK..."}</span>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-6xl leading-[0.95] tracking-tight mb-4">
                JOIN THE <span className="bg-acid px-2 border-[3px] border-ink inline-block -rotate-1">SPLIT</span> GROUP
              </h1>

              <p className="font-mono text-xs sm:text-sm text-ink/80 max-w-xl mb-6">
                Tap below to jump straight into this group inside FinTrack. If the APK isn't installed yet, copy the invite code and grab the latest build.
              </p>

              {/* Giant invite code plate */}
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
                  <span>Open FinTrack APK</span>
                  <ArrowUpRight className="h-5 w-5" strokeWidth={3} />
                </a>

                <a
                  href={LINKS_CONFIG.apkDownloadUrl}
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
              <span className="shrink-0 opacity-80">Paste code in Split → Join</span>
            </div>
          </section>
        )}

        {/* ===================== PASSWORD RESET VIEW ===================== */}
        {route.kind === "reset" && (
          <section className="space-y-6">
            <div className="sticker bg-white p-6 sm:p-8 relative">
              <div className="absolute -top-4 -right-2 sm:right-6 sticker bg-tangerine text-white px-3 py-1 font-mono text-xs font-bold uppercase -rotate-2">
                Secure Auth
              </div>

              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-hot mb-3">
                <KeyRound className="h-4 w-4" strokeWidth={2.5} />
                <span>{fallbackShown ? "Tap below to continue" : "Opening Reset Screen..."}</span>
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-6xl leading-[0.95] tracking-tight mb-4">
                SET YOUR <span className="bg-hot text-white px-2 border-[3px] border-ink inline-block rotate-1">NEW</span> PASSWORD
              </h1>

              <p className="font-mono text-xs sm:text-sm text-ink/80 max-w-xl mb-6">
                {route.hasToken
                  ? "Your secure Supabase reset token is preserved and ready to hand off directly to your FinTrack APK."
                  : "This will open the Reset Password screen inside FinTrack. If your token expired, request a fresh link from the app."}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                <a
                  href={route.deepLink}
                  className="sticker sticker-press bg-hot text-white px-5 py-4 font-display font-extrabold text-lg uppercase tracking-wide inline-flex items-center justify-center gap-2"
                >
                  <span>Open in FinTrack</span>
                  <ArrowUpRight className="h-5 w-5" strokeWidth={3} />
                </a>

                <a
                  href={LINKS_CONFIG.apkDownloadUrl}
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

        {/* ===================== HOME / LINK HUB VIEW ===================== */}
        {route.kind === "home" && (
          <section className="space-y-8">
            {/* Hero Poster */}
            <div className="sticker shadow-brutal-lg bg-white p-6 sm:p-10 relative overflow-hidden">
              <div className="h-3 w-full bg-checker -mx-6 -mt-6 mb-6 sm:-mx-10 sm:-mt-10 border-b-[3px] border-ink" />

              <div className="inline-flex items-center gap-2 sticker shadow-brutal-sm bg-hot text-white px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest -rotate-1 mb-5">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>Official Redirect Hub</span>
              </div>

              <h1 className="font-display font-extrabold text-5xl sm:text-7xl leading-[0.9] tracking-tight mb-5">
                OPEN IT <br />
                <span className="bg-acid px-2 border-[3px] border-ink inline-block rotate-1 mt-1">
                  DIRECTLY
                </span>{" "}
                <span className="text-cobalt">IN APK.</span>
              </h1>

              <p className="font-mono text-xs sm:text-sm text-ink/80 max-w-xl mb-7 leading-relaxed">
                Clickable HTTPS links for WhatsApp, Telegram &amp; Gmail that blast straight into the{" "}
                <strong className="text-ink">FinTrack Android APK</strong> using{" "}
                <code className="bg-acid/60 px-1.5 py-0.5 border border-ink font-bold">fintrack://</code>{" "}
                deep links. Zero database. Zero Vercel.
              </p>

              <div className="flex flex-wrap gap-3">
                <a
                  href={LINKS_CONFIG.apkDownloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sticker sticker-press bg-cobalt text-white px-6 py-3.5 font-display font-extrabold text-base sm:text-lg uppercase inline-flex items-center gap-2"
                >
                  <Download className="h-5 w-5" strokeWidth={3} />
                  <span>Download Latest APK</span>
                </a>
                <a
                  href={`${LINKS_CONFIG.scheme}://`}
                  className="sticker sticker-press bg-mint text-ink px-6 py-3.5 font-display font-extrabold text-base sm:text-lg uppercase inline-flex items-center gap-2"
                >
                  <span>Launch App</span>
                  <ArrowUpRight className="h-5 w-5" strokeWidth={3} />
                </a>
              </div>
            </div>

            {/* Interactive Deep-Link Builder */}
            <div className="sticker bg-acid p-6 sm:p-8 -rotate-[0.4deg]">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest mb-3">
                <Link2 className="h-4 w-4" strokeWidth={3} />
                <span>Invite Link Generator &amp; Tester</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 mb-4">
                <input
                  type="text"
                  value={testCode}
                  onChange={(e) => setTestCode(e.target.value)}
                  placeholder="Enter invite code (e.g. GOA2026)"
                  maxLength={24}
                  className="border-[3px] border-ink bg-white px-4 py-3 font-mono text-sm sm:text-base font-bold uppercase tracking-wider focus:outline-none focus:ring-0 focus:bg-paper"
                />
                <CopyButton
                  value={testShareUrl}
                  label="Copy HTTPS Link"
                  className="bg-ink text-acid px-5 py-3"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border-[3px] border-ink bg-white p-3">
                  <div className="font-mono text-[10px] font-bold uppercase text-ink/60 mb-1">
                    Shareable HTTPS Link
                  </div>
                  <div className="font-mono text-xs break-all font-bold text-cobalt">
                    {testShareUrl}
                  </div>
                </div>
                <a
                  href={testDeepLink}
                  className="border-[3px] border-ink bg-white hover:bg-paper p-3 flex items-center justify-between gap-2 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-bold uppercase text-ink/60 mb-1">
                      Test APK Deep Link
                    </div>
                    <div className="font-mono text-xs break-all font-bold text-hot">
                      {testDeepLink}
                    </div>
                  </div>
                  <ArrowUpRight className="h-5 w-5 shrink-0" strokeWidth={3} />
                </a>
              </div>
            </div>

            {/* Sticker info grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sticker bg-hot text-white p-5 rotate-1">
                <Users className="h-7 w-7 mb-3" strokeWidth={2.5} />
                <h2 className="font-display font-extrabold text-xl mb-1">Split Invites</h2>
                <p className="font-mono text-xs opacity-95">
                  Use <code>?invite=CODE</code> for clickable WhatsApp &amp; Telegram links.
                </p>
              </div>

              <div className="sticker bg-cobalt text-white p-5 -rotate-1">
                <KeyRound className="h-7 w-7 mb-3" strokeWidth={2.5} />
                <h2 className="font-display font-extrabold text-xl mb-1">Password Reset</h2>
                <p className="font-mono text-xs opacity-95">
                  Preserves full Supabase <code>#access_token</code> hash straight into the APK.
                </p>
              </div>

              <div className="sticker bg-mint text-ink p-5 rotate-[0.8deg]">
                <ShieldCheck className="h-7 w-7 mb-3" strokeWidth={2.5} />
                <h2 className="font-display font-extrabold text-xl mb-1">Zero Database</h2>
                <p className="font-mono text-xs">
                  Pure static React + Vite on GitHub Pages. No secrets, no server, ₹0 cost.
                </p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Bottom counter-scrolling marquee */}
      <TickerStrip
        text="SPLIT SMARTER // TRACK LOCAL // FINTRACK://"
        bg="bg-hot"
        color="text-white"
        reverse
      />

      <footer className="bg-ink text-paper px-4 py-4 font-mono text-[11px] flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>© {new Date().getFullYear()} FinTrack Links · arghya-io/links</span>
        <a
          href={LINKS_CONFIG.githubRepoUrl}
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
