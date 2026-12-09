<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/represence-extension/icons/icon.svg">
    <img src="public/represence-extension/icons/icon128.png" width="128" alt="Represence Logo">
  </picture>
</p>

<p align="center">
  App-less live Discord Rich Presence directly from your browser via Discord Gateway v10 WebSockets.
</p>

<p align="center">
  <a href="https://buymeacoffee.com/theoreticallybrychen">
    <img src="https://img.shields.io/badge/Buy%20Me%20a%20Coffee-Support-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy Me a Coffee">
  </a>
  <a href="https://github.com/TheoreticallyBryChen">
    <img src="https://img.shields.io/badge/GitHub-TheoreticallyBryChen-181717?style=for-the-badge&logo=github" alt="GitHub">
  </a>
  <a href="https://www.youtube.com/@BryChenYouTube">
    <img src="https://img.shields.io/badge/YouTube-BryChen-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube">
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/javascript-%23F7DF1E.svg?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/Chrome-Extension_MV3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Chrome Manifest V3">
  <img src="https://img.shields.io/badge/Discord-Gateway_v10-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord Gateway v10">
  <img src="https://img.shields.io/badge/Companion_App-Not_Required-brightgreen?style=for-the-badge" alt="Companion App Not Required">
  <img src="https://img.shields.io/badge/License-GNU_AGPLv3-blue?style=for-the-badge" alt="License: GNU AGPLv3">
</p>

**Represence** connects directly from your browser to Discord Gateway v10 inside a Chrome Offscreen Document, detecting active video and audio playback across websites and updating your Rich Presence in real time—all without a desktop companion app.

> Watch together. Customize freely. No desktop bridge required.

---

## ✨ Features

**Auto Detection & Playback**
* 🎬 **Watching & Listening Detection:** Automatically detects HTML5 `<video>` and `<audio>` elements alongside OpenGraph, JSON-LD, and MediaSession metadata to switch cleanly between **Watching** and **Listening to**.
* ⏱️ **Live Progress & Pause Handling:** Syncs real-time playback timers and progress bars, with customizable pause modes (hide timestamp, show on Line 2, or keep Discord timer).
* 🎨 **Anime-Scoped Cover Art:** Automatically fetches missing or low-resolution artwork via AniList GraphQL strictly on anime content, preventing wrong posters on general sites.
* 🔁 **Smart Tab Fallback:** Automatically switches to the next actively playing or permitted media tab if the current tab closes, clears playback, or becomes filtered.

**Custom Presence & Watch Together**
* 🛠️ **Custom Presence Studio:** Live Discord profile card preview supporting all activity types, optional activity names, platform badges (`PlayStation 5`, `PlayStation 4`, `Xbox`), custom images, buttons, timers, and reusable presets.
* 🔗 **Watch Together Links:** Turns your Watch button, Line 1 media title, and cover artwork into direct links to what you are watching (or a custom room URL), while stripping tracking query parameters.

**Site Access, Updates & Privacy**
* 🛡️ **Site Access Rules & CSS Overrides:** Separate Whitelist, Blocklist, Home-page exclusions, **Detect All Sites** and **Blocklist Filtering** toggles, an **Open Browser Tabs** picker inside Add Sites, and global/per-site CSS selectors (`Title`, `Episode`, `Episode Name`, `Artwork`).
* 🔄 **In-Place Folder Auto-Updater:** Link your unpacked extension folder once to update, switch, or downgrade versions directly from GitHub Releases without manual signing or `.crx` steps.
* 🔐 **Encrypted Local Storage & Backup:** Discord tokens are encrypted locally via Web Crypto (`AES-GCM 256-bit`) with write-only inputs and non-secret JSON settings export/import.
* 🌓 **Theme-Adaptive Icon & UI:** Extension toolbar icon, favicon, popup, and settings automatically adapt to your Chrome light or dark theme.

---

## 💻 Supported Platforms

| Platform / Environment                | Status           |
| ------------------------------------- | ---------------- |
| **Google Chrome (Desktop)**           | ✅ Supported     |
| **Microsoft Edge / Brave / Chromium** | ✅ Supported     |
| **Unpacked Extension (Dev Mode)**     | ✅ Supported     |
| **In-Place Folder Auto-Updater**      | ✅ Supported     |
| **Companion Web Workbench**           | ✅ Supported     |
| Firefox / Safari                      | ❌ Not Supported |
| Mobile Browsers                       | ❌ Not Supported |

> **Important:** Discord requires a **Discord Application ID** (`application_id`) to display external cover artwork and clickable action buttons. Leave it blank for text presence and clickable Line 1 links (`details_url`), or create a free app in the [Discord Developer Portal](https://discord.com/developers/applications) and paste its ID in **Settings**. Represence never uses third-party relay application IDs.

---

## 🚀 Installation & Setup

> ⚠️ **Disclaimer Before Installing:**
> By downloading and installing Represence, you acknowledge that connecting a personal Discord session directly over Gateway v10 WebSockets is done at your own discretion and risk under Discord's Terms of Service. Represence operates strictly locally in your browser, contains zero developer telemetry, and **does not** collect, log, or transmit your personal data or token to any third-party server.

1. Download the latest **`represence-extension-v*.zip`** from [GitHub Releases](https://github.com/TheoreticallyBryChen/Represence---Gemini-Version/releases) and extract the `represence-extension` folder.
2. Open `chrome://extensions` in Chrome or Chromium and enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the extracted `represence-extension` folder.
4. Open the Represence popup or Settings page and click **Link Discord Account** (or paste a token into the write-only manual input).
5. *(Optional)* Open **Settings > Updates & Maintenance** and click **Link Extension Folder** once to enable automatic in-place updates directly from GitHub Releases.

To run the companion Next.js workbench locally:

```bash
npm install
npm run dev
```

---

## 📄 Documentation & License

* 📋 [Changelog](./CHANGELOG.md)
* 🔒 [Privacy Policy](./PRIVACY_POLICY.md)
* 📜 [Terms of Service](./TOS.md)
* ⚖️ [GNU Affero General Public License v3.0 (GNU AGPLv3)](./LICENSE)
