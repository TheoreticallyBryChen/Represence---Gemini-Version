let ws = null;

function notifyBackground(payload) {
  chrome.runtime
    .sendMessage({ target: 'background', ...payload })
    .catch(() => {
      // Background service worker waking up
    });
}

function getChromePrefersDark() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return Boolean(window.matchMedia('(prefers-color-scheme: dark)').matches);
}

const chromeThemeMq =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

function reportChromeTheme() {
  notifyBackground({
    type: 'CHROME_THEME_CHANGED',
    isDark: getChromePrefersDark(),
  });
}

if (chromeThemeMq) {
  if (typeof chromeThemeMq.addEventListener === 'function') {
    chromeThemeMq.addEventListener('change', reportChromeTheme);
  } else if (typeof chromeThemeMq.addListener === 'function') {
    chromeThemeMq.addListener(reportChromeTheme);
  }
}

function closeCurrentSocket(code = 1000, reason = 'Reset') {
  if (!ws) return;
  const old = ws;
  ws = null;
  try {
    old.onopen = null;
    old.onmessage = null;
    old.onerror = null;
    old.onclose = null;
    old.close(code, reason);
  } catch {
    // Ignore close errors
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.target !== 'offscreen') {
    return false;
  }

  switch (message.type) {
    case 'OFFSCREEN_PING': {
      sendResponse({
        ok: true,
        readyState: ws ? ws.readyState : WebSocket.CLOSED,
        isDark: getChromePrefersDark(),
      });
      return false;
    }

    case 'OFFSCREEN_GET_THEME': {
      sendResponse({
        ok: true,
        isDark: getChromePrefersDark(),
      });
      return false;
    }

    case 'OFFSCREEN_WS_CONNECT': {
      closeCurrentSocket(1000, 'Reconnecting');

      let socket;
      let opened = false;
      try {
        socket = new WebSocket(message.url);
      } catch (err) {
        notifyBackground({
          type: 'OFFSCREEN_WS_CLOSE',
          code: 1006,
          reason: err?.message || 'Initialization failed',
          opened: false,
        });
        sendResponse({ ok: false, readyState: WebSocket.CLOSED });
        return false;
      }

      ws = socket;

      socket.onopen = () => {
        if (ws !== socket) return;
        opened = true;
        notifyBackground({ type: 'OFFSCREEN_WS_OPEN' });
      };

      socket.onmessage = (event) => {
        if (ws !== socket) return;
        notifyBackground({ type: 'OFFSCREEN_WS_MESSAGE', data: event.data });
      };

      socket.onerror = () => {
        // onclose fires immediately after with details
      };

      socket.onclose = (event) => {
        if (ws !== socket) return;
        ws = null;
        notifyBackground({
          type: 'OFFSCREEN_WS_CLOSE',
          code: event.code || 1006,
          reason: event.reason || '',
          wasClean: Boolean(event.wasClean),
          opened,
        });
      };

      sendResponse({ ok: true, readyState: socket.readyState });
      return false;
    }

    case 'OFFSCREEN_WS_SEND': {
      if (!ws || ws.readyState !== WebSocket.OPEN) {
        sendResponse({ ok: false, readyState: ws ? ws.readyState : WebSocket.CLOSED });
        return false;
      }
      try {
        ws.send(message.data);
        sendResponse({ ok: true, readyState: ws.readyState });
      } catch {
        sendResponse({ ok: false, readyState: ws ? ws.readyState : WebSocket.CLOSED });
      }
      return false;
    }

    case 'OFFSCREEN_WS_CLOSE': {
      closeCurrentSocket(message.code || 1000, message.reason || 'Closed');
      sendResponse({ ok: true, readyState: WebSocket.CLOSED });
      return false;
    }

    case 'OFFSCREEN_WS_STATE': {
      sendResponse({ ok: true, readyState: ws ? ws.readyState : WebSocket.CLOSED });
      return false;
    }

    case 'OFFSCREEN_SILENT_WRITE_FILES': {
      (async () => {
        try {
          const files = Array.isArray(message.files) ? message.files : [];
          if (files.length === 0) {
            sendResponse({ ok: false, reason: 'no_files' });
            return;
          }

          const db = await new Promise((resolve, reject) => {
            const req = indexedDB.open('represence-ext-fs', 1);
            req.onupgradeneeded = () => {
              if (!req.result.objectStoreNames.contains('handles')) {
                req.result.createObjectStore('handles');
              }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          });

          const dirHandle = await new Promise((resolve) => {
            const tx = db.transaction('handles', 'readonly');
            const req = tx.objectStore('handles').get('local-extension-folder');
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
          });

          if (!dirHandle) {
            sendResponse({ ok: false, reason: 'no_handle' });
            return;
          }

          if (typeof dirHandle.queryPermission === 'function') {
            const perm = await dirHandle.queryPermission({ mode: 'readwrite' });
            if (perm !== 'granted') {
              sendResponse({ ok: false, reason: 'needs_permission' });
              return;
            }
          }

          let count = 0;
          for (const file of files) {
            if (!file?.path || !file?.base64 || typeof file.path !== 'string') continue;
            const parts = file.path.split('/').filter(Boolean);
            if (parts.length === 0 || parts.some((p) => p === '.' || p === '..' || p.includes('\0'))) {
              continue;
            }
            const bin = atob(String(file.base64).replace(/\s+/g, ''));
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

            let dir = dirHandle;
            for (let i = 0; i < parts.length - 1; i++) {
              dir = await dir.getDirectoryHandle(parts[i], { create: true });
            }
            const fh = await dir.getFileHandle(parts[parts.length - 1], { create: true });
            const writable = await fh.createWritable();
            await writable.write(bytes);
            await writable.close();
            count += 1;
          }

          sendResponse({ ok: true, count });
        } catch (err) {
          sendResponse({
            ok: false,
            reason: 'write_error',
            error: err instanceof Error ? err.message : 'Silent write failed',
          });
        }
      })();
      return true;
    }

    default:
      return false;
  }
});

// Signal service worker immediately once listener is attached
notifyBackground({ type: 'OFFSCREEN_READY', isDark: getChromePrefersDark() });
reportChromeTheme();
