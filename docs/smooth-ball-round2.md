# Smooth ball - round 2 (owner tested on a real iPhone, 2 Dec 2026)

Owner feedback on the sticky-rail build (draft #8):
1. The beginning (ball growing out of the header, dive) is laggy - "not smooth at all".
2. While rolling and coming back up the ball "gets stuck sometimes", and on fast scrolling "it doesn't stay".
3. The animation must keep its own steady pace so it never breaks, even on hard flicks. Owner chose: the PAGE scrolls
   natively; the BALL ANIMATION follows at a smooth, capped pace and glides to catch up. No scroll hijacking.
4. New: every time the ball passes a clickable element it gets a subtle "nudge + glow" (owner's choice).

## Changes (keep everything else: rail + sticky pin, logo-in-panel, realistic roll, dive into logo, GOAL, fallbacks,
## facts/prices/form/pages unchanged)
A. Hero phase without per-frame WebGL: render the logo-facing ball ONCE at high resolution (enough for the full dive at
   DPR 2, e.g. 1024-1400 px) into a bitmap (canvas or <img> from canvas.toDataURL / ImageBitmap) and drive dock -> grow ->
   dive -> pull-back purely with CSS transform (translate3d/scale/rotateZ) on that element. The "one full turn" during
   the grow becomes a rotateZ spin of the logo-facing ball (reads as the ball spinning toward you). Swap to the WebGL
   rolling ball only once it is at trail size (identical pose/size at the swap so there is no visible jump). Pause/hide
   the hero video while the dive covers it.
B. Smoothed pace: keep a separate animation progress that follows the scroll target with a critically damped spring
   (or exponential smoothing) plus a maximum speed, so hard flicks become a fast but continuous glide. Use it for: hero
   choreography (dock/grow/dive/pull-back) and the ball's ROLL angle. Do NOT smooth the ball's horizontal lane position on
   the trail - compute it from the actual current scroll every frame so the ball always sits on the line. Keep rendering
   while the spring is moving (not only on scroll events) and stop when settled (no idle loop). Reverse direction must be
   handled continuously (no state that can get "stuck"; no one-shot flags in the roll/hero path).
C. "Stuck" safety: make sure nothing can freeze the ball: rAF loop restarts on scroll, touchmove, wheel, resize,
   visibilitychange and pageshow; never depend on a single scroll event at the end of momentum; on iOS also listen to
   scrollend where available and do a final settle draw.
D. Button highlight: when the ball's centre passes within ~60px (vertically) of a clickable element inside the story
   sections (buttons, .btn, 'Choose this', 'See all packages', 'Sign up for training', reel links, FAQ summaries are
   optional), add a class for ~700 ms: translateY(-3px) scale(1.03) and a short green glow (box-shadow or outline in the
   brand green), compositor-friendly (transform/opacity only for motion), once per pass, re-armed after the ball moves
   more than one screen away. Implement with an IntersectionObserver whose rootMargin is a thin band at the ball's pinned
   viewport Y (no per-frame layout reads). Reduced motion: none. Must not change layout or tap targets.
E. Keep the main-thread work per frame tiny: one transform write and at most one small WebGL render; no layout reads.

Write tests/smooth-ball-round2.md (what Claude must verify). Report: files changed, risks.
