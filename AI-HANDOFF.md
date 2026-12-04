# AI handoff log - insightoutfc.com

## 2026-12-01 - Claude Code, PC (driven from the Mac)
- Found: the redesign was already live; preview/ held the same pages plus a "PREVIEW ONLY" banner, with a broken logo image.
- Changed: removed preview/ (8 pages) on branch web/remove-preview, draft PR #1. Not merged - waits for Angel's yes.
- Checked: no live page links to preview/; / and /sessions.html answer 200; live home has no broken images and no sideways scroll at 390px and 1440px.
- Open: the live home hero video shows a child player (brief says no child images) - ask Angel. On phones, a caption burned into the video shows behind "See prices", and the Book button wraps to two lines.
- Next: once Angel says yes, merge PR #1, then confirm /preview/ returns 404 and / and /sessions.html still return 200.

## 2026-12-01 (later) - Claude Code, PC
- Published: Angel said yes; PR #1 merged. Live check: / and /sessions.html 200, /preview/ 404.
- Home hero video: Angel confirmed it stays (he has the rights).
- Found: GitHub Pages published this log at /AI-HANDOFF.md. Added _config.yml excluding it from the site (PR #2).
- Still open (not asked yet): on phones, the burned-in video caption shows behind "See prices", and the Book button wraps to two lines.

## 2026-12-01 (evening) - Claude Code (Mac + PC)
- Angel asked for a full remake to get more sign-ups for his brother's academy (Coach Leang Valenzuela).
- Built on branch web/redesign, draft PR #3: sign-up form (opens the parent's own SMS/WhatsApp, nothing stored), coach section with real facts from the coach (4th/5th division Spain & Germany, 8+ years, U6 to college, Palm Beach to Broward), 3-step how it works, FAQ, sticky Sign up/Call bar on phones, shared assets/site.css + assets/signup.js. Prices unchanged.
- Models: Opus planned/checked; Astra (Codex on PC) failed - its Windows sandbox times out over SSH, wrote nothing; coder agent (Sonnet, Mac) built; code-reviewer agent reviewed (approve, all findings fixed).
- Checked: 8 pages x 390/768/1440 no sideways scroll, 0 broken images, 0 console errors; form tests; prices identical. Side-by-side shots on the Mac: ~/Desktop/insightout-redesign/.
- Open: coach photo + real parent reviews (HTML TODO comments only); test the form on a real iPhone/Android; merge PR #3 only after Angel's yes, then check / and /sessions.html return 200.

## 2026-12-01 (night) - Claude Code (Mac), Astra built
- Published earlier tonight: PR #3 (first redesign) merged after Angel's yes; live checks passed on all 8 pages.
- Angel asked for an Astra rebuild with a scroll-driven soccer ball (reference: an Instagram reel of a logistics site; frames kept out of the repo) and his brother's logo on the ball.
- Branch web/astra-scroll, draft PR (see GitHub): 3D ball (local three.js 0.180) spins in the hero, camera dives in, then it rolls along a pitch line through the sections and ends in the goal at the sign-up form; scrolling up reverses it. Logo printed on two panels. Reduced-motion/no-WebGL fall back to a still ball.
- Models: Astra (Codex on the Mac) built in 4 rounds; its sandbox can't open a browser, so Claude ran all browser checks and commits. code-reviewer approved (no invented facts, prices/form unchanged); its fixes applied.
- Checked: 8 pages x 360/390/768/1440 - no sideways scroll, 0 broken images, 0 console errors, 0 outside requests; form tested; Most popular badge back.
- Open: real-phone check of scroll smoothness; coach photo + real parent reviews still TODO. Merge only after Angel's yes, then check / and /sessions.html return 200.

## 2026-12-01 (late) - Claude Code (Mac), Astra built
- PUBLISHED with Angel's yes: PR #4 (scroll-driven 3D ball with the Insight Out logo printed in its panel, realistic roll, dive into the logo, finish in the goal) and PR #5 (fast-scroll fix).
- Bug Angel found: the ball "broke" on fast scrolling. Cause: full-screen fixed WebGL canvas positioned from scrollY on the main thread lagged compositor scrolling. Fix: two small canvases inside the page (hero sticky stage + #journey), both kept painted.
- Verified live: fast-flick screencasts (CPU 1x/2x/4x, 390 and 1440 wide), 8 pages x 4 widths, form, reduced motion, logo frames.
- Open: a single blank frame (1/60 s) can remain when an upward flick starts exactly at the hero hand-off point - follow-up. Coach photo + real parent reviews still TODO. Real-iPhone check by Angel.

## 2026-12-04 - Claude Code, PC
- Checked live at 390px and 1440px: all 8 pages return 200, 0 console errors, 0 broken images, no sideways scroll. The old phone issues (caption behind "See prices", two-line Book button) are gone since the redesign; 6 hero video stills show no burned-in caption.
- Found: no robots.txt or sitemap.xml, no canonical tags, and missing pages fell back to GitHub's plain 404 (scrolls sideways on phones, no way back to the site).
- Changed on branch web/404-seo (draft PR): branded 404.html (noindex, root-absolute links, Sign up / Home / call), robots.txt, sitemap.xml (8 pages), canonical tag on each page = its og:url. No text, prices or ball code changed.
- Checked: new 404 at 390/1440 has no sideways scroll, 0 broken images, 0 errors; side-by-side shots vs live sent to Angel. Reviewer agent: no issues.
- Not done: the 1/60 s blank frame on an upward flick at the hero hand-off (needs a real phone; low value). Parent reviews still TODO in index.html - need real reviews from Angel. Handoff notes for PRs #10-#14 were never written; PR #9 (2 Dec notes) is still a draft.
- Next: merge only after Angel's yes; then check / and /sessions.html return 200, /sitemap.xml and /robots.txt return 200, and a missing URL shows the new page. Then submit the sitemap in Google Search Console.
