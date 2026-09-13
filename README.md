# 🚀 RETRO CYBER DEFENDER - FULL-STACK ARCADE GAME

An end-to-end modern arcade web game built with a **native Node.js backend** and **HTML5 Canvas 60 FPS frontend** with zero external npm dependencies.

---

## 📁 Architecture Overview

```
cyber-defender/
├── server.js              # Native Node.js REST API & static web server
├── leaderboard.json       # File-based persistent high-score database
├── run.bat                # Windows 1-click launcher batch script
└── public/
    ├── index.html         # HUD, canvas viewport, menus & modals
    ├── style.css          # Cyberpunk neon arcade styling & scanlines
    └── game.js            # 60 FPS game engine, procedural Web Audio, particles, API client
```

---

## 🎮 How to Run

### Method 1: Using the 1-Click Batch File
Simply double-click `run.bat` in this folder.

### Method 2: Via Terminal
```powershell
cd C:\Users\ayush\.gemini\antigravity\scratch\cyber-defender
& "C:\Users\ayush\AppData\Roaming\Antigravity\bin\agy-node.cmd" server.js
```
*(Or `node server.js` if you have Node.js in your system PATH).*

Then open your browser to:
👉 **[http://localhost:3000](http://localhost:3000)**

---

## 🕹️ Controls
- **Movement:** <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or <kbd>Arrow Keys</kbd>
- **Blaster:** <kbd>SPACE</kbd> or <kbd>Left Click</kbd>
- **Smart Bomb:** <kbd>B</kbd> (Clears all enemy projectiles on screen)
- **Power-ups:**
  - 🛡️ **Shield Restorer:** Restores +40% shield
  - ⚡ **Triple Overcharge:** Upgrades lasers to triple-spread
  - 💣 **Smart Bomb:** Grants an extra screen-clearing bomb

---

## 🛠️ Tech Stack & Concepts Demonstrated
1. **Frontend Game Loop:** `requestAnimationFrame` 60 FPS delta-time loop.
2. **Procedural Web Audio:** Zero MP3/WAV asset downloads — all sound effects (lasers, explosions, powerups) are synthesized in real-time with the Web Audio API.
3. **Particle Engine:** Vector thruster trails, collision sparks, and floating score texts.
4. **Backend REST API:**
   - `GET /api/leaderboard`: Fetches top 10 verified pilots.
   - `POST /api/score`: Anti-cheat validation and persistence into `leaderboard.json`.
   - `GET /api/stats`: Telemetry and server uptime monitoring.
