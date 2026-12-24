import { Link } from "react-router-dom";
import { ArrowRight, Lock, Sparkles, Zap } from "lucide-react";
import { APPS_CATALOG } from "../lib/appsCatalog";

export default function Landing() {
  return (
    <div className="min-h-dvh pb-12">
      {/* Top Electric Marquee Bar */}
      <div className="overflow-hidden border-b-[3px] border-[#0a0a0d] bg-[#c6ff00] py-2">
        <div className="marquee-track font-mono text-xs font-bold uppercase tracking-widest text-[#0a0a0d]">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="mx-6 inline-flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 fill-current" />
              BlueOrbit Originals
              <span className="opacity-50">•</span>
              Verified Android APKs
              <span className="opacity-50">•</span>
              Zero Adware
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[680px] px-4 pt-8 space-y-8">
        {/* Hero Masthead */}
        <header className="relative animate-pop-in">
          <div className="flex items-center justify-between gap-3 mb-4">
            <span className="max-badge bg-[#00f0ff] text-[#0a0a0d]">
              <Sparkles className="h-3 w-3" />
              Official Hub
            </span>
            <Link
              to="/admin"
              aria-label="Admin panel"
              className="max-badge bg-white text-[#0a0a0d] hover:bg-[#ffd600] transition-colors"
            >
              <Lock className="h-3 w-3" />
              Admin
            </Link>
          </div>

          <div className="max-card bg-[#7c3aed] p-6 sm:p-8 text-white relative overflow-hidden">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full border-[3px] border-[#0a0a0d] bg-[#ffd600]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-6 right-16 h-16 w-16 rotate-12 border-[3px] border-[#0a0a0d] bg-[#ff2e93]"
            />

            <div className="relative z-10 space-y-3">
              <h1 className="font-display text-[2.85rem] sm:text-[3.75rem] leading-[0.95] tracking-tight drop-shadow-[4px_4px_0px_#0a0a0d]">
                BLUE
                <span className="text-[#c6ff00]">ORBIT</span>
              </h1>
              <p className="max-w-md text-sm sm:text-base font-medium leading-snug text-white/95">
                Independent apps crafted with bold design, direct APK drops, and full Android permission transparency.
              </p>
            </div>
          </div>
        </header>

        {/* Our Apps Section */}
        <section aria-label="Our Apps" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl sm:text-3xl tracking-tight">
              OUR <span className="bg-[#ffd600] px-2 border-[2px] border-[#0a0a0d] shadow-[3px_3px_0px_#0a0a0d]">APPS</span>
            </h2>
            <span className="font-mono text-xs font-bold uppercase text-[#0a0a0d]/70">
              {APPS_CATALOG.length} Listed
            </span>
          </div>

          <div className="space-y-4">
            {APPS_CATALOG.map((app, index) => {
              const isLive = app.status === "live";

              const cardContent = (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
                  <div className="flex items-start gap-4 min-w-0">
                    <div
                      style={{ backgroundColor: app.accentColor }}
                      className="grid h-14 w-14 shrink-0 place-items-center rounded-xl border-[3px] border-[#0a0a0d] shadow-[4px_4px_0px_#0a0a0d] font-display text-xl text-[#0a0a0d]"
                    >
                      {app.initials}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0a0a0d]/50">
                          0{index + 1}
                        </span>
                        <h3 className="font-display text-2xl leading-none">{app.name}</h3>
                        <span
                          className={`max-badge ${
                            isLive
                              ? "bg-[#c6ff00] text-[#0a0a0d]"
                              : "bg-[#ff2e93] text-white pulse-coming"
                          }`}
                        >
                          {app.badgeText}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#0a0a0d]/80 leading-snug">
                        {app.tagline}
                      </p>
                      <p className="font-mono text-[11px] font-bold text-[#0a0a0d]/50">
                        {app.packageName}
                      </p>
                    </div>
                  </div>

                  {isLive ? (
                    <div className="shrink-0 inline-flex items-center gap-2 rounded-xl border-[3px] border-[#0a0a0d] bg-[#00f0ff] px-4 py-2.5 text-sm font-bold shadow-[4px_4px_0px_#0a0a0d]">
                      Open
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  ) : (
                    <span className="shrink-0 font-mono text-xs font-bold uppercase text-[#ff2e93]">
                      Stay tuned ⚡
                    </span>
                  )}
                </div>
              );

              if (isLive) {
                return (
                  <Link
                    key={app.slug}
                    to={`/apps/${app.slug}`}
                    className="block max-card max-card-interactive rounded-2xl animate-pop-in"
                    style={{ animationDelay: `${index * 80}ms` }}
                  >
                    {cardContent}
                  </Link>
                );
              }

              return (
                <div
                  key={app.slug}
                  className="max-card rounded-2xl opacity-90 bg-[#fff5fa] animate-pop-in"
                  style={{ animationDelay: `${index * 80}ms` }}
                >
                  {cardContent}
                </div>
              );
            })}
          </div>
        </section>

        <footer className="pt-4 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-[#0a0a0d]/60">
          Built by BlueOrbit · Direct APKs · Transparent Permissions
        </footer>
      </div>
    </div>
  );
}
