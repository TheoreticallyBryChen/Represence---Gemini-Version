# Represence (Manifest V3)

App-less Chrome Extension that broadcasts live Discord Rich Presence directly from your browser using Discord Gateway v10 WebSockets—no desktop companion app or local RPC server required.

## Installation (Load Unpacked)

1. Ensure the `icons/` directory contains `icon16.png`, `icon48.png`, and `icon128.png` (pre-generated in this bundle, or regenerate via `icons/generate-icons.html`).
2. Open `chrome://extensions` in Chrome or Chromium.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select this `represence-extension` folder.
5. Open the Represence popup or Settings page and press **Link Discord Account**. It opens `discord.com/app` and links your session once you are signed in (write-only manual token input is also available as an optional fallback).

## Privacy, Security & License

- Your Discord session token is encrypted locally with **AES-GCM (256-bit)** via the Web Crypto API and stored strictly inside your browser (`chrome.storage.local` + IndexedDB keystore).
- Represence operates with zero developer telemetry and communicates only with Discord (`wss://gateway.discord.gg`, `https://discord.com/api/v9/*`), AniList (`https://graphql.anilist.co` for optional anime cover lookups), and GitHub (`api.github.com` / `raw.githubusercontent.com` for release updates).
- Never share your token, commit it to source control, or paste it into untrusted websites.
- Licensed under the **GNU Affero General Public License v3.0 (GNU AGPLv3)**. See the repository root `LICENSE`, `PRIVACY_POLICY.md`, and `TOS.md` for full terms.
