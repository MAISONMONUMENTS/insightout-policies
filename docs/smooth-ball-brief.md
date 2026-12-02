# Smooth ball rebuild - build brief (2 Dec 2026). Architecture by Fable, owner-approved goals.

Work in this folder, branch web/smooth-ball (= live main). Do not commit, push or merge. You cannot run a
browser; Claude verifies in Chromium + WebKit and on the owner's iPhone.

## Owner feedback from a REAL iPhone
1. Ball motion is rough/laggy while scrolling. 2. At the hero -> first light panel seam the big ball is cut off.
3. The hero video's burned-in caption "Ultimate LWB Drill" shows at that moment. 4. The ball is too big and covers the video.
Owner wants: the ball STARTS AS THE LOGO in the header (replace the header logo mark with the ball, logo facing);
on scroll it leaves the header, does the zoom into the logo, then starts the trail; smooth throughout; at the goal a
classy celebration and "GOAL". Keep: logo printed inside its hexagon panel, realistic roll (logo rolls in and out of
view), exact reverse on scroll up, never detaches on fast flicks, reduced-motion / no-WebGL fallbacks, no external services.
All facts, prices, the sign-up form (assets/signup.js unchanged), page addresses and other pages stay exactly as now.

## Root causes (Fable, from reading the code)
1. JS-emulated pinning: on the trail the canvas sits in scrolling content and JS re-translates it every frame to cancel
   the scroll (journey.js ~446-449, ~496). iOS scrolls on the compositor, so late frames make the ball ride and snap.
2. Per-frame style churn: custom properties written on hero copy and every reveal each frame (~401-402, ~463-464),
   querySelector(':focus-visible') per frame (~399), class/attribute flips toggling clip-path/sticky (~518-521, site.css ~294-300),
   net path rewrite every frame while goal visible (~467-468).
3. Two antialiased WebGL2 contexts (hero up to 840px backing). 4. Video decoding underneath; toolbar resizes.
Clipping: hero clips (site.css ~178, ~270) with only 1.25 x radius bleed (journey.js ~307); the ball crosses the seam while large.

## Architecture (decided)
- ONE canvas, ONE WebGL context, inside ONE page-tall rail: `.ball-rail { position:absolute; top:0; height:<to goal centre>;
  pointer-events:none; z-index above nav }` as a top-level sibling OUTSIDE the hero and #journey, so no section clips it.
- The rail child is `position: sticky; top: 48svh` (svh ignores toolbar changes): the COMPOSITOR pins the ball. JS never
  counter-translates for scroll.
- Finish: the rail's bottom edge sits at the goal centre, so sticky releases and the ball rides into the net with no JS. Add
  bottom padding so that point is always reachable; delete the endScroll easing.
- JS per frame: ONE transform on the ball wrapper (x offset + scale) and ONE render, skipped when the pose is unchanged. No DOM
  reads in the frame loop (cache layout on resize/ResizeObserver only).
- Roll = pathDistance(scrollY) / radius from the existing path table; pure function of scroll; keep settleRoll. Heading from the route.
- Buffers: one context, two backing sizes (trail ~2.2 x diameter x DPR; dive up to 840px), switched once at a threshold.
- Reveals + hero copy fade: IntersectionObserver + CSS transitions (class toggles at thresholds), no per-frame CSS variables.
  Keep the focus-visible behaviour via focusin/focusout, not per-frame queries.
- html/body: use overflow-x: clip, never overflow-x: hidden (it breaks sticky).

## Choreography (s = scrollY / svh, hero track 2.0 svh)
| s | What happens |
| 0-0.05 | Ball docked in the header logo slot (~40px, logo facing, upright). Video unobstructed. |
| 0.05-0.30 | Ball moves from the header slot to centre (48svh), grows to ~0.34vw, one full turn, ends logo-facing. Flat media/logo.png fades into the header slot (0.05-0.12) so the header keeps a mark. Hero copy fades (0.10-0.28). |
| 0.30-0.55 | Dive: logo ring peaks at ~0.9 x min(vw,vh) at s=0.50. Veil >= 0.9. Video covered only ~0.2 screen. |
| 0.55-0.80 | Pull back to trail size and lane x. |
| 0.80+ | Rolling on the trail. The first seam passes the ball at ~1.52 when it is already trail-size. |
Same element throughout; the dock is just a viewport-relative transform to the measured header slot (no hand-off jump either direction).

## Caption
Until a clean clip exists: permanent bottom gradient over the caption band that reads as design, plus a one-shot class that
takes the veil to 0.9 once the hero copy fades. Check object-fit:cover band at 360/390/430/768/1440. Pause the hero video when
the hero is off screen (IntersectionObserver). (media/hero.mp4 is 720x1280, 8 s.)

## Goal celebration
One-shot, time-based, re-armed after scrolling a full screen back above the goal. Net ripple (existing ~600 ms), ball settles
logo-facing, one thin orange ring pulse (700 ms), then "GOAL" in the display face with a clip-reveal upward and tracking
tightening. No confetti. "GOAL" fades when the ball leaves the net. aria-hidden, no aria-live. Reduced motion: static text, no pulse.

## Fallbacks
Reduced motion, no WebGL, context loss: the flat logo stays in the header and the page is static (no rail).

## Steps (acceptance per step)
1. Delete the hero canvas, second context, crop/hand-off logic and bleed CSS; build the rail + single canvas. Accept: no clipping
   at any seam at 390/430/768/1440 by construction; ball pinned by sticky.
2. Lean draw loop: no DOM reads, pose-skip, two buffer tiers.
3. Reveals + hero copy via observer + transitions.
4. Header dock + choreography table above; no jump down or up; video unobstructed at s=0; dive finished by s=0.55.
5. Caption gradient/veil; pause video off screen.
6. Goal sequence.
7. Fallbacks.
8. Write tests/smooth-ball-check.md listing what Claude must verify.
Print a short report: files changed, anything not done, risks.
