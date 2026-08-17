<div align="center">
  <img src="icons/icon128.png" width="80" alt="Latch icon"/>
  <h1>Latch — VIT WiFi Auto Login</h1>
  <p>A browser extension that automatically authenticates you to VIT Vellore's campus WiFi.<br/>No phone. No manual login. Just connect.</p>

  <a href="https://abhiramm2400.github.io/latch-vit-wifi"><img src="https://img.shields.io/badge/🌐 Website-6366f1?style=for-the-badge" alt="Website"/></a>
  <a href="https://github.com/Abhiramm2400/latch-vit-wifi/releases/latest/download/latch-vit-wifi.zip"><img src="https://img.shields.io/badge/⬇️ Download-22c55e?style=for-the-badge" alt="Download"/></a>
  <img src="https://img.shields.io/badge/Manifest-V3-6366f1?style=flat-square"/>
  <img src="https://img.shields.io/badge/Works%20on-Chrome%20%7C%20Brave%20%7C%20Edge-blue?style=flat-square"/>
</div>

---

## ✨ Features

- 🔐 **Auto-login** — detects the Pronto captive portal and logs you in instantly
- 🔄 **Session keepalive** — re-authenticates silently every 20 min so you never drop
- 🟢 **Live badge** — green ON / red OFF / amber ... on the toolbar icon
- 🔔 **Notifications** — alerts on connect, fail, or session events
- 💾 **Credentials stored locally** — never sent anywhere except VIT's own portal
- ⚡ **One-click manual connect** — works from the popup anytime

## 📥 Installation (30 seconds, no technical knowledge needed)

> Works on **Chrome, Brave, Edge** — any Chromium browser.

**Step 1** — [Download latch-vit-wifi.zip](https://github.com/Abhiramm2400/latch-vit-wifi/releases/latest/download/latch-vit-wifi.zip)

**Step 2** — Unzip the file (right-click → Extract All)

**Step 3** — Open your browser and go to:
- Chrome → `chrome://extensions`
- Brave → `brave://extensions`
- Edge → `edge://extensions`

**Step 4** — Enable **Developer Mode** (toggle in top-right corner)

**Step 5** — Click **Load unpacked** → select the `latch-vit-wifi` folder

**Step 6** — Click the 🔒 Latch icon in your toolbar → enter your **reg number + WiFi password** → Save

Done. Next time you connect to VIT WiFi, Latch handles it automatically.

---

## 🔒 Privacy

- All data stays **on your device** in `chrome.storage.local`
- The only network request Latch makes is a POST to `phc.prontonetworks.com` — VIT's own portal
- No analytics, no telemetry, no cloud sync
- [Full Privacy Policy](https://abhiramm2400.github.io/latch-vit-wifi/privacy_policy.html)

## 🛠 Built with

- Manifest V3 (Chrome Extension APIs)
- Vanilla JS — no frameworks, no dependencies
- Pronto Networks captive portal reverse-engineered from the Latch Android app

## 📄 License

MIT — free to use, modify, and share.

---

<div align="center">Made with ☕ by <a href="https://github.com/Abhiramm2400">Abhiramm2400</a> · VIT Vellore</div>
