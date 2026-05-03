# 🚗 GestureAI Car Controller

A **liquid crystal UI** web application that uses **hand gestures** to control a **3D car simulation** — no hardware (ESP32) required.

## ✨ Features
- 🌊 **Dynamic colour-changing sea wave background** — animated canvas with shifting hues
- 💎 **Liquid crystal glassmorphism UI** — translucent panels, inner glows, shimmer effects
- 🚗 **3D Car Model** (Three.js) — detailed car with headlights, taillights, turn signals, spinning wheels
- ✋ **Hand Gesture Detection** (MediaPipe Hands) — real-time webcam gesture recognition
- 🌙 **Light / Dark Mode** — full theme toggle
- 🎮 **Demo Mode** — keyboard (WASD / Arrow Keys) + on-screen buttons when camera is unavailable
- 📊 **Live Stats** — direction, speed, confidence, gesture count, activity log

## 🤚 Gesture Commands

| Gesture | Fingers Up | Action |
|---------|------------|--------|
| 🖐️ Open Hand | 5 | **FORWARD** |
| ✊ Closed Fist | 0 | **BACKWARD** |
| ✌️ Peace Sign | 2 | **LEFT** |
| 🤟 Three Fingers | 3 | **RIGHT** |
| other | — | **STOP** |

## 🚀 How to Run

> **Camera access requires either HTTPS or localhost.**
> Opening `index.html` directly as a `file://` URL will block camera access in most browsers.

### Option 1 — VS Code Live Server (recommended)
1. Install the **Live Server** extension in VS Code
2. Right-click `index.html` → **Open with Live Server**
3. Opens at `http://127.0.0.1:5500`

### Option 2 — Python HTTP Server
```bash
cd GestureAI_Car
python -m http.server 8000
# Open http://localhost:8000
```

### Option 3 — Node.js
```bash
npx serve .
# Follow the URL shown
```

## 📂 File Structure
```
GestureAI_Car/
├── index.html           # Main app page
├── css/
│   └── style.css        # Liquid crystal styles + light/dark mode
├── js/
│   ├── waves.js         # Animated sea wave background
│   ├── car3d.js         # Three.js 3D car with gesture-driven movement
│   ├── gesture.js       # MediaPipe hand gesture detector
│   └── main.js          # App coordinator
├── images/
│   ├── logo.svg         # App logo
│   ├── car-banner.svg   # Car illustration banner
│   ├── gesture-forward.svg
│   ├── gesture-backward.svg
│   ├── gesture-left.svg
│   ├── gesture-right.svg
│   └── gesture-stop.svg
└── README.md
```

## 🛠 Technologies
- **Three.js r160** — 3D rendering
- **MediaPipe Hands** — real-time hand landmark detection
- **Canvas API** — sea wave background animation
- **CSS Glassmorphism** — liquid crystal panel design
- **CSS Custom Properties** — complete light/dark theme system
- Pure HTML5 + CSS3 + JavaScript — **no build tools needed**

## 🎮 Demo Mode (No Camera)
If camera access fails, the app automatically enters **Demo Mode**:
- On-screen directional buttons appear over the camera panel
- **Keyboard**: `W`/`↑` = Forward, `S`/`↓` = Backward, `A`/`←` = Left, `D`/`→` = Right
- Release key to stop

## 💡 Notes
- The original project used an ESP32 robot car — this version simulates it entirely in the browser
- MediaPipe model files are loaded from jsDelivr CDN (internet required)
- For best gesture detection, ensure good lighting and a clear background
