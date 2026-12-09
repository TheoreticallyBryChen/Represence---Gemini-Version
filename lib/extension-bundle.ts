export interface ExtensionFileItem {
  path: string;
  name: string;
  language: string;
  description: string;
  content: string;
}

export interface DirectoryHandleLike {
  name: string;
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<DirectoryHandleLike>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<{
    createWritable(): Promise<{
      write(data: Blob | Uint8Array | string): Promise<void>;
      close(): Promise<void>;
    }>;
  }>;
  queryPermission?(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?(descriptor?: { mode?: 'read' | 'readwrite' }): Promise<'granted' | 'denied' | 'prompt'>;
}

export const REPRESENCE_LOGO_PATH =
  'M225.811 0H246.339V20.5282H225.811V0ZM82.113 41.0565H41.0565V20.5282H20.5282V0H61.5847V20.5282H82.113V41.0565ZM164.226 123.169H184.754V143.698H164.226V184.754H123.169V41.0565H143.698V20.5282H164.226V0H205.282V20.5282H225.811V41.0565H164.226V123.169ZM82.113 0H102.641V20.5282H82.113V0ZM102.641 20.5282H123.169V41.0565H102.641V20.5282ZM0 20.5282H20.5282V41.0565H0V20.5282ZM41.0565 123.169H82.113V102.641H41.0565V82.113H82.113V41.0565H102.641V184.754H82.113V143.698H41.0565V123.169ZM184.754 82.113H246.339V102.641H266.867V205.282H246.339V246.339H225.811V102.641H205.282V123.169H184.754V82.113ZM184.754 184.754H205.282V205.282H184.754V184.754ZM61.5847 205.282H184.754V225.811H164.226V246.339H123.169V225.811H61.5847V205.282ZM41.0565 225.811H61.5847V246.339H41.0565V225.811ZM205.282 246.339H225.811V266.867H205.282V246.339ZM184.754 266.867H205.282V287.395H184.754V266.867ZM143.698 266.867H164.226V287.395H143.698V266.867ZM164.226 287.395H184.754V307.924H164.226V287.395Z';

export function drawRepresenceIconToCanvas(canvas: HTMLCanvasElement, size: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const scale = size / 308;
  const offsetX = (size - 267 * scale) / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(offsetX, 0);
  ctx.scale(scale, scale);

  const grad = ctx.createLinearGradient(-20.5282, 133.839, 267.472, 133.839);
  grad.addColorStop(0, '#2A2A2A');
  grad.addColorStop(1, '#000000');

  ctx.fillStyle = grad;
  ctx.fill(new Path2D(REPRESENCE_LOGO_PATH));
  ctx.restore();
}

export async function renderIconPngBlob(size: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  drawRepresenceIconToCanvas(canvas, size);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error(`Failed to generate ${size}px PNG`));
    }, 'image/png');
  });
}

export async function downloadExtensionZip(files: ExtensionFileItem[]): Promise<void> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const root = zip.folder('represence-extension');
  if (!root) return;

  for (const file of files) {
    root.file(file.path, file.content);
  }

  for (const size of [16, 48, 128]) {
    const blob = await renderIconPngBlob(size);
    root.file(`icons/icon${size}.png`, blob);
  }

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'represence-extension-mv3.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function downloadChromeWebStoreZip(files: ExtensionFileItem[]): Promise<void> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();

  // Chrome Web Store expects manifest.json at the archive root without dev-only helpers
  for (const file of files) {
    if (file.path === 'README.md' || file.path === 'icons/generate-icons.html') continue;
    zip.file(file.path, file.content);
  }

  for (const size of [16, 48, 128]) {
    const blob = await renderIconPngBlob(size);
    zip.file(`icons/icon${size}.png`, blob);
  }

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'represence-cws-package.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// In-place Local Folder Sync (File System Access API + IndexedDB Handle)
// ---------------------------------------------------------------------------

const FS_DB_NAME = 'represence-fs-sync';
const FS_STORE_NAME = 'handles';
const FS_KEY = 'extension-folder';

function openFsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(FS_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(FS_STORE_NAME)) {
        req.result.createObjectStore(FS_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getSavedDirectoryHandle(): Promise<DirectoryHandleLike | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openFsDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(FS_STORE_NAME, 'readonly');
      const req = tx.objectStore(FS_STORE_NAME).get(FS_KEY);
      req.onsuccess = () => resolve((req.result as DirectoryHandleLike) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function saveDirectoryHandle(handle: DirectoryHandleLike): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openFsDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(FS_STORE_NAME, 'readwrite');
      tx.objectStore(FS_STORE_NAME).put(handle, FS_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore IDB persistence error
  }
}

export async function clearSavedDirectoryHandle(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openFsDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(FS_STORE_NAME, 'readwrite');
      tx.objectStore(FS_STORE_NAME).delete(FS_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore IDB delete error
  }
}

export function supportsDirectorySync(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { showDirectoryPicker?: unknown }).showDirectoryPicker === 'function'
  );
}

export async function pickExtensionDirectory(): Promise<DirectoryHandleLike> {
  const picker = (
    window as unknown as {
      showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite'; id?: string }) => Promise<DirectoryHandleLike>;
    }
  ).showDirectoryPicker;
  const handle = await picker({ mode: 'readwrite', id: 'represence-extension-folder' });
  await saveDirectoryHandle(handle);
  return handle;
}

async function ensureWritePermission(handle: DirectoryHandleLike): Promise<boolean> {
  if (typeof handle.queryPermission === 'function') {
    const perm = await handle.queryPermission({ mode: 'readwrite' });
    if (perm === 'granted') return true;
  }
  if (typeof handle.requestPermission === 'function') {
    const perm = await handle.requestPermission({ mode: 'readwrite' });
    return perm === 'granted';
  }
  return true;
}

async function writeRelativeFile(
  rootDir: DirectoryHandleLike,
  relPath: string,
  data: Blob | Uint8Array | string
): Promise<void> {
  const parts = relPath.split('/').filter(Boolean);
  let dir = rootDir;
  for (let i = 0; i < parts.length - 1; i++) {
    dir = await dir.getDirectoryHandle(parts[i], { create: true });
  }
  const fileHandle = await dir.getFileHandle(parts[parts.length - 1], { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(data);
  await writable.close();
}

export async function syncExtensionToDirectory(
  files: ExtensionFileItem[],
  handle: DirectoryHandleLike
): Promise<{ fileCount: number }> {
  const granted = await ensureWritePermission(handle);
  if (!granted) {
    throw new Error('Folder write permission was denied.');
  }

  let count = 0;
  for (const file of files) {
    await writeRelativeFile(handle, file.path, file.content);
    count += 1;
  }

  for (const size of [16, 48, 128]) {
    const blob = await renderIconPngBlob(size);
    await writeRelativeFile(handle, `icons/icon${size}.png`, blob);
    count += 1;
  }

  return { fileCount: count };
}

const IGNORED_UPLOAD_SEGMENTS = new Set(['.git', 'node_modules', '__MACOSX', '.DS_Store', 'Thumbs.db']);

export interface UploadedFileInputItem {
  file: File;
  relPath?: string;
}

export async function syncUploadedEntriesToDirectory(
  items: UploadedFileInputItem[],
  handle: DirectoryHandleLike
): Promise<{ fileCount: number; version: string }> {
  const entries = items.map((item) => {
    const rawRel = (item.relPath || item.file.webkitRelativePath || item.file.name || '').replace(/\\/g, '/');
    const parts = rawRel.split('/').filter(Boolean);
    return { file: item.file, parts };
  });

  const manifestEntries = entries
    .filter((entry) => entry.parts[entry.parts.length - 1] === 'manifest.json')
    .sort((a, b) => a.parts.length - b.parts.length);

  if (manifestEntries.length === 0) {
    throw new Error('Selected folder does not contain a manifest.json file.');
  }

  const basePrefix = manifestEntries[0].parts.slice(0, -1);
  const resolved: Array<{ relPath: string; file: File }> = [];
  let manifestFile: File | null = null;

  for (const entry of entries) {
    if (entry.parts.length <= basePrefix.length) continue;
    let matchesPrefix = true;
    for (let i = 0; i < basePrefix.length; i++) {
      if (entry.parts[i] !== basePrefix[i]) {
        matchesPrefix = false;
        break;
      }
    }
    if (!matchesPrefix) continue;

    const relParts = entry.parts.slice(basePrefix.length);
    if (
      relParts.length === 0 ||
      relParts.some(
        (p) =>
          p === '.' ||
          p === '..' ||
          p.includes('\0') ||
          IGNORED_UPLOAD_SEGMENTS.has(p) ||
          p.startsWith('.')
      )
    ) {
      continue;
    }

    const relPath = relParts.join('/');
    if (relPath === 'manifest.json') {
      manifestFile = entry.file;
    }
    resolved.push({ relPath, file: entry.file });
  }

  if (!manifestFile || resolved.length === 0) {
    throw new Error('Could not locate valid extension files in the uploaded folder.');
  }

  let parsedManifest: { version?: unknown; manifest_version?: unknown };
  try {
    parsedManifest = JSON.parse(await manifestFile.text()) as {
      version?: unknown;
      manifest_version?: unknown;
    };
  } catch {
    throw new Error('Uploaded manifest.json is not valid JSON.');
  }

  const version =
    typeof parsedManifest.version === 'string' ? parsedManifest.version.trim() : '';
  if (!version || typeof parsedManifest.manifest_version !== 'number') {
    throw new Error('Uploaded manifest.json is missing required version or manifest_version.');
  }

  const granted = await ensureWritePermission(handle);
  if (!granted) {
    throw new Error('Folder write permission was denied.');
  }

  let fileCount = 0;
  for (const item of resolved) {
    const buf = await item.file.arrayBuffer();
    await writeRelativeFile(handle, item.relPath, new Uint8Array(buf));
    fileCount += 1;
  }

  return { fileCount, version };
}

export async function syncUploadedFolderToDirectory(
  fileList: FileList,
  handle: DirectoryHandleLike
): Promise<{ fileCount: number; version: string }> {
  return syncUploadedEntriesToDirectory(
    Array.from(fileList).map((file) => ({ file })),
    handle
  );
}

export async function syncUploadedAutoToDirectory(
  items: UploadedFileInputItem[],
  handle: DirectoryHandleLike
): Promise<{ fileCount: number; version: string; kind: 'zip' | 'folder' }> {
  if (items.length === 1) {
    const file = items[0].file;
    const name = String(file.name || '').toLowerCase();
    const type = String(file.type || '').toLowerCase();
    if (
      name.endsWith('.zip') ||
      type === 'application/zip' ||
      type === 'application/x-zip-compressed' ||
      type === 'multipart/x-zip'
    ) {
      const res = await syncUploadedZipToDirectory(file, handle);
      return { ...res, kind: 'zip' };
    }
  }
  const res = await syncUploadedEntriesToDirectory(items, handle);
  return { ...res, kind: 'folder' };
}

export async function syncUploadedZipToDirectory(
  zipFile: File,
  handle: DirectoryHandleLike
): Promise<{ fileCount: number; version: string }> {
  const MAX_ZIP_BYTES = 80 * 1024 * 1024;
  if (zipFile.size > MAX_ZIP_BYTES) {
    throw new Error('Selected .zip archive is too large (max 80 MB).');
  }

  const JSZip = (await import('jszip')).default;
  const archive = await JSZip.loadAsync(await zipFile.arrayBuffer());

  const fileEntries = Object.values(archive.files)
    .filter((entry) => !entry.dir)
    .map((entry) => {
      const cleanName = entry.name.replace(/\\/g, '/').replace(/^\/+/, '');
      const parts = cleanName.split('/').filter(Boolean);
      return { entry, parts };
    })
    .filter(
      (item) =>
        item.parts.length > 0 &&
        !item.parts.some(
          (p) => p === '.' || p === '..' || p.includes('\0') || IGNORED_UPLOAD_SEGMENTS.has(p)
        )
    );

  const manifestEntries = fileEntries
    .filter((item) => item.parts[item.parts.length - 1] === 'manifest.json')
    .sort((a, b) => a.parts.length - b.parts.length);

  if (manifestEntries.length === 0) {
    throw new Error('Uploaded .zip does not contain a manifest.json file.');
  }

  const basePrefix = manifestEntries[0].parts.slice(0, -1);
  const resolved: Array<{ relPath: string; entry: (typeof fileEntries)[number]['entry'] }> = [];
  let manifestEntry: (typeof fileEntries)[number]['entry'] | null = null;

  for (const item of fileEntries) {
    if (item.parts.length <= basePrefix.length) continue;
    let matchesPrefix = true;
    for (let i = 0; i < basePrefix.length; i++) {
      if (item.parts[i] !== basePrefix[i]) {
        matchesPrefix = false;
        break;
      }
    }
    if (!matchesPrefix) continue;

    const relParts = item.parts.slice(basePrefix.length);
    if (
      relParts.length === 0 ||
      relParts.some(
        (p) =>
          p === '.' ||
          p === '..' ||
          p.includes('\0') ||
          IGNORED_UPLOAD_SEGMENTS.has(p) ||
          p.startsWith('.')
      )
    ) {
      continue;
    }

    const relPath = relParts.join('/');
    if (relPath === 'manifest.json') {
      manifestEntry = item.entry;
    }
    resolved.push({ relPath, entry: item.entry });
  }

  if (!manifestEntry || resolved.length === 0) {
    throw new Error('Could not locate valid extension files inside the uploaded .zip archive.');
  }

  let parsedManifest: { version?: unknown; manifest_version?: unknown };
  try {
    parsedManifest = JSON.parse(await manifestEntry.async('string')) as {
      version?: unknown;
      manifest_version?: unknown;
    };
  } catch {
    throw new Error('Uploaded manifest.json inside the .zip archive is not valid JSON.');
  }

  const version =
    typeof parsedManifest.version === 'string' ? parsedManifest.version.trim() : '';
  if (!version || typeof parsedManifest.manifest_version !== 'number') {
    throw new Error('Uploaded manifest.json is missing required version or manifest_version.');
  }

  const granted = await ensureWritePermission(handle);
  if (!granted) {
    throw new Error('Folder write permission was denied.');
  }

  let fileCount = 0;
  for (const item of resolved) {
    const bytes = await item.entry.async('uint8array');
    await writeRelativeFile(handle, item.relPath, bytes);
    fileCount += 1;
  }

  return { fileCount, version };
}

