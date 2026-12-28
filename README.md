# Ayo Lari! (game-camera-jump)

A 3D running game in the browser for kids under 7. Their body is the controller: a laptop webcam reads sidesteps, jumps, and running on the spot, and the screen can be plugged into a TV.

"Ayo Lari!" is Indonesian for "Let's run!". The in-game text is in Indonesian.

- Two themes: **Putri** (princess: garden, sleeping dragons, castle) and **Robot** (machine city, giant cones, rocket)
- No game over. Hitting an obstacle only slows the character down for a moment
- Big on-screen prompts, read aloud when the browser has an Indonesian voice
- Pauses when the child leaves the camera view
- Also playable with a keyboard or touch swipes
- No backend. Camera images are processed in the browser only, never recorded or uploaded

## Quick start

You need Node.js 20.19+ or 22.12+, a webcam, and Chrome.

```
npm install
npm run dev
```

The browser opens at http://localhost:5173. Click **Main dengan kamera** (Play with camera) and allow camera access.

| Command | What it does |
| --- | --- |
| `npm run dev` | development mode, reloads the page when code changes |
| `npm test` | tests motion detection with simulated poses |
| `npm run build` | production build in `dist/` |
| `npm run preview` | serves the production build locally |

## How to play

1. Connect the laptop to the TV and place the laptop at table height.
2. Clear the floor around the child, and stay with them while they play.
3. Have the child step back 2–3 meters until their knees are visible on camera.
4. Stand still for about 2 seconds to calibrate. The game then starts by itself.

| Action | Camera | Keyboard | Touch |
| --- | --- | --- | --- |
| Change lane | step left or right | left/right arrows, A/D | swipe sideways |
| Jump | jump | up arrow, W, space | tap or swipe up |
| Run faster | run on the spot | automatic | automatic |
| Play again | raise both hands | "Main lagi" button | "Main lagi" button |
| Quit | X button | Esc | X button |

Settings live in the **Untuk Ayah dan Bunda** (For parents) menu and are saved in the browser:

| Setting | Options |
| --- | --- |
| Kecepatan (speed) | Santai (relaxed, ages 3–4), Sedang (medium, ages 5–6), Cepat (fast) |
| Lama main (duration) | 45 seconds, 75 seconds, 2 minutes (approximate) |
| Kepekaan gerakan (motion sensitivity) | Rendah (low), Normal, Tinggi (high) |
| Musik dan suara (music and sound) | on or off |

## How it works

```mermaid
flowchart LR
  A[Webcam] --> B[MediaPipe<br>33 body landmarks]
  B --> C[body.js<br>sidestep, jump, run]
  K[Keyboard, touch] --> D
  C --> D[main.js<br>game rules]
  D --> E[world.js<br>Three.js]
```

```
index.html          menu, score display, end screen, and CSS
src/main.js         game flow, course, sound, camera, score
src/body.js         turns poses into actions, DOM-free so it is easy to test
src/world.js        characters, obstacles, scenery, 3D camera
public/pose/        pose model and MediaPipe WASM
test/body.test.js   motion detection tests
```

All characters and 3D objects are built in code, so there are no separate model files.

### Tuning motion detection

Distances are measured relative to torso length (shoulders to hips), so the same numbers work for children and adults. They are all in the `update` method in `src/body.js`:

| Motion | Variable | Value | Notes |
| --- | --- | --- | --- |
| Leave a lane | `go` | 0.8 torso | increase it if lanes change too easily |
| Return to center | `back` | 0.45 torso | must be smaller than `go` |
| Jump | `need` | 0.22 torso | decrease it if jumps are missed |
| Run on the spot | `lim` | 0.09 torso | height difference between the knees |

The motion sensitivity setting divides all four values. Run `npm test` after changing them.

### Adding a theme

In `src/world.js`, add colors to `THEMES`, a scenery list to `scenery`, a character to `heroes`, and obstacle shapes to `make`. The destination building is chosen in `setTheme`. Then add a button in `index.html`, and in `src/main.js` add an icon to `ICON` and the theme name to `applyPrefs`.

## Deployment

Run `npm run build` and upload the contents of `dist/` to any static host. **HTTPS is required**, because browsers block the camera over HTTP except on `localhost`. Paths are relative, so a subfolder works too. The first time a player uses the camera, about 20 MB is downloaded.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| "Kamera belum diizinkan" (camera not allowed) | click the icon to the left of the site address, allow the camera, then reload |
| "Kamera sedang dipakai aplikasi lain" (camera in use by another app) | close Zoom, Teams, or OBS |
| Calibration never finishes | step back until the knees are visible, add light, stand still |
| Jumps are not detected | raise the motion sensitivity |
| Lanes change on their own | lower the motion sensitivity, or go back to the menu to recalibrate |
| The wrong person is tracked | ask others to leave the camera view. The game locks on to the most central player |
| Movement is delayed or choppy | close other tabs and make sure hardware acceleration is on in Chrome |
| Prompts are not read aloud | install an Indonesian voice in the operating system. The on-screen text appears either way |

## Current limitations

- Single player
- Jump and run detection has only been tested with simulated poses, not with a range of children and rooms
- The Baloo 2 font loads from Google Fonts. Without internet, a fallback font is used

## Third-party technology and licenses

- [Three.js](https://threejs.org) 0.187.0, MIT
- [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) 1.4.0, Apache-2.0
- [Vite](https://vite.dev) 8, MIT

When upgrading `@mediapipe/tasks-vision`, copy `vision_wasm_internal.js` and `vision_wasm_internal.wasm` again from `node_modules/@mediapipe/tasks-vision/wasm/` to `public/pose/`.

This game's code has no license yet. Add a `LICENSE` file before sharing it as open source.
