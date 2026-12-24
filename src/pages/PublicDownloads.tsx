import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Download,
  ShieldCheck,
  ShieldAlert,
  Ban,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Lock,
  Smartphone,
  Calendar,
} from "lucide-react";
import { supabase, isConfigured, type ApkRelease } from "../lib/supabase";
import { describePermission, formatBytes, sdkLabel } from "../lib/apkParser";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function PublicDownloads() {
  const [releases, setReleases] = useState<ApkRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});
  const [expandedPerms, setExpandedPerms] = useState<Record<string, boolean>>({});
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  };

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    let mounted = true;
    (async () => {
      setLoading(true);
      const { data, error: err } = await supabase
        .from("apk_releases")
        .select("*")
        .order("released_at", { ascending: false });
      if (!mounted) return;
      if (err) {
        setError(err.message);
      } else {
        setReleases((data as ApkRelease[]) || []);
      }
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const groupedApps = useMemo(() => {
    const map = new Map<string, ApkRelease[]>();
    for (const r of releases) {
      const list = map.get(r.app_slug) || [];
      list.push(r);
      map.set(r.app_slug, list);
    }
    return Array.from(map.entries()).map(([slug, items]) => {
      const active = items.find((i) => i.status === "active") || null;
      const history = items.filter((i) => i.id !== active?.id);
      const headline = active || items[0];
      return { slug, headline, active, history };
    });
  }, [releases]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-[520px] px-4 py-6 space-y-5">
        {/* Editorial Header */}
        <header className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <p className="kicker">BlueOrbit</p>
            <h1 className="font-editorial text-[2rem] leading-none mt-0.5">App Releases</h1>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to="/admin"
              aria-label="Admin panel"
              className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground transition-colors"
            >
              <Lock className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {!isConfigured && (
          <div className="ledger-panel p-4 text-xs text-muted-foreground space-y-1">
            <p className="font-semibold text-foreground">Supabase not connected yet</p>
            <p>
              Set <code className="font-mono">VITE_SUPABASE_URL</code> and{" "}
              <code className="font-mono">VITE_SUPABASE_PUBLISHABLE_KEY</code> in Vercel Environment Variables.
            </p>
          </div>
        )}

        {loading && (
          <div className="space-y-3">
            <div className="ledger-panel h-44 animate-pulse bg-muted/40" />
            <div className="ledger-panel h-24 animate-pulse bg-muted/40" />
          </div>
        )}

        {error && (
          <div className="ledger-panel border-destructive/40 p-4 text-xs text-destructive">
            Could not load releases: {error}
          </div>
        )}

        {!loading && !error && isConfigured && groupedApps.length === 0 && (
          <div className="ledger-panel p-8 text-center space-y-2">
            <Smartphone className="mx-auto h-7 w-7 text-muted-foreground" />
            <p className="font-editorial text-xl">No apps published yet</p>
            <p className="text-xs text-muted-foreground">
              Upload your first APK from the{" "}
              <Link to="/admin" className="text-primary underline">
                admin panel
              </Link>
              .
            </p>
          </div>
        )}

        {/* App Release Cards */}
        <div className="space-y-4">
          {groupedApps.map(({ slug, headline, active, history }) => {
            const permsOpen = Boolean(expandedPerms[slug]);
            const histOpen = Boolean(expandedHistory[slug]);
            const perms = headline.permissions || [];
            const hasSensitive = perms.some((p) => describePermission(p).sensitive);

            return (
              <section key={slug} className="ledger-panel overflow-hidden">
                {/* Top App Meta */}
                <div className="p-4 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {headline.icon_url ? (
                        <img
                          src={headline.icon_url}
                          alt={headline.app_name}
                          className="h-11 w-11 rounded-xl border border-border object-cover shrink-0"
                        />
                      ) : (
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-primary/15 font-editorial text-xl text-primary">
                          {headline.app_name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h2 className="font-editorial text-[1.45rem] leading-tight truncate">
                          {headline.app_name}
                        </h2>
                        <p className="font-mono text-[10.5px] text-muted-foreground truncate">
                          {headline.package_name}
                        </p>
                      </div>
                    </div>

                    {active ? (
                      <span className="shrink-0 rounded-full border border-success/35 bg-success/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-success">
                        v{active.version_name}
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-full border border-destructive/35 bg-destructive/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-destructive">
                        Disabled
                      </span>
                    )}
                  </div>

                  {/* Specs Strip */}
                  <div className="grid grid-cols-3 divide-x divide-border rounded-lg border border-border bg-muted/25 text-center">
                    <div className="px-2 py-2">
                      <p className="kicker">Version</p>
                      <p className="font-mono text-xs font-medium mt-0.5">
                        {headline.version_name} ({headline.version_code})
                      </p>
                    </div>
                    <div className="px-2 py-2">
                      <p className="kicker">Size</p>
                      <p className="font-mono text-xs font-medium mt-0.5">
                        {headline.file_size_bytes > 0 ? formatBytes(headline.file_size_bytes) : "—"}
                      </p>
                    </div>
                    <div className="px-2 py-2">
                      <p className="kicker">Updated</p>
                      <p className="font-mono text-xs font-medium mt-0.5">
                        {formatDate(headline.released_at)}
                      </p>
                    </div>
                  </div>

                  {headline.min_sdk && (
                    <p className="font-mono text-[10.5px] text-muted-foreground">
                      Requires {sdkLabel(headline.min_sdk)}
                      {headline.target_sdk ? ` · Targets ${sdkLabel(headline.target_sdk)}` : ""}
                    </p>
                  )}

                  {headline.changelog && (
                    <div className="rounded-lg border border-border/80 bg-muted/20 px-3 py-2.5">
                      <p className="kicker mb-1">What's New</p>
                      <p className="text-xs leading-relaxed text-foreground/90 whitespace-pre-line">
                        {headline.changelog}
                      </p>
                    </div>
                  )}

                  {/* Download CTA */}
                  {active && active.apk_url ? (
                    <a
                      href={active.apk_url}
                      download
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                    >
                      <Download className="h-4 w-4" />
                      Download APK v{active.version_name}
                    </a>
                  ) : (
                    <div className="flex items-center justify-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive">
                      <Ban className="h-4 w-4" />
                      <span>
                        No active build — latest version is Disabled / Deprecated
                      </span>
                    </div>
                  )}
                </div>

                {/* Permissions Accordion */}
                <div className="border-t border-border">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPerms((p) => ({ ...p, [slug]: !p[slug] }))
                    }
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-muted/25 transition-colors"
                  >
                    <span className="flex items-center gap-2 font-medium">
                      {hasSensitive ? (
                        <ShieldAlert className="h-3.5 w-3.5 text-warning" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5 text-success" />
                      )}
                      Permissions required ({perms.length})
                    </span>
                    {permsOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </button>

                  {permsOpen && (
                    <div className="divide-y divide-border/70 border-t border-border bg-muted/15 px-4">
                      {perms.length === 0 ? (
                        <p className="py-3 text-xs text-muted-foreground">
                          No Android permissions declared in manifest.
                        </p>
                      ) : (
                        perms.map((raw) => {
                          const meta = describePermission(raw);
                          return (
                            <div key={raw} className="py-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium">{meta.label}</span>
                                {meta.sensitive && (
                                  <span className="rounded border border-warning/40 bg-warning/10 px-1.5 py-0.5 font-mono text-[9px] text-warning">
                                    Sensitive
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-muted-foreground mt-0.5">
                                {meta.description}
                              </p>
                              <code className="font-mono text-[9.5px] text-muted-foreground/80">
                                {raw}
                              </code>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Older / Deprecated Builds History */}
                {history.length > 0 && (
                  <div className="border-t border-border">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHistory((p) => ({ ...p, [slug]: !p[slug] }))
                      }
                      className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs text-muted-foreground hover:bg-muted/25 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5" />
                        Previous builds ({history.length})
                      </span>
                      {histOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>

                    {histOpen && (
                      <div className="divide-y divide-border/70 border-t border-border bg-muted/15 px-4">
                        {history.map((old) => (
                          <div
                            key={old.id}
                            className="flex items-start justify-between gap-3 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-mono font-medium">
                                v{old.version_name} ({old.version_code})
                              </p>
                              <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
                                Released {formatDate(old.released_at)}
                                {old.deprecated_at
                                  ? ` · Deprecated ${formatDate(old.deprecated_at)}`
                                  : ""}
                              </p>
                              {old.deprecated_reason && (
                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                  {old.deprecated_reason}
                                </p>
                              )}
                            </div>
                            <span className="shrink-0 rounded border border-destructive/35 bg-destructive/10 px-2 py-0.5 font-mono text-[9.5px] font-medium text-destructive">
                              Disabled / Deprecated
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <footer className="pt-2 text-center font-mono text-[10px] text-muted-foreground">
          Direct APK downloads · Verified manifests · Only latest builds remain active
        </footer>
      </div>
    </div>
  );
}
