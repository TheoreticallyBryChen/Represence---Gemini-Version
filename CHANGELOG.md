# Changelog

All notable changes to **Represence** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.8] - 2026-12-12

### Added
- **Sliding Switcher Animations**: Added smooth sliding pill transitions across the topbar Tabs Switcher, topbar Mode Switcher, Popup Mode Switcher, **All Sites / Whitelist / Blocklist** pill switcher, Legal Document tabs, and Export Drawer tabs.
- **Custom Presence Clear All**: Added a **Clear All** button beside **Reset Timer** in Custom Presence (extension Settings and companion Web Workbench) to clear all Custom Presence form fields at once.

### Changed & Fixed
- **Default Auto-Detect Allowlist Cleanup**: Removed 12 legacy streaming domains from the default auto-detect allowlist (along with one-time upgrade cleanup preserving user-added entries).
- **Full Professional Terms of Service & Privacy Policy**: Upgraded `TOS.md`, `PRIVACY_POLICY.md`, and all in-app legal viewers (extension consent modal, companion Web Workbench, and Export Drawer) to comprehensive legal provisions dated December 12, 2026, ensuring users always see the complete full-length documents.

---

## [1.0.7] - 2026-12-11

### Added
- **Material You Spatial UI Revamp**: Redesigned extension Settings, Popup, and the companion Web Workbench with frosted topbars, tonal grouped surfaces (`#E9EEF6` / `#28292C`), custom non-native dropdowns, and adaptive Light/Dark/System theming.
- **Inline Site Rule Switching & Editing**: Turned each **Whitelist / Blocklist** badge into a pressable pill with icons (using the theme-adaptive Represence logo for Whitelist and a block icon for Blocklist) to move addresses directly between lists, and added a hover-revealed **Edit** icon beside **Remove** for in-place address editing with no popups.

### Changed & Fixed
- **Empty Default Saved Presets**: Removed all built-in sample Custom Presence presets (`Chilling / Watching`, `Streaming Live`, `AFK`) so **Saved Presets** starts empty, with one-time cleanup of legacy built-in sample IDs while keeping user-created presets intact.
- **Topbar & Studio Alignment**: Removed hover/click interactivity from the top-left header logo in extension Settings and kept Studio and Settings controls synchronized across the extension and web preview.

---

## [1.0.6] - 2026-12-09

### Added
- **Unified Update Upload (`.zip` & Folder)**: Combined folder and `.zip` archive imports into a single **Upload Update (.zip / Folder)** button (click chooser + drag-and-drop auto-detection) across extension Settings and the web Export Drawer.
- **Support & Funding Links**: Added Buy Me a Coffee support links inside both the extension Popup and Settings pages.

### Changed & Fixed
- **Blank & Platform-Locked Activity Name Fix**: Fixed Custom Presence Activity Name falling back to `"Represence"` on Discord when left blank or locked under `Playing` with an active Platform Badge (`PS5`/`PS4`/`Xbox`), sending invisible blank `\u2800` instead.
- **Platform Badge Rendering Check**: Confirmed Discord natively renders `"Playing on PlayStation"` / `"Playing on Xbox"` as the card header whenever `Playing` (`type: 0`) is paired with a console platform badge—keeping Activity Name blank leaves the title slot empty underneath.
- **Changelog Version Alignment**: Restored the `1.0.5` release notes and kept `1.0.2`–`1.0.4` listed as `Bug Fixes`.

---

## [1.0.5] - 2026-12-09

### Added
- **Auto-Reopen Settings Page After Update**: Automatically reopens your Represence Settings tab after an extension update or reload completes.
- **Post-Update Changelog Popup & Settings History**: Displays a What's New popup after each update and adds a full Changelog viewer inside **Settings > Updates & Maintenance**.
- **Manual `.zip` Update Import**: Upload a packaged `.zip` extension archive directly in Settings to update your extension folder.
- **Browser Tab Logo Fallback Art & Line 2 URLs**: Uses active tab favicons/logos for catalog browsing and all-sites fallbacks, and adds optional Line 2 (`state_url`) click links.

### Changed & Fixed
- **Custom Presence Slot Integrity**: Locks Activity Name when `Playing` with a Platform Badge, keeps empty Line 1 (`details`) from promoting Activity Name or shifting Line 2 upward, and omits `assets.large_text` when blank.
- **Auto Presence Responsiveness**: Improved YouTube Music detection, catalog detection, All Sites toggling speed, and title/cover sync.

---

## [1.0.4] - 2026-12-09

### Fixed
- Bug Fixes

---

## [1.0.3] - 2026-12-09

### Fixed
- Bug Fixes

---

## [1.0.2] - 2026-12-09

### Fixed
- Bug Fixes

---

## [1.0.1] - 2026-12-08

### Added
- **Theme-Adaptive Extension Icons**: Dynamically updates the Chrome toolbar icon (`chrome.action.setIcon`) and SVG favicon based on the active browser/Chrome light or dark color scheme via Offscreen/UI listeners.
- **Audio vs. Video Auto-Detection (`Listening to` / `Watching`)**: `content.js` detects `<audio>` elements, audio JSON-LD (`AudioObject` / `MusicRecording`), and `music.*` / `audio.*` OpenGraph tags so `background.js`, `popup.js`, and `options.js` automatically use Discord `type: 2` (`Listening to`) instead of `Watching` for audio playback.
- **Watch Together Linking**: Added deep linking options in Settings to open what you are watching (or a custom room URL) when clicking the Watch button, Line 1 media title (`details_url`), or cover artwork (`large_url`), with sensitive tracking query parameters stripped.
- **Open Browser Tabs Picker in Add Sites**: Moved live browser tab selection into the Add Sites modal so you can pick open tabs directly into Whitelist, Blocklist, or Home-page exclusions.
- **Global & Per-Site CSS Override Expansion**: Added **Episode Name CSS selector** input and list summary support for per-site overrides (`options.html`, `options.js`, and `RepresenceWorkbench.tsx`), alongside improved generic OpenGraph, JSON-LD, MediaSession, and DOM fallbacks for non-hardcoded sites.
- **Settings Backup & Restore (JSON)**: Added non-secret JSON export/import in **Settings > Updates & Maintenance** (explicitly omitting Discord tokens, encryption keys, and asset caches).
- **Always-Accessible Popup Version Switcher**: Added a version indicator and **Versions & Updates** toggle at the bottom of the popup so users can view installed versions, update, or switch/downgrade anytime.
- **Project Documentation & Legal Files**: Added root `README.md`, `CHANGELOG.md`, `TOS.md`, `PRIVACY_POLICY.md`, and GNU Affero General Public License v3 (`LICENSE`), plus `icons/favicon.svg` in the Next.js workbench download bundle.

### Changed
- **Removed Third-Party PreMiD Application ID**: Removed the legacy third-party relay `application_id` fallback (`503557087041683458` / `1196088332978008164`) from `background.js` and `RepresenceWorkbench.tsx`, keeping automatic scrubbing of stored legacy IDs so no unintended PreMiD branding ever appears.
- **AniList Cover Fallback Scoped to Anime**: Restricted AniList GraphQL cover lookups to anime hosts, anime keywords, or episode-numbered anime content so non-anime sites (e.g., general YouTube videos, music, Twitch) never receive unrelated anime posters.
- **Smart Multi-Tab Fallback**: Extracted `selectBestFallbackTabId()` in `background.js` to prioritize actively playing tabs over paused or browsing tabs whenever the tracked tab closes, clears playback, or becomes filtered.
- **Custom Presence & Platform Formatting**: Placed Activity Name inline after Activity Type, kept Line 1 strictly for Details (no fallback title leakage onto Line 2), limited activity platform badges to `PlayStation 5`, `PlayStation 4`, and `Xbox`, allowed blank Activity Name when preferred, and cleared/disabled Activity Name when a platform badge is selected.
- **Site Access Rules Controls**: Kept **All Sites** strictly as a UI search filter pill and added dedicated toggles for **Detect All Sites** and **Enable Blocklist Filtering**.
- **Scrollbars & Layout Stability**: Prevented extension Settings scrollbar layout shifts via `scrollbar-gutter: stable` and styled custom scrollbars to match Represence light/dark palettes.
- **Release Versioning Workflows**: Fixed release version calculation in `.github/workflows/release-extension.yml` (using existing releases/tags instead of skipping versions) and added `Manual Release.yml`, `Version Removal.yml`, and `fix-extension-version.yml`.

---

## [1.0.0] - Initial Unpacked Release

### Added
- Manifest V3 Chrome Extension (`Represence`) connecting directly to Discord Gateway v10 (`wss://gateway.discord.gg`) through an Offscreen Document and `declarativeNetRequest` `Origin` header rules.
- Automatic media scraping on popular anime & video sites with HTML5 playback progress synchronization, pause handling, and AniList cover lookup.
- Custom Rich Presence editor, saved presets, Discord Web 1-click account linking, AES-GCM encrypted local token storage, and GitHub Releases in-place folder updater.
- Companion Next.js Workbench for interactive Rich Presence previewing and `.zip` extension packaging.
