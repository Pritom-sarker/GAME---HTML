# Ava Balloon Challenge 🎈💙

A webcam-powered browser game dedicated to Ava. Use your index finger to blast the right-colored balloons across 5 rounds, then answer a quiz question about Ava after each round. Built with vanilla HTML, CSS, and JavaScript — no frameworks, no backend.

---

## How to Play

1. Enter your name on the start screen.
2. Allow camera access when prompted.
3. Hold up your hand — a white circle tracks your index fingertip on screen.
4. Each round reveals a **target color** (e.g. "Blast all PINK balloons").
5. Point your fingertip at every balloon of that color to blast it.
6. **Avoid** every other color — wrong-color hits deduct points and flash the screen.
7. Once all target-colored balloons are blasted, a quiz question about Ava appears.
8. Complete all 5 rounds to see how well you know Ava (as a percentage).

---

## Round System

- **5 rounds** total, each with a randomly chosen target color.
- **5–15 balloons** per round spanning 7 possible colors:
  Pink · Red · Blue · Purple · Yellow · Orange · Green
- Target colors are drawn from: Pink · Red · Blue · Purple · Yellow · Orange
  (Green is never a target — it's always a decoy.)
- A colored "Blast ___ balloons" bar stays visible at the top of the screen throughout each round.
- Wrong-color hits cost points and trigger a red screen flash with a toast message.

---

## Scoring

| Event | Points |
|---|---|
| Correct quiz answer (Round 1) | +10 |
| Correct quiz answer (Round 2) | +15 |
| Correct quiz answer (Round 3) | +20 |
| Correct quiz answer (Round 4) | +25 |
| Correct quiz answer (Round 5) | +30 |
| Wrong-color balloon hit (Round 1) | −3 |
| Wrong-color balloon hit (Round 2) | −5 |
| Wrong-color balloon hit (Round 3) | −7 |
| Wrong-color balloon hit (Round 4) | −9 |
| Wrong-color balloon hit (Round 5) | −11 |

Your final screen shows:
- **You know Ava X%** — based on quiz answers
- Correct blasts, wrong blasts, total quiz score, and correct quiz answers
- A personal message from Ava

Previous scores are saved to `localStorage` and shown at the bottom of the end screen.

---

## Local Development

The game requires a **secure context** (HTTPS or localhost) because it accesses the camera.
Opening `index.html` directly as a `file://` URL will block camera access.

### Option A — Python (no install needed on macOS/Linux)

```bash
cd love-balloon-game
python3 -m http.server 8080
```

Open `http://localhost:8080`.

### Option B — Node.js / npx

```bash
cd love-balloon-game
npx serve .
```

Open the URL printed in the terminal (usually `http://localhost:3000`).

### Option C — VS Code Live Server

Install the **Live Server** extension, right-click `index.html`, choose **Open with Live Server**.

---

## GitHub Pages Deployment

1. Push the `love-balloon-game` folder contents to a GitHub repository (files at the repo root):

   ```bash
   git init
   git add .
   git commit -m "Ava Balloon Challenge"
   git remote add origin https://github.com/YOUR_USERNAME/ava-balloon-challenge.git
   git push -u origin main
   ```

2. Go to **Settings → Pages** in your repository.
3. Under **Source**, select **Deploy from a branch → main → / (root)**.
4. Save. GitHub will provide a URL like `https://YOUR_USERNAME.github.io/ava-balloon-challenge/`.

---

## Netlify Deployment

1. Go to [netlify.com](https://netlify.com) and sign in.
2. Drag and drop the `love-balloon-game` folder onto the Netlify dashboard.
3. Your site goes live instantly on an HTTPS URL.

---

## Customising Quiz Questions

Open `script.js` and edit the `QUESTIONS` array near the top:

```js
const QUESTIONS = [
  {
    question: "What is Ava's favorite color?",
    options:  ['Pink', 'Blue', 'Black', 'Purple'],
    answer:   'Pink',   // must match one of the options exactly
  },
  // … add or change questions here
];
```

Questions are displayed in a random order each game, and answer options are also shuffled.
The game always runs exactly 5 rounds; keep `QUESTIONS.length === 5`.

---

## Browser Compatibility

| Browser | Status |
|---|---|
| Chrome 90+ (desktop & Android) | ✅ Full support |
| Safari 15+ (iOS & macOS) | ✅ Full support |
| Firefox 90+ | ✅ Full support |
| Samsung Internet 14+ | ✅ Full support |

MediaPipe loads its WASM model from `cdn.jsdelivr.net` — an internet connection is required on first load (model is cached after that).

---

## Project Structure

```
love-balloon-game/
├── index.html   — markup, all screen layouts and DOM IDs
├── style.css    — styles, animations, glass-card theme
├── script.js    — game logic, MediaPipe hand tracking, balloon physics, quiz, localStorage
└── README.md    — this file
```

---

## Developer

**Pritom Sarkar**  
MSc Computer Science — Lakehead University  
Data Scientist · Data Engineering · Python · JavaScript · Machine Learning · Automation · Trading Bots

---

*This game is dedicated to Ava 💙*  
© 2026 Pritom Sarkar. All rights reserved.
