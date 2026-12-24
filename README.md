# FinTrack Links (`arghya-io/links`)

Maximalist React + Vite GitHub Pages redirect hub for the **FinTrack Android APK** (`com.fintrack.app`).

- **Public URL**: `https://arghya-io.github.io/links/`
- **Deep-link scheme**: `fintrack://`
- **Database required**: None — codes and Supabase reset tokens travel inside the URL.

## Supported Links

- **Home & Link Generator**: `https://arghya-io.github.io/links/`
- **Split Group Invite**:
  - `https://arghya-io.github.io/links/?invite=GOA2026`
  - `https://arghya-io.github.io/links/invite/GOA2026`
  - `https://arghya-io.github.io/links/invite.html?code=GOA2026`
- **Password Reset** (preserves Supabase `#access_token` hash verbatim):
  - `https://arghya-io.github.io/links/?reset=1`
  - `https://arghya-io.github.io/links/reset-password`
  - `https://arghya-io.github.io/links/reset.html`

## Push via Termux

```bash
cd ~
git clone https://github.com/arghya-io/links.git
mkdir -p ~/tmp_links
unzip -o ~/storage/downloads/links-github-pages.zip -d ~/tmp_links
cp -r ~/tmp_links/links/. ~/links/
rm -rf ~/tmp_links

cd ~/links
git config user.name "arghya-io"
git config user.email "arghya.open7@gmail.com"
git add .
git commit -m "Initial maximalist FinTrack redirect hub"
git push origin main
```

## Enable GitHub Pages (One-Time)

1. Make sure **`arghya-io/links`** is set to **Public** (free GitHub Pages requires a public repo).
2. Go to **Settings → Pages → Build and deployment → Source: `GitHub Actions`**.
3. The workflow `.github/workflows/deploy.yml` will build and publish automatically.

## Update APK Download URL

Edit `apkDownloadUrl` inside `src/config.ts` whenever you publish a new release.
