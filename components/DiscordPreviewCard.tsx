'use client';
/* eslint-disable @next/next/no-img-element */

import React, { useState } from 'react';

export interface PresencePreviewData {
  mode: 'auto' | 'custom';
  activityType: 0 | 1 | 2 | 3 | 5;
  streamUrl: string;
  activityName: string;
  details: string;
  state: string;
  largeImageUrl: string;
  largeImageText: string;
  smallImageUrl: string;
  smallImageText: string;
  timestampMode: 'elapsed' | 'countdown' | 'none';
  elapsedSeconds: number;
  durationSeconds: number;
  isPaused: boolean;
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

  const largeErr = Boolean(data.largeImageUrl && failedLargeUrl === data.largeImageUrl);
  const smallErr = Boolean(data.smallImageUrl && failedSmallUrl === data.smallImageUrl);

  const verb = TYPE_HEADERS[data.activityType] || 'Watching';
  const isStreaming = data.activityType === 1;
  const showProgress =
    data.mode === 'auto' && data.showProgressBar && data.durationSeconds > 0;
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

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-900">Live Discord Preview</span>
        <span className="text-xs text-slate-500">
          {data.mode === 'auto' ? 'Auto Presence' : 'Custom Presence'}
        </span>
      </div>

      {/* Authentic Discord Dark Profile Popout Card */}
      <div
        className="rounded-xl overflow-hidden text-[#F2F3F5] select-none"
        style={{
          backgroundColor: '#111214',
          boxShadow: '0 10px 30px rgba(15, 23, 42, 0.18)',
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
              {displayName[0]?.toUpperCase() || 'H'}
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
          className="m-4 mt-3 p-3 rounded-lg space-y-2.5"
          style={{ backgroundColor: '#1E1F22' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[#F2F3F5] truncate">
              {data.activityName ? `${verb} ${data.activityName}` : `${verb} Represence`}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* 60x60 Large Image + 22x22 Circular Small Image Overlay */}
            <div
              className="relative w-[60px] h-[60px] rounded-lg shrink-0 flex items-center justify-center"
              style={{ backgroundColor: '#2B2D31' }}
            >
              {data.largeImageUrl && !largeErr ? (
                <img
                  src={data.largeImageUrl}
                  alt={data.largeImageText || data.activityName}
                  title={data.largeImageText || undefined}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedLargeUrl(data.largeImageUrl)}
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
              )}

              {data.smallImageUrl && !smallErr && (
                <img
                  src={data.smallImageUrl}
                  alt={data.smallImageText || 'Badge'}
                  title={data.smallImageText || undefined}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedSmallUrl(data.smallImageUrl)}
                  className="absolute -bottom-1 -right-1 w-[22px] h-[22px] rounded-full object-cover"
                  style={{
                    border: '3px solid #1E1F22',
                    backgroundColor: '#1E1F22',
                  }}
                />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="text-[13.5px] font-semibold text-[#F2F3F5] truncate">
                {data.details || data.activityName || 'Watching Media'}
              </div>
              {data.state && (
                <div className="text-[12.5px] text-[#DBDEE1] truncate">{data.state}</div>
              )}
              {!showProgress && data.timestampMode !== 'none' && (
                <div className="text-[12px] font-medium tabular-nums pt-0.5" style={{ color: '#23A55A' }}>
                  {data.timestampMode === 'countdown'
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
              {buttons.map((btn, i) => (
                <div
                  key={`${btn.label}-${i}`}
                  className="w-full py-[7px] px-3 rounded-[4px] text-[12.5px] font-medium text-white text-center truncate transition-colors"
                  style={{ backgroundColor: '#4E5058' }}
                >
                  {btn.label}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
