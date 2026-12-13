'use client';

import React from 'react';

export function TermsOfServiceContent() {
  return (
    <div className="space-y-3 text-xs leading-relaxed text-[#444746] dark:text-[#E8EAED]/85">
      <div className="font-mono text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
        Effective Date: December 12, 2026 · License: GNU AGPLv3
      </div>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        1. Acceptance of Terms &amp; Definitions
      </h3>
      <p>
        These Terms of Service (&ldquo;<strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Terms</strong>&rdquo;) govern your installation, access to, and use of the{' '}
        <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Represence</strong> Chrome/Chromium browser extension, its companion web workbench, and accompanying documentation (collectively, &ldquo;Represence&rdquo; or the &ldquo;Software&rdquo;), maintained as an independent open-source project (&ldquo;Maintainer&rdquo;). By clicking &ldquo;Accept &amp; Continue&rdquo; or &ldquo;Agree &amp; Enable&rdquo;, installing, or using Represence, you acknowledge that you have read, understood, and agree to these Terms and the Privacy Policy. If you do not agree, keep Represence disabled and uninstall or cease using the Software.
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        2. Eligibility
      </h3>
      <p>
        You represent and warrant that you are of legal age to form a binding agreement in your jurisdiction (or have verifiable parental or legal guardian consent where permitted by law), and that you meet the minimum age requirements of Discord and every third-party service connected through Represence (at least 13 years of age, or higher where required by local digital consent law).
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        3. Open-Source License &amp; Intellectual Property
      </h3>
      <ul className="list-disc pl-4 space-y-1.5">
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">GNU AGPLv3 Governance</strong>: Your rights to use, study, modify, and redistribute the source code—including remote network interaction obligations under Section 13—are governed by the{' '}
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">
            GNU Affero General Public License, Version 3 (GNU AGPLv3)
          </strong>
          . In the event of conflict regarding code licensing or distribution, GNU AGPLv3 controls.
        </li>
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">No Affiliation or Endorsement</strong>: Represence is an independent open-source utility and is not affiliated with, endorsed by, sponsored by, or officially connected with Discord Inc., AniList, GitHub Inc., Buy Me a Coffee, or any website detected by the Software.
        </li>
      </ul>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        4. Client-Side Operation &amp; Third-Party Services
      </h3>
      <p>
        Represence operates strictly client-side in your browser with no developer-hosted account service or SLA. External connections occur directly from your browser at your configuration:
      </p>
      <ul className="list-disc pl-4 space-y-1.5">
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Discord Gateway &amp; API</strong>: Linking a Discord session token or optional Discord Application ID over{' '}
          <code className="font-mono text-[11px]">wss://gateway.discord.gg</code> and{' '}
          <code className="font-mono text-[11px]">discord.com/api/v9/*</code> is voluntary and at your sole discretion and risk. You are solely responsible for complying with Discord&apos;s Terms of Service, Developer Terms, and Community Guidelines.
        </li>
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Websites Visited</strong>: Playback detection runs locally only on tabs permitted by your Site Access Rules (Whitelist, Blocklist, and Home-page exclusions). You are responsible for rule configuration and compliance with visited sites&apos; terms.
        </li>
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">AniList, GitHub &amp; Support Links</strong>: Optional anime cover/title lookups query AniList GraphQL (<code className="font-mono text-[11px]">graphql.anilist.co</code>), update checks query public GitHub APIs, and optional Buy Me a Coffee links navigate externally under third-party terms.
        </li>
      </ul>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        5. Acceptable Use &amp; Prohibited Conduct
      </h3>
      <ul className="list-disc pl-4 space-y-1.5">
        <li>Do not impersonate others or publish unlawful, harassing, defamatory, fraudulent, or infringing content in Rich Presence fields or Watch Together URLs.</li>
        <li>Do not circumvent Discord rate limits, automate spam, or disrupt third-party services.</li>
        <li>Do not redistribute modified copies without honoring GNU AGPLv3 source-disclosure requirements, copyright attributions, and legal notices.</li>
      </ul>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        6. Disclaimer of Warranties
      </h3>
      <p>
        Consistent with GNU AGPLv3 Sections 15–16, TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, REPRESENCE IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE,&rdquo; WITH ALL FAULTS AND WITHOUT WARRANTY OF ANY KIND, EXPRESS, IMPLIED, OR STATUTORY, INCLUDING IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, NON-INFRINGEMENT, ACCURACY OF SCRAPED METADATA OR ARTWORK, OR UNINTERRUPTED OPERATION. THE ENTIRE RISK OF QUALITY AND PERFORMANCE RESTS WITH YOU.
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        7. Limitation of Liability
      </h3>
      <p>
        TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL THE REPRESENCE MAINTAINER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, EXEMPLARY, OR PUNITIVE DAMAGES (INCLUDING DISCORD ACCOUNT SUSPENSION OR TERMINATION, DATA LOSS, OR SERVICE INTERRUPTION) ARISING OUT OF YOUR USE OF OR INABILITY TO USE REPRESENCE. BECAUSE REPRESENCE IS DISTRIBUTED FREE OF CHARGE AS OPEN-SOURCE SOFTWARE, AGGREGATE LIABILITY SHALL NOT EXCEED ZERO U.S. DOLLARS ($0.00), EXCEPT WHERE LIABILITY CANNOT BE EXCLUDED UNDER MANDATORY LAW.
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        8. Indemnification
      </h3>
      <p>
        To the maximum extent permitted by applicable law, you agree to indemnify and hold harmless the Represence Maintainer and contributors from any third-party claims, liabilities, damages, or expenses arising from your misuse of Represence, content or Watch Together URLs you broadcast, or violation of these Terms or third-party terms of service.
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        9. Termination, Consent Revocation &amp; Modifications
      </h3>
      <p>
        You may revoke consent anytime in Settings (immediately halting scraping and Discord Gateway connections) or uninstall Represence. The Maintainer may update these Terms alongside future releases; continued use after revised Terms take effect constitutes acceptance.
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        10. Severability, Entire Agreement &amp; Contact
      </h3>
      <p>
        If any provision is held unenforceable, remaining provisions stay in full effect. Together with the Privacy Policy and GNU AGPLv3 <code className="font-mono text-[11px]">LICENSE</code>, these Terms form the complete agreement. Legal inquiries:{' '}
        <a
          href="mailto:contact.brcsh@gmail.com"
          className="text-[#1A73E8] dark:text-[#8AB4F8] hover:underline font-medium"
        >
          contact.brcsh@gmail.com
        </a>
        .
      </p>
    </div>
  );
}

export function PrivacyPolicyContent() {
  return (
    <div className="space-y-3 text-xs leading-relaxed text-[#444746] dark:text-[#E8EAED]/85">
      <div className="font-mono text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
        Effective Date: December 12, 2026 · Architecture: Local-First · Zero Telemetry
      </div>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        1. Scope &amp; Data Controller Notice
      </h3>
      <p>
        This Privacy Policy explains how the <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Represence</strong> Chrome/Chromium extension and companion web workbench process data. Represence operates{' '}
        <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">zero</strong> developer-owned backend servers, cloud databases, analytics pipelines, crash reporters, or ad trackers. The Maintainer (<code className="font-mono text-[11px]">contact.brcsh@gmail.com</code>) never collects, views, stores, logs, rents, or sells your browsing history, Discord token, or profile.
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        2. Information Processed Locally on Your Device
      </h3>
      <ul className="list-disc pl-4 space-y-1.5">
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Authentication Credentials (Encrypted &amp; Write-Only)</strong>: Discord tokens are encrypted locally using a{' '}
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">256-bit AES-GCM</strong> Web Crypto key stored in IndexedDB (<code className="font-mono text-[11px]">represence-keystore</code>) with ciphertext saved in <code className="font-mono text-[11px]">chrome.storage.local</code>. Token fields remain strictly write-only and are excluded from JSON Settings Backups. Any optional Application ID is stored locally in <code className="font-mono text-[11px]">chrome.storage.local</code>.
        </li>
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Active Tab URLs &amp; Playback Metadata</strong>: When consent is granted and a tab matches your Site Access Rules, <code className="font-mono text-[11px]">content.js</code> reads <code className="font-mono text-[11px]">&lt;video&gt;</code>/<code className="font-mono text-[11px]">&lt;audio&gt;</code> timestamps, play/pause status, and page metadata (title, OpenGraph, JSON-LD, MediaSession, or CSS selectors). Browsing history is never archived; only active playback metadata is held transiently in memory to format Rich Presence.
        </li>
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Preferences, Site Rules &amp; File Handles</strong>: Themes, Custom Presence drafts/presets, Whitelist/Blocklist/Home exclusions, Watch Together preferences, and your optional linked update <code className="font-mono text-[11px]">FileSystemDirectoryHandle</code> stay strictly on your device.
        </li>
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Companion Web Workbench</strong>: Preview edits, <code className="font-mono text-[11px]">.zip</code> packaging, and folder sync run entirely client-side inside your browser.
        </li>
      </ul>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        3. Direct Third-Party Network Transmissions
      </h3>
      <p>
        Outbound requests leave your browser directly to these third-party services only when enabled (each governed by that provider&apos;s own privacy policy):
      </p>
      <ul className="list-disc pl-4 space-y-1.5">
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Discord Gateway &amp; API</strong> (<code className="font-mono text-[11px]">wss://gateway.discord.gg</code>, <code className="font-mono text-[11px]">discord.com/api/v9/*</code>): Transmits your session auth (decrypted transiently in memory) and Rich Presence payload, including optional Watch Together links with sensitive tracking/auth query parameters stripped.
        </li>
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">AniList GraphQL API</strong> (<code className="font-mono text-[11px]">graphql.anilist.co</code>): Sends only cleaned anime media title queries when Auto-fetch cover artwork or official title lookup is enabled on anime-matching content.
        </li>
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">GitHub API &amp; Raw Content</strong> (<code className="font-mono text-[11px]">api.github.com</code>, <code className="font-mono text-[11px]">raw.githubusercontent.com</code>): Fetches public release metadata and extension bundle files during update checks or installs.
        </li>
        <li>
          <strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Buy Me a Coffee</strong> (<code className="font-mono text-[11px]">buymeacoffee.com/theoreticallybrychen</code>): External voluntary support link; Represence has no access to donor or payment information.
        </li>
      </ul>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        4. No Sale, Sharing, Profiling, or Behavioral Advertising
      </h3>
      <p>
        Represence does not sell, rent, or share personal information with data brokers or advertisers, uses zero tracking cookies or ad SDKs, and performs no cross-site tracking or automated profiling.
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        5. Security Safeguards &amp; Storage Limitations
      </h3>
      <p>
        Represence combines 256-bit AES-GCM token encryption, write-only inputs, declarativeNetRequest origin rules, safe DOM text rendering, and secret exclusion in JSON backups. Client-side security relies on the integrity of your operating system and browser profile; you remain responsible for securing your device.
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        6. Data Retention &amp; Your Deletion Controls
      </h3>
      <ul className="list-disc pl-4 space-y-1.5">
        <li><strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Clear Token</strong>: Delete your encrypted Discord token anytime in Popup or Settings.</li>
        <li><strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Revoke Consent &amp; Restrict Detection</strong>: Click Revoke Consent in TOS &amp; Privacy, disable Rich Presence, Disconnect / Clear, turn off All Sites, or add domains to your Blocklist.</li>
        <li><strong className="text-[#1F1F1F] dark:text-[#E8EAED]">Complete Erasure</strong>: Uninstalling Represence from <code className="font-mono text-[11px]">chrome://extensions</code> permanently erases all <code className="font-mono text-[11px]">chrome.storage.local</code> data and IndexedDB keys/handles.</li>
      </ul>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        7. Children&apos;s Privacy
      </h3>
      <p>
        Represence is not directed to individuals under 13 years of age (or the applicable minimum digital consent age in your jurisdiction) and does not knowingly collect personal information from children.
      </p>

      <h3 className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED] pt-1">
        8. Policy Updates &amp; Contact
      </h3>
      <p>
        Updates are published in the repository alongside revised Effective Dates. Privacy inquiries:{' '}
        <a
          href="mailto:contact.brcsh@gmail.com"
          className="text-[#1A73E8] dark:text-[#8AB4F8] hover:underline font-medium"
        >
          contact.brcsh@gmail.com
        </a>
        .
      </p>
    </div>
  );
}
