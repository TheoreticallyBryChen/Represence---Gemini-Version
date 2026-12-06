# Represence (Manifest V3)

App-less Chrome Extension that broadcasts live Discord Rich Presence directly from your browser using Discord Gateway v10 WebSockets—no desktop companion app or local RPC server required.

## Installation (Load Unpacked)

1. Ensure the `icons/` directory contains `icon16.png`, `icon48.png`, and `icon128.png` (pre-generated in this bundle, or regenerate via `icons/generate-icons.html`).
2. Open `chrome://extensions` in Chrome or Chromium.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select this `represence-extension` folder.
5. Open the Represence popup and press **Open Discord & Auto-Get Token**. It opens `discord.com/app` and retrieves your token automatically once you are signed in (no DevTools or desktop app needed; manual token paste is also available as an optional fallback).

## Token Privacy & Security

- Your Discord session token is stored strictly inside `chrome.storage.local` on your device.
- Represence never transmits your token to any third-party server; it communicates solely with `wss://gateway.discord.gg/?v=10&encoding=json` and `https://discord.com/api/v9/*`.
- Never share your token, commit it to source control, or paste it into untrusted websites.
