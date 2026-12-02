---
published: false
---

# Fast-scroll ball check

## Set up the recording

1. Serve the candidate checkout with `python3 -m http.server 8822` and open `http://localhost:8822/` in Chromium with WebGL enabled.
2. Set the Playwright viewport to **390 × 844 CSS pixels**, device scale factor to **3**, and reduced motion to **no-preference**. Record the entire viewport at its original size. Wait for the opening 3D ball to appear before sending any input.
3. Set the CPU throttle to **4×**. Send actual wheel input with a mouse, trackpad, or Playwright's `page.mouse.wheel`. This lets the browser's compositor scroll while the page's JavaScript is busy.

In an existing Playwright script, use the following for a burst of wheel events. Set `direction` to `1` for down and `-1` for up. Repeat or adjust the burst to cross the target area.

```js
const cdp = await page.context().newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
await page.mouse.move(195, 450);

async function flick(direction) {
  for (let i = 0; i < 4; i++) {
    await page.mouse.wheel(0, 850 * direction);
  }
}
```

## Check the recording frame by frame

| Wheel movement | Pass condition |
| --- | --- |
| Flick down through the journey. Start a separate flick just above the goal and carry it into the footer. | The ball's center stays on the pitch line as the content moves. A late frame can leave the ball farther back along the line. Once the ball settles, its position relative to the net stays fixed in every visible frame. If the net scrolls out of view, the ball moves out with it. No frame shows it floating over the footer or covering copy or controls. |
| Reverse hard from the footer, then flick up from the first journey section to the top. | The ball retraces the same line and the dive reverses. The hero ball stays within the sticky stage's visible area, clear of the header and hero copy. |
| Flick across the hero-to-journey handoff in both directions and reverse near the boundary. | Look for a second ball, a blank flash, or a jump in the ball's position, size, or roll at the swap. The hero pose and the start of the pitch line join continuously. |

Check the intervening frames where the content moves fastest, including the first frames after the footer enters and after returning to the hero. If a failure appears, save the frame timestamp and the frames immediately before and after it.

Tab to a hero link and keep keyboard focus there while slowly scrolling down across the handoff and back up. Check that the link stays readable and its focus outline is visible whenever the link is in view. The ball should keep its position and roll continuous across the swap in both directions.

## Check the approved look and rendering cost

- At **390 × 844** and **1440 × 900**, make a slow pass down and back up. Compare the opening pose, close-up of the logo, landing on the chalk line, roll through a bend, and arrival in the net with the approved version. Check the logo stays on the ball panel, the roll reverses at the same scroll positions, and the net ripple and settled goal pose still read clearly. On the phone, check the left gutter, legibility, horizontal overflow, and that the hero and mobile sign-up controls can be tapped.
- Inspect the visible journey canvas at 390 px wide. It should be absolutely positioned within `#journey` and square, near **150 CSS pixels** across for the **68 CSS pixel** ball. At device scale factor 3, the drawing buffer should be at most twice the CSS dimensions. Check the hero canvas sits inside the sticky stage and the sequence uses no viewport-fixed WebGL canvas.
- Stop scrolling with the ball visible at the top, on the route, and in the goal. After the last scroll frame, a Performance recording should show no repeating ball draw calls while idle. Then resize from phone to desktop mid-journey and confirm the ball re-aligns to the resized line and goal.
- Reload once with Playwright's `reducedMotion: 'reduce'` and separately with WebGL unavailable. Both should show the static hero ball, ordinary page scrolling, usable sign-up controls, and no uncaught errors. In regular mode, check for uncaught errors during the fast and slow passes.
