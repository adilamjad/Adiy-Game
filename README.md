# Echo Room — 3D Memory Challenge

A 10-level 3D spatial memory game built with Three.js, TypeScript, and Vite.

**Play Live:** https://adilamjad.github.io/Adiy-Game/

## How to Play
- **Room A (60s):** Explore the furnished 3D room in **Third-Person** or **First-Person** view and memorize the layout, colors, angles, lights, and clocks.
- **Teleport:** After 1 minute (or when you click **Ready — Teleport Now**), you teleport into Room B.
- **Room B (60s):** Decide whether the room is **100% Same** or **Different** before time runs out.
- **Scoring:** `+1` for a correct answer, `-1` for a wrong answer, and `-1` if the timer expires across 10 progressively harder levels.
- **Global Top 20 Leaderboard:** Powered by Supabase; finish in the Top 20 to enter your name and claim a worldwide rank (ties broken by fastest completion time).

## Controls
- **Desktop:** `W` `A` `S` `D` / Arrow keys to move · Click-drag or `Q` / `E` to look/orbit · Scroll wheel to zoom (3rd-person) · `V` switch view · `1` / `2` answer · `M` mute
- **Phone / Tablet:** Left on-screen joystick to walk · Drag anywhere to look/orbit · Pinch to zoom (3rd-person) · Tap view / Same / Different buttons

## Local Development
```sh
npm install
npm run dev
```

## Updating the Live Game
Every push to `main` automatically rebuilds and deploys to GitHub Pages via `.github/workflows/deploy.yml`:
```sh
git add .
git commit -m "Describe your tweak"
git push
```
