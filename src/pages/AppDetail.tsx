import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Layers, ShieldCheck } from "lucide-react";
import { APPS_CATALOG } from "../lib/appsCatalog";
import { supabase, isConfigured, type ApkRelease } from "../lib/supabase";
import { ElectricButton } from "../components/ElectricButton";

export default function AppDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const app = APPS_CATALOG.find((a) => a.slug === slug);
  const [latest, setLatest] = useState<ApkRelease | null>(null);
  const [totalBuilds, setTotalBuilds] = useState(0);

  useEffect(() => {
    if (!app || !isConfigured) return;
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("apk_releases")
        .select("*")
        .eq("app_slug", app.slug)
        .order("released_at", { ascending: false });
      if (!active || !data) return;
      const list = data as ApkRelease[];
      setTotalBuilds(list.length);
      setLatest(list.find((r) => r.status === "active") || null);
    })();
    return () => {
      active = false;
    };
  }, [app]);

  if (!app) {
    return (
      <div className="mx-auto max-w-[680px] px-4 py-12 space-y-4">
        <div className="max-card rounded-2xl p-6 text-center space-y-3">
          <h1 className="font-display text-3xl">App not found</h1>
          <ElectricButton color="cyan" onClick={() => navigate("/")}>
            Back to BlueOrbit
          </ElectricButton>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-12">
      <div className="mx-auto w-full max-w-[680px] px-4 pt-6 space-y-6 animate-pop-in">
        {/* Back Header */}
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/"
            className="max-badge bg-white text-[#0a0a0d] hover:bg-[#ffd600] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            BlueOrbit
          </Link>
          <span className="font-mono text-[11px] font-bold text-[#0a0a0d]/60">
            {app.packageName}
          </span>
        </div>

        {/* Hero App Card */}
        <section className="max-card rounded-2xl overflow-hidden">
          <div
            style={{ backgroundColor: app.accentColor }}
            className="border-b-[3px] border-[#0a0a0d] p-6 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4">
              <div className="grid h-16 w-16 place-items-center rounded-2xl border-[3px] border-[#0a0a0d] bg-white shadow-[4px_4px_0px_#0a0a0d] font-display text-2xl">
                {app.initials}
              </div>
              <div>
                <h1 className="font-display text-4xl leading-none">{app.name}</h1>
                <p className="font-mono text-xs font-bold mt-1.5">
                  {latest ? `Latest: v${latest.version_name}` : app.badgeText}
                  {totalBuilds > 0 ? ` · ${totalBuilds} total builds` : ""}
                </p>
              </div>
            </div>

            {latest && (
              <span className="max-badge bg-white text-[#0a0a0d]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {latest.permissions?.length ?? 0} Perms
              </span>
            )}
          </div>

          <div className="p-6 space-y-5 bg-white">
            <div className="space-y-2">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7c3aed]">
                About {app.name}
              </p>
              <p className="text-base font-medium leading-relaxed text-[#0a0a0d]/90">
                {app.description}
              </p>
            </div>

            {app.highlights.length > 0 && (
              <div className="space-y-2.5">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#0a0a0d]/60">
                  Key Highlights
                </p>
                <ul className="space-y-2">
                  {app.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 rounded-xl border-[2px] border-[#0a0a0d] bg-[#fffdf5] px-3.5 py-2.5 text-sm font-medium"
                    >
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border-[2px] border-[#0a0a0d] bg-[#c6ff00]">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Big Lightning-Animated App Releases CTA */}
            <div className="pt-2 flex flex-wrap gap-3">
              <ElectricButton
                color="pink"
                className="w-full sm:w-auto text-base py-3.5 px-6"
                onClick={() => navigate(`/apps/${app.slug}/releases`)}
              >
                <span className="inline-flex items-center gap-2">
                  <Layers className="h-4 w-4" />
                  App Releases
                </span>
              </ElectricButton>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
