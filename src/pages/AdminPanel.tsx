import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Upload,
  Ban,
  LogOut,
  CheckCircle2,
  ShieldCheck,
  Trash2,
  FileArchive,
} from "lucide-react";
import { supabase, type ApkRelease } from "../lib/supabase";
import {
  parseApkFile,
  describePermission,
  formatBytes,
  sdkLabel,
  type ParsedApkInfo,
} from "../lib/apkParser";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function AdminPanel() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [releases, setReleases] = useState<ApkRelease[]>([]);
  const [apkFile, setApkFile] = useState<File | null>(null);
  const [parsed, setParsed] = useState<ParsedApkInfo | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const [appName, setAppName] = useState("FinTrack");
  const [appSlug, setAppSlug] = useState("fintrack");
  const [iconUrl, setIconUrl] = useState("");
  const [changelog, setChangelog] = useState("");
  const [deprecateOld, setDeprecateOld] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const loadReleases = async () => {
    const { data } = await supabase
      .from("apk_releases")
      .select("*")
      .order("released_at", { ascending: false });
    setReleases((data as ApkRelease[]) || []);
  };

  useEffect(() => {
    let mounted = true;
    const check = async (u: User | null) => {
      setUser(u);
      if (!u) {
        setIsAdmin(false);
        setCheckingAuth(false);
        return;
      }
      const { data } = await supabase.rpc("is_apk_admin");
      if (!mounted) return;
      setIsAdmin(Boolean(data));
      setCheckingAuth(false);
      if (data) void loadReleases();
    };

    void supabase.auth.getUser().then(({ data }) => check(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void check(session?.user ?? null);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSigningIn(true);
    setAuthError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
    setSigningIn(false);
  };

  const handlePickApk = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);
    setMessage(null);
    setApkFile(file);
    try {
      const info = await parseApkFile(file);
      setParsed(info);
      if (info.packageName.includes("fintrack")) {
        setAppName("FinTrack");
        setAppSlug("fintrack");
      } else {
        const guess = info.packageName.split(".").pop() || "app";
        setAppSlug(slugify(guess));
      }
    } catch (err) {
      setParsed(null);
      setParseError(err instanceof Error ? err.message : "Could not parse APK manifest.");
    } finally {
      e.target.value = "";
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apkFile || !parsed || !appName.trim() || !appSlug.trim()) return;
    setUploading(true);
    setMessage(null);
    try {
      const cleanSlug = slugify(appSlug);
      const storagePath = `${cleanSlug}/${cleanSlug}-v${parsed.versionName}.apk`;

      // 1. Upload latest APK to public "apks" bucket
      const { error: upErr } = await supabase.storage
        .from("apks")
        .upload(storagePath, apkFile, {
          upsert: true,
          contentType: "application/vnd.android.package-archive",
        });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from("apks").getPublicUrl(storagePath);

      // 2. Optionally deprecate & delete older active APK binaries for this app
      if (deprecateOld) {
        const oldActive = releases.filter(
          (r) => r.app_slug === cleanSlug && r.status === "active"
        );
        for (const old of oldActive) {
          if (old.storage_path && old.storage_path !== storagePath) {
            await supabase.storage.from("apks").remove([old.storage_path]);
          }
          await supabase
            .from("apk_releases")
            .update({
              status: "deprecated",
              deprecated_at: new Date().toISOString(),
              deprecated_reason: `Replaced by v${parsed.versionName}`,
              apk_url: null,
              storage_path: null,
            })
            .eq("id", old.id);
        }
      }

      // 3. Insert new active release row with extracted manifest data
      const { error: insErr } = await supabase.from("apk_releases").insert({
        app_slug: cleanSlug,
        app_name: appName.trim(),
        package_name: parsed.packageName,
        version_name: parsed.versionName,
        version_code: parsed.versionCode,
        min_sdk: parsed.minSdk,
        target_sdk: parsed.targetSdk,
        permissions: parsed.permissions,
        changelog: changelog.trim() || null,
        file_size_bytes: parsed.fileSizeBytes,
        storage_path: storagePath,
        apk_url: pub.publicUrl,
        icon_url: iconUrl.trim() || null,
        status: "active",
        released_at: new Date().toISOString(),
      });
      if (insErr) throw insErr;

      setMessage({
        kind: "ok",
        text: `Published ${appName.trim()} v${parsed.versionName} (${parsed.permissions.length} permissions detected).`,
      });
      setApkFile(null);
      setParsed(null);
      setChangelog("");
      await loadReleases();
    } catch (err) {
      setMessage({
        kind: "err",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDisableBuild = async (rel: ApkRelease) => {
    const reason = window.prompt(
      `Optional note for disabling ${rel.app_name} v${rel.version_name}:`,
      "Disabled / Deprecated build"
    );
    if (reason === null) return;
    setMessage(null);
    try {
      if (rel.storage_path) {
        await supabase.storage.from("apks").remove([rel.storage_path]);
      }
      const { error } = await supabase
        .from("apk_releases")
        .update({
          status: "deprecated",
          deprecated_at: new Date().toISOString(),
          deprecated_reason: reason.trim() || "Disabled / Deprecated",
          apk_url: null,
          storage_path: null,
        })
        .eq("id", rel.id);
      if (error) throw error;
      setMessage({
        kind: "ok",
        text: `Marked v${rel.version_name} as Disabled / Deprecated and removed its APK binary.`,
      });
      await loadReleases();
    } catch (err) {
      setMessage({
        kind: "err",
        text: err instanceof Error ? err.message : "Could not disable build.",
      });
    }
  };

  const handleDeleteRow = async (rel: ApkRelease) => {
    if (!window.confirm(`Permanently delete ${rel.app_name} v${rel.version_name}?`)) return;
    try {
      if (rel.storage_path) {
        await supabase.storage.from("apks").remove([rel.storage_path]);
      }
      const { error } = await supabase.from("apk_releases").delete().eq("id", rel.id);
      if (error) throw error;
      await loadReleases();
    } catch (err) {
      setMessage({
        kind: "err",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    }
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto w-full max-w-[520px] px-4 py-6 space-y-5">
        <header className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              aria-label="Back to downloads"
              className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="kicker">BlueOrbit Admin</p>
              <h1 className="font-editorial text-[1.75rem] leading-none">Release Manager</h1>
            </div>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              aria-label="Sign out"
              className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </header>

        {checkingAuth && (
          <div className="ledger-panel p-6 text-center text-xs text-muted-foreground">
            Checking session...
          </div>
        )}

        {!checkingAuth && !user && (
          <form onSubmit={handleLogin} className="ledger-panel p-5 space-y-3">
            <h2 className="font-editorial text-xl">Admin Sign In</h2>
            <p className="text-xs text-muted-foreground">
              Only accounts listed in <code className="font-mono">apk_admins</code> can upload or disable APKs.
            </p>
            <input
              type="email"
              required
              placeholder="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/50"
            />
            {authError && <p className="text-xs text-destructive">{authError}</p>}
            <button
              type="submit"
              disabled={signingIn}
              className="w-full rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              {signingIn ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}

        {!checkingAuth && user && !isAdmin && (
          <div className="ledger-panel border-destructive/40 p-5 space-y-2 text-xs">
            <p className="font-semibold text-destructive">Not authorized</p>
            <p className="text-muted-foreground">
              Signed in as <code className="font-mono">{user.email}</code>, which is not in{" "}
              <code className="font-mono">public.apk_admins</code>.
            </p>
          </div>
        )}

        {!checkingAuth && user && isAdmin && (
          <>
            {message && (
              <div
                className={`ledger-panel p-3 text-xs flex items-start gap-2 ${
                  message.kind === "ok"
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-destructive/40 bg-destructive/10 text-destructive"
                }`}
              >
                {message.kind === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />}
                <span>{message.text}</span>
              </div>
            )}

            {/* Upload & Auto-Parse APK */}
            <form onSubmit={handlePublish} className="ledger-panel p-4 space-y-3.5">
              <div>
                <h2 className="font-editorial text-xl leading-none">Publish Latest APK</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Reads <code className="font-mono">AndroidManifest.xml</code> directly in your browser—auto-detects version, SDK, and permissions.
                </p>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept=".apk,application/vnd.android.package-archive"
                className="hidden"
                onChange={handlePickApk}
              />

              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/25 px-4 py-4 text-xs font-medium hover:border-primary/60 transition-colors"
              >
                <FileArchive className="h-4 w-4 text-primary" />
                {apkFile
                  ? `${apkFile.name} (${formatBytes(apkFile.size)})`
                  : "Select .apk file (max 50 MB on Supabase Free)"}
              </button>

              {parseError && <p className="text-xs text-destructive">{parseError}</p>}

              {parsed && (
                <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-medium text-success">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Manifest parsed successfully
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[10.5px]">
                    <span className="text-muted-foreground">Package</span>
                    <span className="truncate">{parsed.packageName}</span>
                    <span className="text-muted-foreground">Version</span>
                    <span>
                      v{parsed.versionName} ({parsed.versionCode})
                    </span>
                    <span className="text-muted-foreground">Min SDK</span>
                    <span>{sdkLabel(parsed.minSdk)}</span>
                    <span className="text-muted-foreground">Target SDK</span>
                    <span>{sdkLabel(parsed.targetSdk)}</span>
                  </div>
                  <div className="pt-1 border-t border-border/60">
                    <p className="kicker mb-1">
                      Permissions ({parsed.permissions.length})
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {parsed.permissions.length === 0 ? (
                        <span className="text-[10.5px] text-muted-foreground">None</span>
                      ) : (
                        parsed.permissions.map((p) => {
                          const meta = describePermission(p);
                          return (
                            <span
                              key={p}
                              className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] ${
                                meta.sensitive
                                  ? "border-warning/40 bg-warning/10 text-warning"
                                  : "border-border bg-card text-foreground/85"
                              }`}
                            >
                              {meta.label}
                            </span>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="kicker">App Name</span>
                  <input
                    required
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </label>
                <label className="space-y-1">
                  <span className="kicker">Slug</span>
                  <input
                    required
                    value={appSlug}
                    onChange={(e) => setAppSlug(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-xs outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="kicker">Icon URL (optional)</span>
                <input
                  value={iconUrl}
                  onChange={(e) => setIconUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/50"
                />
              </label>

              <label className="block space-y-1">
                <span className="kicker">Changelog (optional)</span>
                <textarea
                  rows={2}
                  value={changelog}
                  onChange={(e) => setChangelog(e.target.value)}
                  placeholder="Short release notes..."
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/50"
                />
              </label>

              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
                <input
                  type="checkbox"
                  checked={deprecateOld}
                  onChange={(e) => setDeprecateOld(e.target.checked)}
                />
                Auto-disable & delete previous APK binary (keep only latest)
              </label>

              <button
                type="submit"
                disabled={!apkFile || !parsed || uploading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
              >
                <Upload className="h-4 w-4" />
                {uploading ? "Uploading APK..." : "Publish Release"}
              </button>
            </form>

            {/* Manage Existing Builds */}
            <section className="ledger-panel overflow-hidden">
              <div className="border-b border-border px-4 py-3">
                <h2 className="font-editorial text-lg leading-none">
                  All Releases ({releases.length})
                </h2>
              </div>
              <div className="divide-y divide-border">
                {releases.length === 0 ? (
                  <p className="p-4 text-xs text-muted-foreground text-center">
                    No releases yet.
                  </p>
                ) : (
                  releases.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-start justify-between gap-2 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold truncate">{r.app_name}</span>
                          <span className="font-mono text-[10.5px]">
                            v{r.version_name}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[9px] ${
                              r.status === "active"
                                ? "border-success/35 bg-success/10 text-success"
                                : "border-destructive/35 bg-destructive/10 text-destructive"
                            }`}
                          >
                            {r.status === "active" ? "Active" : "Disabled / Deprecated"}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-muted-foreground mt-0.5">
                          Released {formatDate(r.released_at)}
                          {r.deprecated_at ? ` · Disabled ${formatDate(r.deprecated_at)}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {r.status === "active" && (
                          <button
                            type="button"
                            onClick={() => handleDisableBuild(r)}
                            title="Disable / Deprecate build"
                            className="flex items-center gap-1 rounded border border-warning/40 bg-warning/10 px-2 py-1 text-[10px] font-medium text-warning hover:bg-warning/20"
                          >
                            <Ban className="h-3 w-3" />
                            Disable
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(r)}
                          aria-label="Delete release record"
                          className="grid h-6 w-6 place-items-center rounded border border-border text-muted-foreground hover:text-destructive hover:border-destructive/40"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
