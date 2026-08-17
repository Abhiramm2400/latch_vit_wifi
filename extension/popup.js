// ─── Latch Popup Script ───────────────────────────────────────────────────────

const $ = id => document.getElementById(id);

const els = {
  statusDot:       $("statusDot"),
  statusLabel:     $("statusLabel"),
  statusSub:       $("statusSub"),
  userId:          $("userId"),
  password:        $("password"),
  togglePw:        $("togglePw"),
  connectBtn:      $("connectBtn"),
  saveBtn:         $("saveBtn"),
  disconnectBtn:   $("disconnectBtn"),
  autoLoginToggle: $("autoLoginToggle"),
  toast:           $("toast"),
};

// track whether a manual connect is in flight
let connectInProgress = false;

// ── Init ──────────────────────────────────────────────────────────────────────
async function init() {
  const data = await chrome.storage.local.get(["userId", "password", "autoLogin", "isConnected", "lastAuthTime"]);
  if (data.userId)   els.userId.value   = data.userId;
  if (data.password) els.password.value = data.password;
  els.autoLoginToggle.checked = data.autoLogin !== false;
  updateStatus(data.isConnected, data.lastAuthTime);
}

// ── Live updates from background ──────────────────────────────────────────────
// Bug 2 fix: use explicit connectInProgress flag instead of checking
// els.connectBtn.disabled (which was always true at that point)
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action !== "statusUpdate") return;

  updateStatus(msg.isConnected, msg.lastAuthTime);

  if (connectInProgress) {
    connectInProgress = false;
    els.connectBtn.disabled = false;
    els.connectBtn.textContent = "Connect";

    if (msg.isConnected) {
      showToast("Connected to VIT WiFi ✓", "success");
    } else {
      showToast("Login failed — check credentials.", "error");
    }
  }
});

function updateStatus(connected, lastAuthTime) {
  if (connected) {
    els.statusDot.className     = "status-dot connected";
    els.statusLabel.textContent = "Connected";
    els.statusSub.textContent   = lastAuthTime
      ? "Since " + formatTime(lastAuthTime)
      : "Authenticated";
  } else {
    els.statusDot.className     = "status-dot offline";
    els.statusLabel.textContent = "Not connected";
    els.statusSub.textContent   = "Connect to VIT WiFi or click Connect";
  }
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// ── Connect button ────────────────────────────────────────────────────────────
els.connectBtn.addEventListener("click", async () => {
  const userId   = els.userId.value.trim();
  const password = els.password.value.trim();

  if (!userId || !password) {
    showToast("Enter your registration number and password.", "error");
    return;
  }

  await chrome.storage.local.set({ userId, password });

  connectInProgress = true;
  els.connectBtn.disabled = true;
  els.connectBtn.innerHTML = '<span class="spinner"></span>Checking…';
  els.statusDot.className     = "status-dot connecting";
  els.statusLabel.textContent = "Checking…";
  els.statusSub.textContent   = "Verifying connection status…";

  // Timeout fallback in case background doesn't respond in 12s
  const timeout = setTimeout(async () => {
    connectInProgress = false;
    els.connectBtn.disabled = false;
    els.connectBtn.textContent = "Connect";
    const data = await chrome.storage.local.get(["isConnected", "lastAuthTime"]);
    updateStatus(data.isConnected, data.lastAuthTime);
    if (!data.isConnected) showToast("Login timed out — try again.", "error");
  }, 12000);

  chrome.runtime.sendMessage({ action: "manualLogin", userId, password }, () => {
    clearTimeout(timeout);
    // UI updated via statusUpdate listener above
  });
});

// ── Save button ───────────────────────────────────────────────────────────────
els.saveBtn.addEventListener("click", async () => {
  const userId   = els.userId.value.trim();
  const password = els.password.value.trim();
  if (!userId || !password) {
    showToast("Fill in both fields first.", "error");
    return;
  }
  await chrome.storage.local.set({ userId, password });
  showToast("Credentials saved.", "success");
});

// ── Disconnect button ─────────────────────────────────────────────────────────
els.disconnectBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ action: "logout" }, () => {
    updateStatus(false, null);
    showToast("Logged out.", "");
  });
});

// ── Toggle password visibility ────────────────────────────────────────────────
els.togglePw.addEventListener("click", () => {
  const isPassword = els.password.type === "password";
  els.password.type = isPassword ? "text" : "password";
  els.togglePw.textContent = isPassword ? "🙈" : "👁";
});

// ── Auto-login toggle ─────────────────────────────────────────────────────────
els.autoLoginToggle.addEventListener("change", () => {
  chrome.storage.local.set({ autoLogin: els.autoLoginToggle.checked });
  showToast(els.autoLoginToggle.checked ? "Auto-login enabled." : "Auto-login disabled.", "");
});

// ── Enter key shortcut ────────────────────────────────────────────────────────
els.password.addEventListener("keydown", (e) => {
  if (e.key === "Enter") els.connectBtn.click();
});

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = "") {
  clearTimeout(toastTimer);
  els.toast.textContent = msg;
  els.toast.className   = "show " + type;
  toastTimer = setTimeout(() => { els.toast.className = type; }, 2800);
}

init();
