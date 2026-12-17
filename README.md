# Echo Room — 3D Memory Challenge

A 10-level 3D spatial memory game built with Three.js, TypeScript, and Vite.

**Play Live:** https://adilamjad.github.io/Adiy-Game/

## How to Play
- **Modes:** Play **Classic (10 Curated Levels)** or **Endless (Infinite Procedurally Generated Rooms · 3 Lives)**.
- **Room A (60s):** Explore the furnished 3D room in **Third-Person** or **First-Person** view and memorize the layout, colors, angles, lights, and clocks.
- **Teleport:** After 1 minute (or when you click **Ready — Teleport Now**), you teleport into Room B.
- **Room B (60s):** Decide whether the room is **100% Same** or **Different** before time runs out, or click **End** anytime to exit early.
- **Time-Weighted + Streak Scoring:** Correct answers earn **100+ base pts** (`+10` per level) + **+1 pt/s** saved in Room A + **+2 pts/s** remaining in Room B + **+25× streak bonus**; wrong answers and timeouts deduct **−100 pts** (and 1 life in Endless Mode).
- **Global Top 20 Leaderboards:** Separate Classic and Endless Top 20 boards backed by Supabase (ties broken by fastest completion time).

## Controls
- **Desktop:** `W` `A` `S` `D` / Arrow keys to move · Click-drag or `Q` / `E` to look/orbit · Scroll wheel to zoom (3rd-person) · `V` switch view · `1` / `2` answer · `M` mute
- **Phone / Tablet:** Left on-screen joystick to walk · Drag anywhere to look/orbit · Pinch to zoom (3rd-person) · Tap view / Same / Different buttons

## Local Development & Portal Packaging
```sh
npm install
npm run dev      # local dev server
npm run package  # builds dist/ and creates release/echo-room.zip for Poki, CrazyGames, or Itch.io
```

## Updating the Live Game
Every push to `main` automatically rebuilds and deploys to GitHub Pages via `.github/workflows/deploy.yml`:
```sh
git add .
git commit -m "Describe your tweak"
git push
```
