# Privacy Policy

**Effective Date:** December 12, 2026  
**Architecture:** Local-First · Zero Telemetry

---

## 1. Scope & Data Controller Notice

This Privacy Policy describes how the **Represence** Chrome/Chromium browser extension and its companion web workbench ("**Represence**") access, process, store, and transmit information. Represence is an independent open-source software project maintained at **contact.brcsh@gmail.com** ("**Maintainer**").

Represence is engineered on a strict **local-first, zero-telemetry** architecture:

- Represence operates **no** developer-owned backend servers, cloud databases, telemetry collectors, analytics services, crash reporters, or advertising trackers.
- The Maintainer never collects, accesses, receives, logs, rents, or sells your browsing history, media activity, Discord account token, Discord profile, or Rich Presence status.

## 2. Information Processed Locally on Your Device

All configuration data, rules, and credentials remain strictly inside your browser's local storage:

- **Authentication Credentials (Encrypted & Write-Only)**: When you link your Discord account or paste a token manually, Represence generates a local **256-bit AES-GCM** cryptographic key via the browser Web Crypto API stored in IndexedDB (`represence-keystore`) and saves only the encrypted ciphertext in `chrome.storage.local`. Saved token inputs remain strictly write-only (never displayed back in UI fields) and are excluded from JSON Settings Backups. Any optional Discord Application ID you configure is stored locally in `chrome.storage.local`.
- **Active Tab URLs & Media Playback Metadata**: When legal consent is active and a tab matches your **Site Access Rules**, `content.js` reads playback telemetry (`<video>` / `<audio>` timestamps, duration, play/pause status) and page metadata (title, OpenGraph, JSON-LD, MediaSession metadata, or user-defined CSS selectors). Represence never logs or archives your browsing history; extracted metadata exists transiently in memory solely to format your active Rich Presence status.
- **Preferences, Site Rules & File Handles**: Your theme, activity type formatting, Custom Presence drafts and saved presets, Site Access Rules (Whitelist, Blocklist, Home-page exclusions, custom CSS selectors), and Watch Together preferences are stored locally in `chrome.storage.local`. If you attach a local unpacked directory for updates, Chrome persists your approved `FileSystemDirectoryHandle` locally inside IndexedDB so updates write directly to disk at your instruction.
- **Companion Web Workbench**: Preview customizations, `.zip` archive generation, and optional local folder sync operate entirely client-side inside your browser without transmitting tokens or site rules to any developer server.

## 3. Direct Third-Party Network Transmissions

Represence initiates outbound network connections **only** from your browser directly to the third-party services below when the corresponding feature is enabled. Once transmitted, data is governed by each third-party provider's own privacy policy:

| Service | Endpoint(s) | Data Transmitted | Purpose |
| :--- | :--- | :--- | :--- |
| **Discord Gateway & REST API** | `wss://gateway.discord.gg`, `https://discord.com/api/v9/*` | Encrypted session token (decrypted transiently in memory upon send), Rich Presence payload (title, episode/state, playback timestamps, optional Watch Together URL, optional Application ID & cover URL) | Authenticate your Discord session, broadcast active Rich Presence status, and optionally proxy external cover artwork through your configured Application ID. Sensitive auth and tracking query parameters (such as `token`, `auth`, `utm_*`, `fbclid`) are stripped from shared Watch Together URLs before transmission. |
| **AniList GraphQL API** | `https://graphql.anilist.co` | Cleaned anime media title query only | Optional cover artwork and official title lookup when **Auto-fetch cover artwork** or **Auto-fetch official title** is enabled on anime-matching content. |
| **GitHub API & Raw Content** | `https://api.github.com`, `https://raw.githubusercontent.com` | Public repository version/tag queries and file downloads for `TheoreticallyBryChen/Represence---Gemini-Version` | Check for extension updates, display available releases/changelogs, and download extension bundle files during user-initiated or linked auto-updates. |
| **Buy Me a Coffee (External Links)** | `https://buymeacoffee.com/theoreticallybrychen` | Standard browser navigation only when clicked | Voluntary external support page. Represence has no access to payment details, donor identities, or transaction records. |

## 4. No Sale, Sharing, Profiling, or Behavioral Advertising

Represence does **not** sell, rent, lease, or share personal information with data brokers, marketing partners, or advertisers; embeds zero third-party ad SDKs or tracking cookies; and performs no cross-site tracking or automated profiling producing legal or similarly significant effects.

## 5. Security Safeguards & Storage Limitations

Represence implements local 256-bit AES-GCM Web Crypto token encryption, write-only credential inputs, `declarativeNetRequest` origin scoping, strict DOM text-node rendering, and secret stripping in JSON exports. However, client-side storage security ultimately depends on the integrity of your operating system, browser profile, and installed extensions; you remain responsible for securing physical and software access to your device.

## 6. Data Retention & Your Deletion Controls

Local data persists only until you clear it, revoke consent, or uninstall the extension. You retain complete control over your data:

- **Clear Credentials**: Erase your encrypted Discord token anytime from the Popup or Settings (**Clear** / **Clear Saved Token**).
- **Revoke Consent & Restrict Detection**: Open **TOS & Privacy** in Settings and click **Revoke Consent** to immediately halt all tab scraping and Gateway activity, toggle **Enable Rich Presence** off, click **Disconnect / Clear**, disable **All Sites**, or add domains to your **Blocklist**.
- **Complete Erasure**: Uninstalling Represence from `chrome://extensions` permanently deletes all extension `chrome.storage.local` preferences, presets, site rules, and IndexedDB encryption keys and directory handles from your browser.

## 7. Children's Privacy

Represence is not directed to individuals under **13 years of age** (or the applicable minimum digital consent age in your jurisdiction, consistent with Discord's age requirements) and does not knowingly collect personal information from children.

## 8. Changes to This Privacy Policy & Contact

Updates to this Privacy Policy are published in the repository alongside updated Effective Dates. For privacy questions, security disclosures, or data inquiries, open an issue on [GitHub](https://github.com/TheoreticallyBryChen/Represence---Gemini-Version) or email **contact.brcsh@gmail.com**.
