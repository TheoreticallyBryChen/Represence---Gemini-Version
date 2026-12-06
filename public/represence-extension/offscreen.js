let ws = null;

function notifyBackground(payload) {
  chrome.runtime
    .sendMessage({ target: 'background', ...payload })
    .catch(() => {
      // Background service worker waking up
    });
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
      sendResponse({ ok: true, readyState: ws ? ws.readyState : WebSocket.CLOSED });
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

    default:
      return false;
  }
});

// Signal service worker immediately once listener is attached
notifyBackground({ type: 'OFFSCREEN_READY' });
