// ─── Latch Background Service Worker ───────────────────────────────────────

const PRONTO_HOST = "phc.prontonetworks.com";
const AUTH_URL    = "http://phc.prontonetworks.com/cgi-bin/authlogin?URI=http://example.com";

const BADGE = {
  CONNECTED:  { color: "#22c55e", text: "ON"  },
  CONNECTING: { color: "#f59e0b", text: "..."  },
  OFFLINE:    { color: "#ef4444", text: "OFF" },
  IDLE:       { color: "#6b7280", text: ""    },
};

// ── Install ──────────────────────────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["autoLogin"], (res) => {
    if (res.autoLogin === undefined) chrome.storage.local.set({ autoLogin: true });
  });
  setBadge("IDLE");
});

// ── Startup: verify actual status before restoring badge ─────────────────────
chrome.runtime.onStartup.addListener(async () => {
  // Don't blindly trust stored isConnected — verify with portal
  setBadge("CONNECTING");
  const status = await checkCurrentStatus();
  if (status === "connected") {
    setBadge("CONNECTED");
    chrome.storage.local.set({ isConnected: true });
    chrome.alarms.create("keepalive", { periodInMinutes: 20 });
  } else {
    setBadge("IDLE");
    chrome.storage.local.set({ isConnected: false });
  }
});

// ── Badge ─────────────────────────────────────────────────────────────────────
function setBadge(state) {
  const b = BADGE[state] || BADGE.IDLE;
  chrome.action.setBadgeBackgroundColor({ color: b.color });
  chrome.action.setBadgeText({ text: b.text });
}

// ── Push status to open popup ─────────────────────────────────────────────────
function broadcastStatus(isConnected, lastAuthTime) {
  chrome.runtime.sendMessage({
    action: "statusUpdate",
    isConnected,
    lastAuthTime: lastAuthTime || null
  }).catch(() => {}); // popup may be closed — ignore
}

// ── Check actual auth status via portal GET ───────────────────────────────────
// Returns: "connected" | "disconnected" | "no-network"
async function checkCurrentStatus() {
  try {
    const res  = await fetch(AUTH_URL, { method: "GET", redirect: "follow" });
    const text = await res.text();

    // Bug 5 fix: also check where we actually landed after redirect
    const finalUrl = res.url || "";
    if (text.includes("Access Granted"))          return "connected";
    if (text.includes("userId"))                  return "disconnected"; // login form
    if (!finalUrl.includes(PRONTO_HOST))          return "no-network";  // redirected elsewhere = not on VIT wifi
    return "disconnected";
  } catch {
    return "no-network";
  }
}

// ── Captive portal detected via webNavigation ─────────────────────────────────
chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) return;
  if (!details.url.includes(PRONTO_HOST)) return;
  handleCaptivePortal();
}, { url: [{ hostContains: PRONTO_HOST }] });

async function handleCaptivePortal() {
  const { userId, password, autoLogin } = await chrome.storage.local.get(["userId", "password", "autoLogin"]);
  if (!autoLogin) { setBadge("OFFLINE"); return; }
  if (!userId || !password) {
    setBadge("OFFLINE");
    broadcastStatus(false, null);
    return;
  }
  await attemptLogin(userId, password, true); // notify on first captive-portal login
}

// ── Core login ────────────────────────────────────────────────────────────────
async function attemptLogin(userId, password, notifyOnSuccess = false) {
  // Check first — avoids false failure when already connected (Bug 1 & 2 fix)
  const currentStatus = await checkCurrentStatus();

  if (currentStatus === "connected") {
    const { lastAuthTime } = await chrome.storage.local.get("lastAuthTime");
    const authTime = lastAuthTime || Date.now();
    chrome.storage.local.set({ isConnected: true, lastAuthTime: authTime });
    setBadge("CONNECTED");
    broadcastStatus(true, authTime);
    return;
  }

  if (currentStatus === "no-network") {
    setBadge("IDLE");
    chrome.storage.local.set({ isConnected: false });
    broadcastStatus(false, null);
    return;
  }

  // Portal reachable, not yet authenticated — POST credentials
  setBadge("CONNECTING");

  try {
    const body = new URLSearchParams({ userId, password, serviceName: "ProntoAuthentication" });
    const response = await fetch(AUTH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString()
    });
    const text = await response.text();

    if (text.includes("Access Granted") || text.includes("already logged") || text.includes("already authenticated")) {
      onLoginSuccess(notifyOnSuccess);
    } else {
      onLoginFailure();
    }
  } catch {
    onLoginFailure();
  }
}

function onLoginSuccess(notify = false) {
  const lastAuthTime = Date.now();
  chrome.storage.local.set({ lastAuthTime, isConnected: true });
  setBadge("CONNECTED");
  broadcastStatus(true, lastAuthTime);
  if (notify) {
    chrome.notifications.create("latch-connected", {
      type: "basic", iconUrl: "icons/icon48.png",
      title: "Latch — Connected",
      message: "Authenticated to VIT campus WiFi.",
      priority: 0
    });
  }
  chrome.alarms.clear("keepalive");
  chrome.alarms.create("keepalive", { periodInMinutes: 20 });
}

function onLoginFailure() {
  chrome.storage.local.set({ isConnected: false });
  setBadge("OFFLINE");
  broadcastStatus(false, null);
  // No notification — popup shows status clearly, no need to spam
}

// ── Keepalive ─────────────────────────────────────────────────────────────────
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== "keepalive") return;

  const status = await checkCurrentStatus();

  if (status === "connected") return; // all good

  if (status === "no-network") {
    // Not on VIT WiFi anymore — go idle, stop keepalive
    // Bug 4 fix: DON'T clear the alarm here — keep it running so when
    // the user reconnects to VIT WiFi and the portal redirect fires,
    // we're still in a good state. Just update the badge.
    setBadge("IDLE");
    chrome.storage.local.set({ isConnected: false });
    broadcastStatus(false, null);
    return;
  }

  // Session expired but still on VIT WiFi — silently re-auth
  const { userId, password } = await chrome.storage.local.get(["userId", "password"]);
  if (userId && password) await attemptLogin(userId, password, false);
});

// ── Messages from popup ───────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "manualLogin") {
    attemptLogin(msg.userId, msg.password, false)
      .then(() => sendResponse({ ok: true }));
    return true;
  }
  if (msg.action === "getStatus") {
    chrome.storage.local.get(["isConnected", "lastAuthTime"], (res) => {
      sendResponse({ isConnected: res.isConnected || false, lastAuthTime: res.lastAuthTime || null });
    });
    return true;
  }
  if (msg.action === "logout") {
    fetch("http://phc.prontonetworks.com/cgi-bin/authlogout").catch(() => {});
    chrome.alarms.clear("keepalive");
    chrome.storage.local.set({ isConnected: false });
    setBadge("IDLE");
    broadcastStatus(false, null);
    sendResponse({ ok: true });
    return true;
  }
});
