import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Ban,
  Download,
  ShieldAlert,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import { APPS_CATALOG } from "../lib/appsCatalog";
import { supabase, isConfigured, type ApkRelease } from "../lib/supabase";
import { describePermission, formatBytes, sdkLabel } from "../lib/apkParser";
import { ElectricButton } from "../components/ElectricButton";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AppReleases() {
  const { slug } = useParams();
  const app = APPS_CATALOG.find((a) => a.slug === slug);
  const [releases, setReleases] = useState<ApkRelease[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!app || !isConfigured) {
      setLoading(false);
      return;
    }
    let mounted = true;
    (async () => {
      setLoading(true);
      const { data, error: err } = await supabase
        .from("apk_releases")
        .select("*")
        .eq("app_slug", app.slug)
        .order("released_at", { ascending: false });
      if (!mounted) return;
      if (err) setError(err.message);
      else setReleases((data as ApkRelease[]) || []);
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, [app]);

  const latestActive = releases.find((r) => r.status === "active") || null;
  const pastReleases = releases.filter((r) => r.id !== latestActive?.id);

  return (
    <div className="min-h-dvh pb-12">
      <div className="mx-auto w-full max-w-[680px] px-4 pt-6 space-y-6 animate-pop-in">
        {/* Top Nav */}
        <div className="flex items-center justify-between gap-2">
          <Link
            to={app ? `/apps/${app.slug}` : "/"}
            className="max-badge bg-white text-[#0a0a0d] hover:bg-[#ffd600] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {app ? app.name : "BlueOrbit"}
          </Link>
          <span className="max-badge bg-[#00f0ff] text-[#0a0a0d]">
            App Releases
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl leading-none">
          {app?.name || slug}{" "}
          <span className="bg-[#c6ff00] px-2 border-[2px] border-[#0a0a0d] shadow-[3px_3px_0px_#0a0a0d]">
            RELEASES
          </span>
        </h1>

        {!isConfigured && (
          <div className="max-card rounded-2xl p-5 bg-[#ffd600] text-sm font-medium">
            Connect <code className="font-mono font-bold">VITE_SUPABASE_URL</code> and{" "}
            <code className="font-mono font-bold">VITE_SUPABASE_PUBLISHABLE_KEY</code> in Vercel to load live releases.
          </div>
        )}

        {loading && (
          <div className="max-card rounded-2xl h-44 animate-pulse bg-white" />
        )}

        {error && (
          <div className="max-card rounded-2xl border-[#ff2e93] p-5 text-sm font-bold text-[#ff2e93]">
            Failed to load releases: {error}
          </div>
        )}

        {/* Latest Active Release (ONLY build with Download option) */}
        {!loading && !error && isConfigured && (
          <>
            {latestActive ? (
              <section className="max-card rounded-2xl overflow-hidden">
                <div className="border-b-[3px] border-[#0a0a0d] bg-[#c6ff00] px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-2xl">
                      v{latestActive.version_name}
                    </span>
                    <span className="font-mono text-xs font-bold">
                      (build {latestActive.version_code})
                    </span>
                  </div>
                  <span className="max-badge bg-[#0a0a0d] text-[#c6ff00]">
                    Latest Active
                  </span>
                </div>

                <div className="p-5 space-y-4 bg-white">
                  {/* Specs row */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border-[2px] border-[#0a0a0d] bg-[#fffdf5] p-2.5">
                      <p className="font-mono text-[10px] font-bold uppercase opacity-60">Released</p>
                      <p className="font-mono text-xs font-bold mt-0.5">
                        {formatDate(latestActive.released_at)}
                      </p>
                    </div>
                    <div className="rounded-xl border-[2px] border-[#0a0a0d] bg-[#fffdf5] p-2.5">
                      <p className="font-mono text-[10px] font-bold uppercase opacity-60">Size</p>
                      <p className="font-mono text-xs font-bold mt-0.5">
                        {latestActive.file_size_bytes > 0
                          ? formatBytes(latestActive.file_size_bytes)
                          : "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border-[2px] border-[#0a0a0d] bg-[#fffdf5] p-2.5">
                      <p className="font-mono text-[10px] font-bold uppercase opacity-60">Android</p>
                      <p className="font-mono text-xs font-bold mt-0.5">
                        {latestActive.min_sdk ? `API ${latestActive.min_sdk}+` : "Any"}
                      </p>
                    </div>
                  </div>

                  {latestActive.min_sdk && (
                    <p className="font-mono text-[11px] font-bold text-[#0a0a0d]/70">
                      Requires {sdkLabel(latestActive.min_sdk)}
                      {latestActive.target_sdk
                        ? ` · Targets ${sdkLabel(latestActive.target_sdk)}`
                        : ""}
                    </p>
                  )}

                  {latestActive.changelog && (
                    <div className="rounded-xl border-[2px] border-[#0a0a0d] bg-[#f5f2ff] p-3.5">
                      <p className="font-mono text-[10px] font-bold uppercase mb-1 text-[#7c3aed]">
                        Release Notes
                      </p>
                      <p className="text-sm font-medium whitespace-pre-line">
                        {latestActive.changelog}
                      </p>
                    </div>
                  )}

                  {/* Permissions Required (Auto-parsed from APK) */}
                  <div className="rounded-xl border-[2px] border-[#0a0a0d] overflow-hidden">
                    <div className="border-b-[2px] border-[#0a0a0d] bg-[#00f0ff] px-3.5 py-2 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase">
                        {latestActive.permissions?.some((p) => describePermission(p).sensitive) ? (
                          <ShieldAlert className="h-4 w-4" />
                        ) : (
                          <ShieldCheck className="h-4 w-4" />
                        )}
                        Permissions Required ({latestActive.permissions?.length ?? 0})
                      </span>
                    </div>
                    <div className="divide-y divide-[#0a0a0d]/15 bg-white px-3.5">
                      {(latestActive.permissions || []).length === 0 ? (
                        <p className="py-3 text-xs font-medium text-[#0a0a0d]/60">
                          No Android permissions declared in manifest.
                        </p>
                      ) : (
                        latestActive.permissions.map((raw) => {
                          const meta = describePermission(raw);
                          return (
                            <div key={raw} className="py-2.5 flex items-start justify-between gap-2">
                              <div>
                                <p className="text-xs font-bold">{meta.label}</p>
                                <p className="text-[11px] text-[#0a0a0d]/70">
                                  {meta.description}
                                </p>
                              </div>
                              {meta.sensitive && (
                                <span className="max-badge shrink-0 bg-[#ffd600] text-[#0a0a0d] text-[9px]">
                                  Sensitive
                                </span>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Lightning Download CTA */}
                  {latestActive.apk_url ? (
                    <ElectricButton
                      href={latestActive.apk_url}
                      download
                      color="lime"
                      className="w-full py-3.5 text-base"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Download className="h-4 w-4" />
                        Download APK v{latestActive.version_name}
                      </span>
                    </ElectricButton>
                  ) : (
                    <div className="rounded-xl border-[2px] border-[#0a0a0d] bg-[#ffd600] p-3 text-center text-xs font-bold">
                      Download URL unavailable
                    </div>
                  )}
                </div>
              </section>
            ) : (
              <div className="max-card rounded-2xl p-6 text-center space-y-2">
                <Ban className="mx-auto h-7 w-7 text-[#ff2e93]" />
                <p className="font-display text-2xl">No active build</p>
                <p className="text-sm font-medium text-[#0a0a0d]/70">
                  Publish an APK from the admin panel to enable downloads.
                </p>
              </div>
            )}

            {/* Past Releases — ONLY dates & Disabled/Deprecated status, NO download option */}
            <section aria-label="Past Releases" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl sm:text-2xl inline-flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Past Releases
                </h2>
                <span className="font-mono text-xs font-bold text-[#0a0a0d]/60">
                  {pastReleases.length} Archived
                </span>
              </div>

              {pastReleases.length === 0 ? (
                <div className="max-card rounded-2xl p-4 text-center text-xs font-mono font-bold text-[#0a0a0d]/60">
                  No past deprecated builds yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {pastReleases.map((old) => (
                    <div
                      key={old.id}
                      className="max-card rounded-xl bg-[#fff5fa] px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <p className="font-mono text-xs font-bold">
                          Released: {formatDate(old.released_at)}
                        </p>
                        {old.deprecated_at && (
                          <p className="font-mono text-[11px] font-bold text-[#0a0a0d]/60">
                            Disabled: {formatDate(old.deprecated_at)}
                          </p>
                        )}
                      </div>
                      <span className="max-badge bg-[#ff2e93] text-white">
                        <Ban className="h-3 w-3" />
                        Deprecated / Disabled
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
