# Privacy Policy

**Effective Date:** December 9, 2026

**Represence** is built with a local-first, zero-telemetry architecture. This Privacy Policy explains precisely what data the Represence Chrome Extension and companion web workbench access, how it is stored, and when it leaves your browser.

---

## 1. No Developer Servers or Telemetry

- Represence does **not** operate any developer-owned backend, analytics service, crash reporter, ad tracker, or telemetry collector.
- We never collect, sell, rent, or receive your browsing history, Discord token, Discord profile, or Rich Presence status.

## 2. Local Browser Storage & Encryption

All configuration and session data stays on your device inside browser storage:

- **Discord Token Encryption**: When you link your Discord account or save a token manually, Represence generates a local **AES-GCM (256-bit)** encryption key via the Web Crypto API stored in IndexedDB (`represence-keystore`) and saves only the encrypted ciphertext in `chrome.storage.local`.
- **Write-Only Input & Safe Backups**: Saved tokens are never displayed back in the popup or settings inputs, and the **Export Settings JSON** backup feature strictly excludes your Discord token, encryption keys, and asset caches.
- **Preferences & Site Rules**: Your appearance theme, custom presence presets, Site Access Rules (Whitelist, Blocklist, Home-page exclusions, and CSS selector overrides), and Watch Together preferences are stored locally in `chrome.storage.local`.
- **Update Folder Permission**: If you link an unpacked extension directory for silent updates, Chrome stores the `FileSystemDirectoryHandle` locally in IndexedDB so updates write directly to that folder on your disk.

## 3. Direct Third-Party Network Connections

Represence communicates **only** with the following endpoints directly from your browser when the corresponding feature is enabled:

| Service | Endpoint(s) | Data Sent | Purpose |
| :--- | :--- | :--- | :--- |
| **Discord Gateway & API** | `wss://gateway.discord.gg`, `https://discord.com/api/v9/*` | Encrypted session token (decrypted in memory on send), Rich Presence payload (media title, episode info, playback timestamps, optional Watch Together URL, optional Application ID & cover URL) | Broadcast your active Rich Presence status and optionally proxy external artwork via your configured Discord App ID. Sensitive tracking query parameters are stripped from shared Watch Together URLs. |
| **AniList GraphQL API** | `https://graphql.anilist.co` | Cleaned anime media title only | Optional fallback cover poster search when **Auto-fetch cover artwork** is enabled on anime content lacking high-resolution artwork. |
| **GitHub API & Raw Content** | `https://api.github.com`, `https://raw.githubusercontent.com` | Public extension version requests to `TheoreticallyBryChen/Represence---Gemini-Version` | Check for extension updates, list available releases/tags, and fetch updated extension bundle files during user-initiated or linked auto-updates. |

## 4. Website Content Access (`content.js`)

To detect playback state (`<video>` / `<audio>` timers, pause/play events) and media metadata (page title, OpenGraph/JSON-LD/MediaSession metadata, or configured CSS selectors), Represence runs a content script on web pages **only when permitted by your Site Access Rules**:

- By default, detection is limited to your **Whitelist** (unless you explicitly toggle **Detect All Sites** on) and skips entries in your **Blocklist** (such as `chrome://extensions*` or user-blocked domains).
- No page DOM contents are logged or uploaded anywhere; only the extracted playback metadata for the active tracked tab is formatted into your Discord Rich Presence activity when Rich Presence is enabled and connected.

## 5. Your Controls & Data Deletion

You remain in complete control of all local data:

- **Clear Token**: Remove your encrypted Discord token anytime from the Popup or Settings (**Clear saved token**).
- **Disable or Restrict Detection**: Toggle **Enable Rich Presence** off, click **Disconnect / Clear**, disable **Detect All Sites**, or add domains to your **Blocklist**.
- **Uninstall**: Removing the Represence extension from `chrome://extensions` permanently deletes all extension `chrome.storage.local` and IndexedDB data from your browser.

## 6. Contact

If you have questions about this Privacy Policy, please open an issue on [GitHub](https://github.com/TheoreticallyBryChen/Represence---Gemini-Version) or email **contact.brcsh@gmail.com**.
