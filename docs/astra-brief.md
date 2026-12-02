# InsightOut FC - full rebuild with a scroll-driven soccer ball (2026-12-01)

You are rebuilding the whole website in this folder (git clone, branch web/astra-scroll). The current files ARE the
live site at insightoutfc.com. Do NOT commit to main, push or merge. Commit on this branch when done.

## Why
Angel wants more parents to sign up for training with his brother's academy, Insight Out (Coach Leang Valenzuela),
and wants the site to feel like a premium, cinematic, scroll-driven experience: a soccer ball that moves with the
scroll, down AND back up.

## The reference (an Instagram reel Angel shared showing a logistics company site; frames kept outside the repo)
What that site does, which we want in soccer form:
- Hero: a big 3D globe slowly rotating; as the user scrolls, it rotates further and the camera dives INTO it, and the
  next section is revealed out of that dive.
- Then ONE hero object (a truck) travels along a single continuous road that winds between the sections as you scroll
  (straight, then curves, crossing from one side to the other), the content blocks appear beside it.
- Everything is scrubbed by scroll position: scrolling up plays it backwards exactly. No time-based autoplay of the story.
- Big bold condensed headlines, lots of space, clean white/black panels alternating.
Do NOT copy that site's text, brand, layout or assets. Match the feel only.

## Our version (the creative spec)
1. Hero: the current hero video (media/hero.mp4, poster media/hero.jpg) stays as the darkened background, headline
   "Reps make the difference." with the current kicker/sub/buttons. In front: a realistic 3D soccer ball (classic
   truncated-icosahedron panels, white with near-black pentagons, subtle stitching/leather shading, soft studio light,
   soft shadow) slowly spinning. As the user scrolls the first ~100vh, the ball spins faster and the camera pushes in
   until the ball fills the screen, then it pulls back/transitions into the journey.
2. The journey: a white pitch line (like chalk on grass, or a white line on the dark brand background) runs down the page
   through the sections (How it works -> Packages -> Meet the coach -> Real training reels -> FAQ), curving left and right
   between them. The ball rolls along that line, its spin matching distance travelled (real rolling, not sliding), driven
   only by scroll position. Scroll up = rolls back. Content sits beside the line and reveals (fade/slide) as the ball
   passes.
3. The finish: the line ends at a goal (posts + net, simple and clean) at the sign-up section. When the ball reaches it,
   it goes into the net (net ripple). The sign-up form sits right there: "Sign up for training".
4. Phones (most visitors, 390px): same idea but simpler - the line runs down one side (or centre, behind content with
   enough contrast), ball smaller, never covers text or buttons, never blocks taps (pointer-events:none on the canvas).
5. prefers-reduced-motion: no scroll animation - show a static ball in the hero and the normal page.
6. Performance: one WebGL canvas, position:fixed, pointer-events:none; render only on scroll/resize (no constant 60fps
   loop when idle); devicePixelRatio capped at 2; must stay smooth on a mid-range phone. If WebGL is unavailable,
   fall back to the normal page with no errors. Use the local three.js at assets/vendor/three.module.min.js
   (import via <script type="module">). No other libraries, no CDNs. You may build ball geometry/textures procedurally
   (canvas texture) - no image downloads.
7. Other pages (sessions, prices, about, contact, links, terms, privacy): same rebuilt look; a smaller version of the
   ball journey is optional on sessions.html; terms/privacy stay plain.

## Hard rules (unchanged, breaking any = failed build)
1. Keep every page filename: index.html, sessions.html, prices.html, about.html, contact.html, links.html, terms.html,
   privacy.html. Keep anchors #packages (sessions.html) and #signup (index.html, sessions.html, contact.html).
   Don't delete anything in media/. Don't edit AI-HANDOFF.md. _config.yml must keep excluding AI-HANDOFF.md and docs.
2. NEVER invent facts. The ONLY facts allowed are those already on the current pages (read them all first): prices and
   package bullets word for word, phone 561-639-1645, WhatsApp/Instagram/TikTok/YouTube links, coach facts (4th and 5th
   divisions in Spain and Germany, 8+ years training players, U6 to college, fundamentals to the complex parts of the
   game, Palm Beach to Broward County, upbeat and supportive approach), "1.7K+ views on one drill", "25 reels",
   60' private / 75' group, filmed and tracked, same-day reply. No reviews, testimonials, ratings, counts, credentials or
   payment methods. Keep the TODO(angel) comments for coach photo and reviews.
3. Keep the sign-up form exactly as it works now (assets/signup.js behaviour: validation, SMS + WhatsApp links to
   +15616391645, nothing stored or sent elsewhere, JS-off fallback, "On a computer? Use WhatsApp or call."). You may
   restyle it. Keep the sticky Sign up / Call bar on phones.
4. Real media only (media/). The 3D ball is a rendered graphic, which is fine; no other illustrations or stock art.
5. Keep the brand: dark + the current green accent + the Insight Out logo + bold condensed headlines. Premium sports
   academy feel, not a template.
6. No analytics/trackers, no external requests except the existing social/WhatsApp links.
7. Accessibility: one h1 per page, alt text, visible focus, WCAG AA contrast, canvas aria-hidden, all content readable
   and usable without the animation.

## Verify before you finish (do it yourself)
- Serve: `python3 -m http.server 8822` in this folder.
- Playwright: `cd /tmp/io-pw && node yourscript.js` (playwright@1.60 is installed in /tmp/io-pw/node_modules) and launch
  chromium with executablePath = the file found by
  `find ~/Library/Caches/ms-playwright/chromium_headless_shell-1248 -name chrome-headless-shell -type f`
  and args ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] so WebGL works headless.
- For every page at 390x844 and 1440x900: no horizontal scroll, 0 broken images, 0 console errors, one h1.
- On index.html at both widths: screenshot at scroll positions 0, 15%, 30%, 50%, 70%, 90%, 100% and then back at 50%
  (proves scroll-up plays backwards). Save to /tmp/io-astra-shots/. Confirm the ball is visible, moves along the line,
  and never covers text or buttons.
- Form test: empty submit shows errors; valid submit gives the SMS and WhatsApp links with the encoded message.
- Prices: no dollar amount other than $40 $50 $55 $60 $80 $100 $120 $135 $165 $200 $450 $800.
Then commit (feat(site): ...) and print: files changed, check results, anything not done.
