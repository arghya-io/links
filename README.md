# BlueOrbit Links (`arghya-io/links`)

Maximalist React + Vite central deep-link hub for all **BlueOrbit** apps (**FinTrack**, **crossd.**, and future APKs).

- **Public URL**: `https://arghya-io.github.io/links/`
- **Database required**: None — codes, paths, and auth tokens travel inside the URL.

## Supported Links

- **Hub Home, App Directory & Link Builder**: `https://arghya-io.github.io/links/`
- **Generic Multi-App Redirect**:
  - `https://arghya-io.github.io/links/?app=fintrack&path=invite/GOA2026`
  - `https://arghya-io.github.io/links/?app=crossd&path=home`
  - `https://arghya-io.github.io/links/crossd/home`
- **FinTrack Shortcuts (back-compat)**:
  - `https://arghya-io.github.io/links/?invite=GOA2026`
  - `https://arghya-io.github.io/links/invite/GOA2026`
  - `https://arghya-io.github.io/links/?reset=1` (preserves Supabase `#access_token` hash verbatim)

## Add a New App

Add one object to `APPS` inside `src/config.ts` with its `id`, `name`, `scheme`, `packageId`, `apkDownloadUrl`, `accentBg`, `accentText`, `samplePath`, and `sampleLabel`.

## Update via Termux

```bash
mkdir -p ~/tmp_links
unzip -o ~/storage/downloads/links-blueorbit-hub.zip -d ~/tmp_links
cp -r ~/tmp_links/links/. ~/links/
rm -rf ~/tmp_links

cd ~/links
git add .
git commit -m "Rebrand links as BlueOrbit multi-app central hub"
git push origin main
```
