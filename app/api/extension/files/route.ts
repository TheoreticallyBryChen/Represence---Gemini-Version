import { NextResponse } from 'next/server';
import { fetchExtensionFilesFromServerOrGitHub } from '@/lib/github-updater';

export const dynamic = 'force-dynamic';

export async function GET() {
  const corsHeaders: Record<string, string> = {
    'Cache-Control': 'no-store, max-age=0',
    'Access-Control-Allow-Origin': '*',
  };

  const payload = await fetchExtensionFilesFromServerOrGitHub();
  return NextResponse.json(payload, { headers: corsHeaders });
}
