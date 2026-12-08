import { NextResponse } from 'next/server';
import { fetchManifestFromServerOrGitHub } from '@/lib/github-updater';

export const dynamic = 'force-dynamic';

export async function GET() {
  const corsHeaders: Record<string, string> = {
    'Cache-Control': 'no-store, max-age=0',
    'Access-Control-Allow-Origin': '*',
  };

  const info = await fetchManifestFromServerOrGitHub();
  return NextResponse.json(info, { headers: corsHeaders });
}
