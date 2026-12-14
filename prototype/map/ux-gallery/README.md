# Wayborn design review

Run from `prototype/map` with the app dependencies installed, Git history including `78d84cb`, and ports 8260 and 8261 free.

```sh
node ux-gallery/serve.cjs
```

Open [the gallery](http://127.0.0.1:8260/#unlocks) once Metro is ready. Select any of the 15 areas and a state. Both outer screens respond independently. Scroll inside a phone, use Reset views to restore its scenario, or select Actual size to inspect at 390 × 844. Narrow windows scroll horizontally. Restart the server after changing the source. Stop it with Ctrl+C.

- **Original** runs the screen code from the parent of the first UX commit. **Implemented** runs a snapshot of the worktree. Both use the installed Expo dependencies and shared artwork.
- **Approved proposal** opens the original interactive Summit study for competition screens. Its illustrative names, awards and four-round schedule are preserved. The middle selector also shows the written audit reconstructed as a layout. For other screens the reconstruction opens first, with a canonical export where one exists. A reconstruction is a reading guide. Its buttons are illustrative and its disclosure rows expand.
- **Test boundary** covers local navigation, tab chrome, account state, sample responses, permissions, time and location. Both outer views use the same synthetic player, guild and scenarios. Each case is independent. The season unlocks case advances to the last released round. Clock retry simulates a pending upload. The original result uses the inline sheet inside a scroller to keep its full content reachable. The updated result uses the production web sheet.
- No sign-in or Supabase is needed. The map can request public tiles around the sample location. No session is recorded and changes reset when the frame reloads. Unrelated destinations offer a way back. This review does not exercise native navigation, permissions, persistence or real settlement.

The server creates disposable, ignored source copies under `ux-gallery/node_modules`. It redirects provider imports only inside those copies. There is no gallery route in the app.

With Chromium installed, run the gallery checks in another terminal. Omit the state names to check every scenario. Set `GALLERY_OUTPUT` to a directory to save the complete comparisons and extracted text.

```sh
node ux-gallery/review.cjs confirmed rules unlocks
GALLERY_OUTPUT=/tmp/wayborn-review node ux-gallery/review.cjs
```

[Review notes and screenshot index](../../../docs/ux-audit/README.md)
