# SendSpan web

React + Vite + TypeScript landing page and release archive for SendSpan. The site uses official shadcn UI Button, Input, Select, and Badge components.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev
```

Run `npm.cmd run build` to produce the static site in `dist/`.

## Publish releases

1. Create a public GitHub repository for the desktop app, if it does not exist yet.
2. Publish each verified installer as an asset on a GitHub Release, with a version tag and release notes.
3. The site reads `nihar8262/SpendSpan` by default. Set `VITE_GITHUB_REPO=OWNER/REPO` only if the release repository changes.
4. Rebuild and deploy the site. Vercel rewrites `/privacy`, `/terms`, and `/releases/*` to the React app for direct links.

The website reads up to the latest 100 published GitHub Releases in the browser. Draft releases are hidden. Only `.msi`, `.exe`, `.dmg`, and `.zip` assets appear. If the API is unavailable, the site shows the published v1.0.0 release and its known installer link as a fallback. No GitHub token is needed for a public repository; do not place a private token in a `VITE_` variable because Vite exposes those values to visitors.

The archive does not claim general mixed-version pairing compatibility. Test and document specific version pairs before adding such claims. The current Windows MSI is unsigned and skips installing WebView2. Release detail pages show installer size, requirements, and an optional checksum section. The download confirmation means the browser was asked to start a download; it cannot prove that saving completed.
