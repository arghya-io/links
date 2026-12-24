import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  FileArchive,
  LogOut,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { supabase, type ApkRelease } from "../lib/supabase";
import {
  parseApkFile,
  describePermission,
  formatBytes,
  sdkLabel,
  type ParsedApkInfo,
} from "../lib/apkParser";
import { ElectricButton } from "../components/ElectricButton";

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

      const { error: upErr } = await supabase.storage
        .from("apks")
        .upload(storagePath, apkFile, {
          upsert: true,
          contentType: "application/vnd.android.package-archive",
        });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from("apks").getPublicUrl(storagePath);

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
    if (!window.confirm(`Disable ${rel.app_name} v${rel.version_name} and delete its APK binary?`)) {
      return;
    }
    try {
      if (rel.storage_path) {
        await supabase.storage.from("apks").remove([rel.storage_path]);
      }
      const { error } = await supabase
        .from("apk_releases")
        .update({
          status: "deprecated",
          deprecated_at: new Date().toISOString(),
          deprecated_reason: "Disabled / Deprecated",
          apk_url: null,
          storage_path: null,
        })
        .eq("id", rel.id);
      if (error) throw error;
      setMessage({
        kind: "ok",
        text: `Marked v${rel.version_name} as Disabled / Deprecated.`,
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
    if (!window.confirm(`Delete ${rel.app_name} v${rel.version_name} permanently?`)) return;
    if (rel.storage_path) {
      await supabase.storage.from("apks").remove([rel.storage_path]);
    }
    await supabase.from("apk_releases").delete().eq("id", rel.id);
    await loadReleases();
  };

  return (
    <div className="min-h-dvh pb-12">
      <div className="mx-auto w-full max-w-[680px] px-4 pt-6 space-y-6 animate-pop-in">
        <header className="flex items-center justify-between gap-2">
          <Link
            to="/"
            className="max-badge bg-white text-[#0a0a0d] hover:bg-[#ffd600] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            BlueOrbit
          </Link>
          {user && (
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="max-badge bg-[#ff2e93] text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          )}
        </header>

        <h1 className="font-display text-3xl sm:text-4xl leading-none">
          ADMIN{" "}
          <span className="bg-[#ffd600] px-2 border-[2px] border-[#0a0a0d] shadow-[3px_3px_0px_#0a0a0d]">
            PANEL
          </span>
        </h1>

        {checkingAuth && (
          <div className="max-card rounded-2xl p-6 text-center font-mono text-xs font-bold">
            Checking session...
          </div>
        )}

        {!checkingAuth && !user && (
          <form onSubmit={handleLogin} className="max-card rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl">Admin Sign In</h2>
            <input
              type="email"
              required
              placeholder="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border-[2px] border-[#0a0a0d] bg-[#fffdf5] px-3.5 py-2.5 text-sm font-medium outline-none focus:bg-white"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border-[2px] border-[#0a0a0d] bg-[#fffdf5] px-3.5 py-2.5 text-sm font-medium outline-none focus:bg-white"
            />
            {authError && (
              <p className="text-xs font-bold text-[#ff2e93]">{authError}</p>
            )}
            <ElectricButton type="submit" color="lime" disabled={signingIn} className="w-full">
              {signingIn ? "Signing in..." : "Sign In"}
            </ElectricButton>
          </form>
        )}

        {!checkingAuth && user && !isAdmin && (
          <div className="max-card rounded-2xl p-6 bg-[#fff5fa] text-sm font-bold text-[#ff2e93]">
            Signed in as {user.email}, which is not listed in public.apk_admins.
          </div>
        )}

        {!checkingAuth && user && isAdmin && (
          <>
            {message && (
              <div
                className={`max-card rounded-xl p-3.5 text-xs font-bold flex items-center gap-2 ${
                  message.kind === "ok" ? "bg-[#c6ff00]" : "bg-[#ff2e93] text-white"
                }`}
              >
                {message.kind === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                <span>{message.text}</span>
              </div>
            )}

            <form onSubmit={handlePublish} className="max-card rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="font-display text-2xl">Publish Latest APK</h2>
                <p className="text-xs font-medium text-[#0a0a0d]/70">
                  Parses AndroidManifest.xml directly in your browser (version, SDK & permissions).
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
                className="flex w-full items-center justify-center gap-2 rounded-xl border-[3px] border-dashed border-[#0a0a0d] bg-[#fffdf5] px-4 py-5 text-xs font-bold hover:bg-[#00f0ff]/30 transition-colors"
              >
                <FileArchive className="h-4 w-4" />
                {apkFile
                  ? `${apkFile.name} (${formatBytes(apkFile.size)})`
                  : "Pick .apk file (max 50 MB on Supabase Free)"}
              </button>

              {parseError && <p className="text-xs font-bold text-[#ff2e93]">{parseError}</p>}

              {parsed && (
                <div className="rounded-xl border-[2px] border-[#0a0a0d] bg-[#f5f2ff] p-3.5 space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold">
                    <ShieldCheck className="h-4 w-4" />
                    Manifest parsed!
                  </div>
                  <div className="grid grid-cols-2 gap-1 font-mono text-[11px]">
                    <span className="opacity-60">Package</span>
                    <span className="font-bold truncate">{parsed.packageName}</span>
                    <span className="opacity-60">Version</span>
                    <span className="font-bold">
                      v{parsed.versionName} ({parsed.versionCode})
                    </span>
                    <span className="opacity-60">Min SDK</span>
                    <span className="font-bold">{sdkLabel(parsed.minSdk)}</span>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {parsed.permissions.map((p) => (
                      <span
                        key={p}
                        className={`max-badge text-[9px] ${
                          describePermission(p).sensitive ? "bg-[#ffd600]" : "bg-white"
                        }`}
                      >
                        {describePermission(p).label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="font-mono text-[10px] font-bold uppercase">App Name</span>
                  <input
                    required
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    className="w-full rounded-xl border-[2px] border-[#0a0a0d] bg-[#fffdf5] px-3 py-2 text-xs font-bold outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-mono text-[10px] font-bold uppercase">Slug</span>
                  <input
                    required
                    value={appSlug}
                    onChange={(e) => setAppSlug(e.target.value)}
                    className="w-full rounded-xl border-[2px] border-[#0a0a0d] bg-[#fffdf5] px-3 py-2 font-mono text-xs font-bold outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase">Changelog</span>
                <textarea
                  rows={2}
                  value={changelog}
                  onChange={(e) => setChangelog(e.target.value)}
                  placeholder="What changed in this build?"
                  className="w-full rounded-xl border-[2px] border-[#0a0a0d] bg-[#fffdf5] px-3 py-2 text-xs font-medium outline-none"
                />
              </label>

              <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={deprecateOld}
                  onChange={(e) => setDeprecateOld(e.target.checked)}
                />
                Auto-disable & remove previous APK binary (keep only latest)
              </label>

              <ElectricButton
                type="submit"
                color="cyan"
                disabled={!apkFile || !parsed || uploading}
                className="w-full"
              >
                <span className="inline-flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  {uploading ? "Uploading..." : "Publish Release"}
                </span>
              </ElectricButton>
            </form>

            <section className="space-y-3">
              <h2 className="font-display text-2xl">All Releases ({releases.length})</h2>
              {releases.length === 0 ? (
                <div className="max-card rounded-xl p-4 text-center text-xs font-mono font-bold opacity-60">
                  No releases published yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {releases.map((r) => (
                    <div
                      key={r.id}
                      className="max-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-bold text-sm">
                          {r.app_name}{" "}
                          <span className="font-mono text-xs">v{r.version_name}</span>
                        </p>
                        <p className="font-mono text-[10.5px] font-bold opacity-60">
                          Released {formatDate(r.released_at)}
                          {r.deprecated_at ? ` · Disabled ${formatDate(r.deprecated_at)}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {r.status === "active" ? (
                          <button
                            type="button"
                            onClick={() => handleDisableBuild(r)}
                            className="max-badge bg-[#ffd600] text-[#0a0a0d] hover:bg-[#ff2e93] hover:text-white transition-colors"
                          >
                            <Ban className="h-3 w-3" />
                            Disable
                          </button>
                        ) : (
                          <span className="max-badge bg-[#ff2e93] text-white">
                            Deprecated
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(r)}
                          aria-label="Delete release"
                          className="grid h-7 w-7 place-items-center rounded border-[2px] border-[#0a0a0d] bg-white hover:bg-[#ff2e93] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
