'use client';
/* eslint-disable @next/next/no-img-element */

import React, { useState } from 'react';

export type ActivityPlatform = '' | 'ps5' | 'ps4' | 'xbox';

export type PausedTimestampMode = 'hide' | 'line2' | 'discord';

export interface PresencePreviewData {
  mode: 'auto' | 'custom';
  activityType: 0 | 1 | 2 | 3 | 5;
  streamUrl: string;
  activityName: string;
  activityPlatform?: ActivityPlatform;
  details: string;
  detailsUrl?: string;
  state: string;
  stateUrl?: string;
  largeImageUrl: string;
  largeImageText: string;
  largeImageLinkUrl?: string;
  smallImageUrl: string;
  smallImageText: string;
  timestampMode: 'elapsed' | 'countdown' | 'none';
  pausedTimestampMode?: PausedTimestampMode;
  pausedElapsedSeconds?: number;
  elapsedSeconds: number;
  durationSeconds: number;
  isPaused: boolean;
  isBrowsing?: boolean;
  showProgressBar: boolean;
  button1Label: string;
  button1Url: string;
  button2Label: string;
  button2Url: string;
  discordDisplayName?: string;
  discordUsername?: string;
}

const TYPE_HEADERS: Record<number, string> = {
  0: 'Playing',
  1: 'Streaming',
  2: 'Listening to',
  3: 'Watching',
  5: 'Competing in',
};

const PLAYSTATION_LOGO_PATH =
  'M8.984 2.596v17.547l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.18.76.814.76 1.505v5.875c2.441 1.193 4.362-.002 4.362-3.152 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.39-1.502zm4.656 16.241l6.296-2.275c.715-.258.826-.625.246-.818-.586-.192-1.637-.139-2.357.123l-4.205 1.5V14.98l.24-.085s1.201-.42 2.913-.615c1.696-.18 3.785.03 5.437.661 1.848.601 2.04 1.472 1.576 2.072-.465.6-1.622 1.036-1.622 1.036l-8.544 3.107V18.86zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.615-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-3.996.196-6.038-.479z';

const XBOX_LOGO_PATH =
  'M4.797 15.485c1.124-2.52 3.2-5.44 4.487-6.962-1.248-1.246-2.162-1.931-2.818-2.3A7.977 7.977 0 0 0 4 12c0 1.25.286 2.432.797 3.485zm4.051-10.84C10.448 5.05 12 5.959 12 5.959v-.005s1.552-.904 3.151-1.31A7.974 7.974 0 0 0 12 4c-1.12 0-2.185.23-3.152.645zm8.686 1.578c-.655.37-1.568 1.055-2.816 2.3 1.287 1.523 3.362 4.441 4.486 6.961A7.968 7.968 0 0 0 20 12c0-2.27-.946-4.32-2.466-5.777zm.408 11.133c-1.403-2.236-4.09-4.944-5.942-6.343-1.85 1.4-4.539 4.108-5.941 6.345A7.98 7.98 0 0 0 12 20a7.98 7.98 0 0 0 5.942-2.644zM12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z';

const PLATFORM_META: Record<
  Exclude<ActivityPlatform, ''>,
  { label: string; paths: string[] }
> = {
  ps5: { label: 'PlayStation 5', paths: [PLAYSTATION_LOGO_PATH] },
  ps4: { label: 'PlayStation 4', paths: [PLAYSTATION_LOGO_PATH] },
  xbox: { label: 'Xbox', paths: [XBOX_LOGO_PATH] },
};

function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function DiscordPreviewCard({ data }: { data: PresencePreviewData }) {
  const [failedLargeUrl, setFailedLargeUrl] = useState<string>('');
  const [failedSmallUrl, setFailedSmallUrl] = useState<string>('');

  const safeLargeUrl = isSafeHttpUrl(data.largeImageUrl) ? data.largeImageUrl.trim() : '';
  const safeSmallUrl = isSafeHttpUrl(data.smallImageUrl) ? data.smallImageUrl.trim() : '';
  const safeDetailsLink = data.detailsUrl && isSafeHttpUrl(data.detailsUrl) ? data.detailsUrl.trim() : '';
  const safeStateLink = data.stateUrl && isSafeHttpUrl(data.stateUrl) ? data.stateUrl.trim() : '';
  const safeLargeLink =
    data.largeImageLinkUrl && isSafeHttpUrl(data.largeImageLinkUrl)
      ? data.largeImageLinkUrl.trim()
      : '';
  const largeErr = Boolean(safeLargeUrl && failedLargeUrl === safeLargeUrl);
  const smallErr = Boolean(safeSmallUrl && failedSmallUrl === safeSmallUrl);

  const verb = data.isBrowsing ? 'Online in' : TYPE_HEADERS[data.activityType] || 'Watching';
  const isStreaming = !data.isBrowsing && data.activityType === 1;
  const pausedMode = data.pausedTimestampMode || 'hide';

  // In hide mode while paused, show elapsed time starting from 00:00 without the progress bar.
  // In discord mode while paused, show the Discord default playing progress bar / timestamp.
  const isPausedHideMode = !data.isBrowsing && data.isPaused && pausedMode === 'hide';
  const allowTimestamps =
    !data.isBrowsing && (!data.isPaused || pausedMode === 'discord');

  const showProgress =
    allowTimestamps &&
    data.mode === 'auto' &&
    (data.showProgressBar || (data.isPaused && pausedMode === 'discord')) &&
    data.durationSeconds > 0;

  const pct =
    data.durationSeconds > 0
      ? Math.min(100, Math.max(0, (data.elapsedSeconds / data.durationSeconds) * 100))
      : 0;

  const buttons = [
    { label: data.button1Label.trim(), url: data.button1Url.trim() },
    { label: data.button2Label.trim(), url: data.button2Url.trim() },
  ].filter((b) => b.label.length > 0);

  const displayName = data.discordDisplayName?.trim() || 'Discord User';
  const username = data.discordUsername?.trim() || 'username';
  const platformInfo =
    data.activityPlatform && data.activityPlatform in PLATFORM_META
      ? PLATFORM_META[data.activityPlatform]
      : null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-semibold text-[#1F1F1F] dark:text-[#E8EAED]">
          Live Discord Preview
        </span>
        <span className="text-xs font-semibold text-[#1A73E8] dark:text-[#8AB4F8]">
          {data.mode === 'auto' ? 'Auto Presence' : 'Custom Presence'}
        </span>
      </div>

      {/* Authentic Discord Dark Profile Popout Card */}
      <div
        className="rounded-[18px] overflow-hidden text-[#F2F3F5] select-none border border-white/10"
        style={{
          backgroundColor: '#111214',
          boxShadow: '0 14px 40px rgba(15, 23, 42, 0.28), 0 1px 4px rgba(15, 23, 42, 0.16)',
        }}
      >
        {/* Profile Banner */}
        <div
          className="h-[60px] transition-colors"
          style={{ backgroundColor: isStreaming ? '#593695' : '#5865F2' }}
        />

        {/* Avatar with #111214 cutout ring and authentic status dot */}
        <div className="px-4 -mt-[38px] flex items-end justify-between">
          <div
            className="relative w-20 h-20 rounded-full flex items-center justify-center shrink-0"
            style={{
              backgroundColor: '#2B2D31',
              border: '6px solid #111214',
            }}
          >
            <span className="text-2xl font-bold text-[#F2F3F5]">
              {displayName[0]?.toUpperCase() || 'R'}
            </span>
            <span
              title={isStreaming ? 'Streaming' : 'Online'}
              className="absolute -bottom-0.5 -right-0.5 w-[22px] h-[22px] rounded-full"
              style={{
                backgroundColor: isStreaming ? '#593695' : '#23A55A',
                border: '4px solid #111214',
              }}
            />
          </div>
        </div>

        {/* Display Name & Handle */}
        <div className="px-4 pt-2.5 pb-3">
          <div className="text-[18px] font-bold leading-tight text-[#F2F3F5] truncate">
            {displayName}
          </div>
          <div className="text-[13px] text-[#B5BAC1] mt-0.5 truncate">{username}</div>
        </div>

        <div className="mx-4 h-px" style={{ backgroundColor: '#26272B' }} />

        {/* Activity Block (#1E1F22) */}
        <div
          className="m-4 mt-3 p-3 rounded-xl space-y-2.5"
          style={{ backgroundColor: '#1E1F22' }}
        >
          <div className="flex items-center justify-start gap-1.5 min-w-0">
            <span className="text-[12px] font-semibold text-[#F2F3F5] truncate min-w-0">
              {data.activityName ? `${verb} ${data.activityName}` : verb}
            </span>
            {platformInfo && (
              <span
                title={platformInfo.label}
                aria-label={platformInfo.label}
                className="inline-flex items-center justify-center text-[#B5BAC1] shrink-0"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  fillRule="evenodd"
                  clipRule="evenodd"
                  aria-hidden="true"
                >
                  {platformInfo.paths.map((d, i) => (
                    <path key={i} d={d} />
                  ))}
                </svg>
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* 60x60 Large Image + 22x22 Circular Small Image Overlay */}
            <div
              className="relative w-[60px] h-[60px] rounded-lg shrink-0 flex items-center justify-center"
              style={{ backgroundColor: '#2B2D31' }}
            >
              {(() => {
                const artContent =
                  safeLargeUrl && !largeErr ? (
                    <img
                      src={safeLargeUrl}
                      alt={data.largeImageText.trim() || data.activityName || 'Artwork'}
                      title={data.largeImageText.trim() || undefined}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedLargeUrl(safeLargeUrl)}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <svg width="26" height="30" viewBox="0 0 267 308" fill="none" aria-hidden="true">
                      <path
                        d="M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z"
                        fill="url(#paint0_linear_preview_logo)"
                      />
                      <defs>
                        <linearGradient
                          id="paint0_linear_preview_logo"
                          x1="-20.5282"
                          y1="133.839"
                          x2="267.472"
                          y2="133.839"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop stopColor="#F2F3F5" />
                          <stop offset="1" stopColor="#D4D4D8" />
                        </linearGradient>
                      </defs>
                    </svg>
                  );
                return safeLargeLink ? (
                  <a
                    href={safeLargeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={data.largeImageText.trim() || safeLargeLink}
                    className="w-full h-full rounded-lg flex items-center justify-center hover:opacity-90 transition-opacity"
                  >
                    {artContent}
                  </a>
                ) : (
                  artContent
                );
              })()}

              {safeSmallUrl && !smallErr && (
                <img
                  src={safeSmallUrl}
                  alt={data.smallImageText || 'Badge'}
                  title={data.smallImageText || undefined}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedSmallUrl(safeSmallUrl)}
                  className="absolute -bottom-1 -right-1 w-[22px] h-[22px] rounded-full object-cover"
                  style={{
                    border: '3px solid #1E1F22',
                    backgroundColor: '#1E1F22',
                  }}
                />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-0.5">
              {(() => {
                const titleLine =
                  data.mode === 'custom'
                    ? data.details.trim()
                    : data.details || data.activityName || 'Watching Media';
                if (!titleLine) {
                  if (data.mode === 'custom' && data.state.trim()) {
                    return (
                      <div className="text-[13.5px] font-semibold select-none" aria-hidden="true">
                        {'\u00A0'}
                      </div>
                    );
                  }
                  return null;
                }
                return (
                  <div className="text-[13.5px] font-semibold text-[#F2F3F5] truncate">
                    {safeDetailsLink ? (
                      <a
                        href={safeDetailsLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={safeDetailsLink}
                        className="hover:underline text-[#F2F3F5]"
                      >
                        {titleLine}
                      </a>
                    ) : (
                      titleLine
                    )}
                  </div>
                );
              })()}
              {data.state && (
                <div className="text-[12.5px] text-[#DBDEE1] truncate">
                  {safeStateLink ? (
                    <a
                      href={safeStateLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={safeStateLink}
                      className="hover:underline text-[#DBDEE1]"
                    >
                      {data.state}
                    </a>
                  ) : (
                    data.state
                  )}
                </div>
              )}
              {(isPausedHideMode || (allowTimestamps && !showProgress && data.timestampMode !== 'none')) && (
                <div className="text-[12px] font-medium tabular-nums pt-0.5" style={{ color: '#23A55A' }}>
                  {isPausedHideMode
                    ? `${formatTime(data.pausedElapsedSeconds ?? 0)} elapsed`
                    : data.timestampMode === 'countdown'
                    ? `${formatTime(Math.max(0, data.durationSeconds - data.elapsedSeconds))} left`
                    : `${formatTime(data.elapsedSeconds)} elapsed`}
                </div>
              )}
            </div>
          </div>

          {showProgress && (
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-[11px] font-mono tabular-nums text-[#B5BAC1]">
                {formatTime(data.elapsedSeconds)}
              </span>
              <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ backgroundColor: '#3F4147' }}>
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct.toFixed(1)}%`, backgroundColor: '#F2F3F5' }}
                />
              </div>
              <span className="text-[11px] font-mono tabular-nums text-[#B5BAC1]">
                {formatTime(data.durationSeconds)}
              </span>
            </div>
          )}

          {buttons.length > 0 && (
            <div className="flex flex-col gap-1.5 pt-1">
              {buttons.map((btn, i) => {
                const safeBtnUrl = isSafeHttpUrl(btn.url) ? btn.url.trim() : '';
                return safeBtnUrl ? (
                  <a
                    key={`${btn.label}-${i}`}
                    href={safeBtnUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={safeBtnUrl}
                    className="block w-full py-[7px] px-3 rounded-lg text-[12.5px] font-medium text-white text-center truncate transition-colors bg-[#4E5058] hover:bg-[#5C5E66]"
                  >
                    {btn.label}
                  </a>
                ) : (
                  <div
                    key={`${btn.label}-${i}`}
                    className="w-full py-[7px] px-3 rounded-lg text-[12.5px] font-medium text-white text-center truncate transition-colors"
                    style={{ backgroundColor: '#4E5058' }}
                  >
                    {btn.label}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
