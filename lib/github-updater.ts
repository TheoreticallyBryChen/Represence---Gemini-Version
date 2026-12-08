import fs from 'node:fs/promises';
import path from 'node:path';

export interface ExtensionManifestInfo {
  name: string;
  version: string;
  description: string;
  source: 'github' | 'local';
}

export interface EncodedExtensionFile {
  path: string;
  base64: string;
}

function getGitHubConfig() {
  const rawRepo = (process.env.GITHUB_REPO || 'TheoreticallyBryChen/Represence---Gemini-Version')
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/^\/+|\/+$/g, '');
  const [owner = '', repo = ''] = rawRepo.split('/').filter(Boolean);
  const branch = (process.env.GITHUB_BRANCH || 'main').trim() || 'main';
  const subPath = (process.env.GITHUB_EXTENSION_PATH || 'public/represence-extension')
    .trim()
    .replace(/^\/+|\/+$/g, '');
  const token = (process.env.GITHUB_TOKEN || '').trim();

  return { owner, repo, branch, subPath, token };
}

function buildGitHubHeaders(token: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'Represence-Updater',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function decodeBase64Utf8(b64: string): string {
  return Buffer.from(b64.replace(/\s+/g, ''), 'base64').toString('utf8');
}

async function readLocalManifest(): Promise<ExtensionManifestInfo> {
  const manifestPath = path.join(
    process.cwd(),
    'public',
    'represence-extension',
    'manifest.json'
  );
  try {
    const raw = await fs.readFile(manifestPath, 'utf8');
    const parsed = JSON.parse(raw) as {
      name?: string;
      version?: string;
      description?: string;
    };
    return {
      name: parsed.name || 'Represence',
      version: parsed.version || '1.0.13',
      description: parsed.description || '',
      source: 'local',
    };
  } catch {
    return {
      name: 'Represence',
      version: '1.0.13',
      description: '',
      source: 'local',
    };
  }
}

export async function fetchManifestFromServerOrGitHub(): Promise<ExtensionManifestInfo> {
  const { owner, repo, branch, subPath, token } = getGitHubConfig();
  if (!owner || !repo) {
    return readLocalManifest();
  }

  const headers = buildGitHubHeaders(token);
  const tryFetchAt = async (prefix: string) => {
    const filePath = prefix ? `${prefix}/manifest.json` : 'manifest.json';
    const encoded = filePath.split('/').map(encodeURIComponent).join('/');
    const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encoded}?ref=${encodeURIComponent(branch)}`;
    const res = await fetch(url, { headers, cache: 'no-store' });
    return res;
  };

  try {
    let res = await tryFetchAt(subPath);
    if (res.status === 404 && subPath) {
      const rootRes = await tryFetchAt('');
      if (rootRes.ok) {
        res = rootRes;
      }
    }

    if (res.ok) {
      const json = (await res.json()) as { content?: string };
      if (json?.content) {
        const manifest = JSON.parse(decodeBase64Utf8(json.content)) as {
          name?: string;
          version?: string;
          description?: string;
        };
        return {
          name: manifest.name || 'Represence',
          version: manifest.version || '1.0.13',
          description: manifest.description || '',
          source: 'github',
        };
      }
    }
  } catch {
    // Fall back to local manifest if GitHub is unreachable
  }

  return readLocalManifest();
}

interface GitHubContentItem {
  type: 'file' | 'dir';
  name: string;
  path: string;
  sha: string;
}

async function listGitHubFilesRecursive(
  owner: string,
  repo: string,
  branch: string,
  dirPath: string,
  headers: Record<string, string>
): Promise<GitHubContentItem[]> {
  const encoded = dirPath ? dirPath.split('/').map(encodeURIComponent).join('/') : '';
  const url = encoded
    ? `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encoded}?ref=${encodeURIComponent(branch)}`
    : `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents?ref=${encodeURIComponent(branch)}`;

  const res = await fetch(url, { headers, cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`GitHub contents error ${res.status}`);
  }
  const items = (await res.json()) as GitHubContentItem[];
  if (!Array.isArray(items)) return [];

  const results: GitHubContentItem[] = [];
  for (const item of items) {
    if (item.type === 'dir') {
      results.push(...(await listGitHubFilesRecursive(owner, repo, branch, item.path, headers)));
    } else if (item.type === 'file') {
      results.push(item);
    }
  }
  return results;
}

async function readLocalExtensionFiles(): Promise<{
  version: string;
  source: 'local';
  files: EncodedExtensionFile[];
}> {
  const baseDir = path.join(process.cwd(), 'public', 'represence-extension');
  const manifest = await readLocalManifest();
  const files: EncodedExtensionFile[] = [];

  const walk = async (dir: string, relPrefix: string) => {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(full, rel);
      } else if (entry.isFile()) {
        const buf = await fs.readFile(full);
        files.push({
          path: rel,
          base64: buf.toString('base64'),
        });
      }
    }
  };

  await walk(baseDir, '');
  return { version: manifest.version, source: 'local', files };
}

export async function fetchExtensionFilesFromServerOrGitHub(): Promise<{
  version: string;
  source: 'github' | 'local';
  files: EncodedExtensionFile[];
}> {
  const { owner, repo, branch, subPath, token } = getGitHubConfig();
  if (!owner || !repo) {
    return readLocalExtensionFiles();
  }

  const headers = buildGitHubHeaders(token);

  try {
    let resolvedPrefix = subPath;
    let items: GitHubContentItem[] = [];
    try {
      items = await listGitHubFilesRecursive(owner, repo, branch, subPath, headers);
    } catch {
      if (subPath) {
        resolvedPrefix = '';
        items = await listGitHubFilesRecursive(owner, repo, branch, '', headers);
      } else {
        throw new Error('Failed listing repo root');
      }
    }

    const files: EncodedExtensionFile[] = [];
    let detectedVersion = '1.0.13';

    for (const item of items) {
      const relPath =
        resolvedPrefix && item.path.startsWith(`${resolvedPrefix}/`)
          ? item.path.slice(resolvedPrefix.length + 1)
          : item.path;
      if (!relPath || relPath.startsWith('.')) continue;

      const blobUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${encodeURIComponent(item.sha)}`;
      const blobRes = await fetch(blobUrl, { headers, cache: 'no-store' });
      if (!blobRes.ok) {
        throw new Error(`GitHub blob error ${blobRes.status}`);
      }
      const blobJson = (await blobRes.json()) as { content?: string };
      const cleanB64 = String(blobJson?.content || '').replace(/\s+/g, '');
      files.push({ path: relPath, base64: cleanB64 });

      if (relPath === 'manifest.json') {
        try {
          const parsed = JSON.parse(decodeBase64Utf8(cleanB64)) as { version?: string };
          if (parsed?.version) detectedVersion = parsed.version;
        } catch {
          // Ignore invalid manifest parse
        }
      }
    }

    if (files.length > 0) {
      return {
        version: detectedVersion,
        source: 'github',
        files,
      };
    }
  } catch {
    // Fall back to local extension files on disk if GitHub fetch fails
  }

  return readLocalExtensionFiles();
}
