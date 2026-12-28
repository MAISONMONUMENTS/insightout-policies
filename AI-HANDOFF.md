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

## 2026-12-02 - smooth ball + highlight reel (Claude Code, Astra built)
- Live via PR #8 (merged 2 Dec): Fable's sticky-rail ball (logo in header -> dive -> trail -> GOAL), ball keeps its own pace, snaps on big jumps, reverses cleanly; buttons nudge + glow both directions.
- Highlight reel: featured "15 Minute Ball Mastery Session" (218K+ views, 6K+ saves, from Angel's IG screenshots in docs/evidence) + 4 reels (8.9K+ IG, 7.3K+ YT, 7.1K+ YT, TikTok cone challenge no badge). Muted autoplay at the ball or 60% visible, max 2 playing, tap to play/pause, reduced motion = tap only. Proof line now "218K+ views on one session".
- Verified locally and live: 8 pages x 360/390/768/1440 ok, no sideways scroll, 0 console errors, nudges 10 down/10 up, phone swipe row plays each card. Physical iPhone not tested by us.
- Next: mindset site at /mindset waits on Leang's details (format, who it's for, price). Optional ideas not picked: drill library, package quiz.
- Later 2 Dec (Claude Code; coder agent built the colour previews): Angel picked colour version B, live via PR #10 (assets/theme.css: deep pitch-green sections, off-white prices, logo-orange #ff914d Sign up + Most popular tag, accent green #3fd877). Bigger goal + GOAL text (PR #10). PR #11: orange "Your turn - sign up" button fades in under GOAL ~1.8s after scoring, jumps to #su-name. All verified live (8 pages x 4 widths, nudges 10/10, button shows after score on phone + desktop).
- Ideas Angel has not picked yet: coach photo (needs a real photo), 2-3 real parent quotes with permission, Google Business Profile, free first session (his pricing call). Preview copies of A/B/C left untracked in /tmp/io-astra/_colors (not in git).
- 2 Dec late morning (Claude Code): PR #12 live - iOS 26 Safari status-bar strip fixed with a real 12px fixed `.ios-tint` div (z-index 24, under ball/menu) + iPhone-only header padding; theme-color alone does nothing on iOS 26. Confirmed on Angel's iPhone. PR #13 live - "Leave a Google review" button in every footer + links page -> https://g.page/r/CdiphMilzeRaEBM/review.
- Google Business Profile (managed by the brother's Google account, not Angel's): description, "Sports school" extra category, 8 services (pending Google review), booking link to /#signup done via the Mac Chrome helper. Photos NOT uploaded (file picker) - 9 files in ~/Desktop/InsightOut-Google-photos for Angel to drag in. Google showed a "posting turned off" warning after a rejected description (no phone/URL allowed in descriptions) - recheck in 1-2 days.

## 2026-12-02 (late morning) - Real coaching photos live (Claude Code)
- Google Business Profile already had 12 real Jan 2026 photos (11 unique) - better than our video stills, so the 9-still upload was dropped (the helper's file_upload was also blocked twice by the auto-mode classifier).
- Angel approved using those Google photos on the site, kids included; Angel confirmed Coach Leang = dark-haired coach (VALENZUELA shirt).
- PR #14 merged (e488ffc): coach photo in #coach, new #photos "Inside a session" grid (6), coaches photo on about.html, og:image -> media/share.jpg. webp 640/1200, EXIF/GPS stripped. theme.css: #photos joins the green alternation (FAQ now #0f2418). CSS cache v=20261202f.
- Verified live: /, /sessions.html, /about.html 200; all 8 new images load at 1440/390/320; no sideways scroll. Test browser reports hero.mp4 request cancelled (headless has no H.264); the file itself serves 200.
- Next: reviews/testimonials (TODO in #coach), parent quotes, free-session decision; 4 Dec Google profile recheck.

## 2026-12-02 (midday) - Google Business Profile audit + fixes (Claude Code + Chrome helper)
- Read-only audit scored the profile 65/100 (my weighting: reviews 15, verified/category 10, description 8, hours 8, services 8, photos 8, area 6, phone/web 6, posts 6, extra category 5, booking 5, social 4, chat 3, products 3, attributes 3, opening date 2).
- Angel-approved edits now live: special hours closed 24/25/31 Dec 2026 + 1 Jan 2027 (24/31 were pending at 12:40), opening date January 2021, TikTok + YouTube social links, first post (text only + Sign up -> /#signup). Score now ~75.
- Not done: Facebook link (Angel: "later"; real page https://www.facebook.com/profile.php?id=61576817632804 - NOT the Colorado "Insight Soccer Training" page), attributes, products (need photo upload; helper file_upload is blocked by the auto-mode classifier), MLK day hours.
- Reviews: 0. Parent review message approved; Angel/Leang send it. Both g.page review links (...EBM on the site, ...ECE in GBP) open the same review dialog.

## 2026-12-02 (afternoon) - GBP attributes + TikTok follow/DM push (Claude Code + Chrome helper)
- GBP: attributes Latino-owned + LGBTQ+ friendly live (Leang confirmed); holidays closed 24/25/31 Dec + 1 Jan live; MLK normal hours. Score ~78/100. Facebook link deferred by Angel.
- YouTube @insightoutfc: Shorts scheduled daily to Dec 11; Dec 7 one has an "Other notices" flag; "How to Train Like a Striker" blocked in some territories by a claim (19 Nov).
- TikTok @insight.out.train: 8 followers, 0 comments; 14 posts scheduled daily 4 PM to Dec 15 (scheduled captions cannot be edited). Bio now "⚽ Soccer training | South Florida / DM "TRAIN" to book / IG: @insightout.fc". Last 5 published captions got question + follow + DM lines (no views lost; 1 edit/day, 7-day window). DMs: TikTok only offers Requests/Don't receive - Leang must check message requests.
- Helper needed Angel to switch it out of auto mode (Shift+Tab) for publish actions; he approves in its window.
- Daily pinned-question comments: session-only cron in the website chat (16:07 Dec 2, ~16:40 Dec 3-15) messages the helper; dies if that chat closes.
- 16:00-17:00: TikTok question comment posted on all 14 published posts (Angel approved in helper window). Caption lines added to 6 published posts in total (Nov 28 x2, Nov 29 x2, Nov 30, Dec 1). Nov 25/26 locked: TikTok's 7-day caption window counts calendar days. Captions edit only via TikTok Studio > Posts > pencil; pinning comments is app-only. Nov 12 post's caption is a raw filename (locked). Views fell from ~1.1k/post (16 Nov) to ~300.
- 17:40: YouTube @insightoutfc - question comments now on 21 of 23 public Shorts (6 earlier today + 15 now; format: question / Subscribe for a new drill every day / Sessions in South Florida: insightoutfc.com). Aug 26 Short has comments off. Nov 19 "3-Cone Touch Challenge" is "Partially blocked" - error 151, not on the public Shorts tab - fix the claim in Studio. Pinning needs YouTube advanced features (video selfie/ID) by Angel or Leang. Private Nov 19 "10 Minutes a Day..." awaiting Angel. Views fell ~7k (Nov 20-21) to ~450 (Dec 1-2).

## 2026-12-04 - Claude Code, PC
- Checked live at 390px and 1440px: all 8 pages return 200, 0 console errors, 0 broken images, no sideways scroll. The old phone issues (caption behind "See prices", two-line Book button) are gone since the redesign; 6 hero video stills show no burned-in caption.
- Found: no robots.txt or sitemap.xml, no canonical tags, and missing pages fell back to GitHub's plain 404 (scrolls sideways on phones, no way back to the site).
- Changed on branch web/404-seo (draft PR): branded 404.html (noindex, root-absolute links, Sign up / Home / call), robots.txt, sitemap.xml (8 pages), canonical tag on each page = its og:url. No text, prices or ball code changed.
- Checked: new 404 at 390/1440 has no sideways scroll, 0 broken images, 0 errors; side-by-side shots vs live sent to Angel. Reviewer agent: no issues.
- Not done: the 1/60 s blank frame on an upward flick at the hero hand-off (needs a real phone; low value). Parent reviews still TODO in index.html - need real reviews from Angel. The 2 Dec notes from draft PR #9 are folded into this branch, so #9 can be closed.
- Next: merge only after Angel's yes; then check / and /sessions.html return 200, /sitemap.xml and /robots.txt return 200, and a missing URL shows the new page. Then submit the sitemap in Google Search Console.
- PUBLISHED with Angel's yes: PR #15 merged (6a7451a), PR #9 closed. Live check: 8 pages 200 with canonical tags, /robots.txt and /sitemap.xml 200, missing URLs (any depth, incl. /AI-HANDOFF.md) show the branded 404 at 390/1440 with no sideways scroll or broken images. Next: Angel submits sitemap.xml in Google Search Console; real parent reviews still needed.

## 2026-12-04 (afternoon) - Claude Code, PC
- Search Console: sitemap.xml submitted on the verified Domain property sc-domain:insightoutfc.com (account info@maisonmonuments.com, /u/1). Status Success, 8 pages discovered.
- PUBLISHED with Angel's yes: PR #16 (9f50121) - Umami Cloud tracking, cookieless, Hobby plan $0, US region, account info@maisonmonuments.com (Google sign-in), website ID 01a8abc6-c208-401b-9334-dab59876bd00. Counts page views plus taps by name only: Sign up button, Form completed, Sign-up sent by text / WhatsApp, Call tap, Instagram/TikTok/YouTube/Facebook tap, Review button. No form text sent. Privacy page has a "Visit counts" card.
- Checked live: script loads on all pages, Umami realtime showed views + "Sign up button" events. 2 test visits from Claude are in the 4 Dec numbers.
- Open: IP filter in Umami to exclude Angel's/Leang's own visits; optional view-only Share link for Leang (public to anyone with the link). Reviews still 0 - Leang to text parents the review link. After a week, read the funnel (visits -> Form completed -> Sign-up sent).

## 2026-12-04 (late afternoon) - Claude Code, PC
- PUBLISHED with Angel's yes: PR #17 (c63d1bb). /?nocount sets localStorage umami.disabled on that device (Umami IP filters need Pro, $20/mo); /?count undoes it. Hero image 1080x1920 348KB -> 810x1440 207KB + preload; 9 reel thumbnails (index + sessions) use data-poster, set by reels.js when the reel row nears the screen; apple-touch-icon on all pages; LocalBusiness alternateName "Insight Out Soccer Training" (matches GBP).
- Checked live: all pages 200; phone LCP (slow 4G, 4x CPU) 6.1s -> 2.0s; ?nocount stops api/send. Reviewer: no bugs (note: ?nocount only on the home page link, by design).
- Search Console: Request indexing done for /, sessions, prices, about, contact (sessions/prices/contact were "Discovered - not indexed", about "unknown to Google"). 404 = http://www.insightoutfc.com/ (old Aug crawl, now 301) - validation started. 2 redirects = http and www, correct. Messages: no manual actions.
- Social: Instagram and YouTube link to the site; TikTok has no website link (needs 1,000 followers or business account).
- Not checked: GBP website link (insightoutfc@gmail.com not signed in on the PC); PageSpeed API quota was used up, Lighthouse via npx was blocked, so speed measured in Playwright.
- Next: Angel/Leang open insightoutfc.com/?nocount on each device; reviews (still 0); re-check Search Console indexing in ~1-2 weeks.

## 2026-12-22 - City names, Text button, booking rules (Claude Code, PC; coder agent built, Claude reviewed)
- Branch web/cities-text-rules, draft PR. NOT live: merge only after Angel says yes.
- Changed: Text button in the phone bar (9 pages, counted as "Text tap"); Boca Raton, Parkland, Fort Lauderdale, West Palm Beach (and Palm Beach) named in footer, FAQ, contact page, home description and schema; clearer titles on sessions and prices; 2 FAQ answers taken from the existing terms and privacy pages (payment/cancellation, filming).
- Checked: 9 pages at 360/390/768/1440 no sideways scroll, 0 broken images among loaded ones, home page 0 console errors, prices and form unchanged. Not checked: real phone.
- Waiting on the client: background check, insurance, CPR, licence; rain; refunds and package expiry; payment methods; training hours.
- After merge: check / and /sessions.html return 200 and the Text button is live.
- PUBLISHED with Angel's yes ("Yeah can you do it autonomously?"): PR #18 merged (38e537f). Live check: 8 pages 200, missing URL 404 with the branded page, Text button and city names on every page, both new FAQ items on home, files match main. Still not checked: real phone.

## 2026-12-22 09:15 ET - Town pages drafted, NOT live (Claude Code, PC)
- Draft PR #19, branch `web/town-pages`: `soccer-training-boca-raton.html` (1-on-1), `soccer-training-parkland.html` (small group), links from contact, sitemap.
- Checked locally: 10 pages at 360/390/768/1440 no sideways scroll; photos load; prices match. Real phone not tested.
- Before merge: real park names from the coach (TODO comment in both files) and Angel's yes on text and photos.

## 2026-12-23 10:18 ET - Sign-up form: right package in the message, NOT live (Claude Code, PC; Luna reviewed)
- Draft PR #20, branch `web/signup-package-fix`, one line in `assets/signup.js`: "Choose this" on another package now clears the ready message, so an old package cannot be sent.
- Checked on a local copy: old code 11 of 11 package buttons kept the old package, new code 0 of 11; message, text link and WhatsApp link right after the next "Sign up for training"; real taps at 375x812; no console errors. Real phone not tested.
- Before merge: Angel's yes. After merge: check the live `assets/signup.js` and one package tap on the live page.
- PUBLISHED with Angel's yes ("Merge it", 10:21 ET): PR #20 merged (df37a92). Live check 10:27 ET: 11 of 11 package buttons right, real taps at 375x812 right, no console errors, 8 pages 200. Real phone not tested.
- Seen on the live site, older than this fix (ball effect of 2 Dec): when the ball rolls past an orange button, the button blinks dark for about 0.2 s. Cause: assets/site.css, `.btn` has a 0.16 s background transition that starts when the `story-ball-nudge` class is removed. The button still works. Not fixed yet.

## 2026-12-23 10:49 ET - Buttons no longer blink dark when the ball passes, NOT live (Claude Code, PC; Luna reviewed)
- Draft PR #21, branch `web/button-blink-fix`, only `assets/site.css`: the hover fade now runs on the two button colours (`--btn-bg`, `--btn-border`) instead of the background, so the background is back at once when the ball's nudge ends.
- Old against new in a test browser, real wheel scrolling: phone size 14 of 14 passes blinked (162 ms on average), computer size 12 of 12 (167 ms); with the fix 0 of 26. 332 button looks on 9 pages compared, 0 different; soft hover fade kept. Safari engine on the Mac (button rules only): no fade starts any more. Luna approved 68529e4.
- A new button style must set `--btn-bg` and `--btn-border`, not `background` or `border-color`; otherwise its hover does not fade.
- Real phone and the full page in Safari not tested. Before merge: Angel's yes. After merge: the same scroll test on the live site.
- PUBLISHED with Angel's yes ("Put it live", 10:51 ET): PR #21 merged (bc22a2d). Live check 10:53-10:58 ET on insightoutfc.com, real wheel scrolling at 375x812 and 1280x800: 26 ball passes, 0 blinks (26 of 26 before the fix). 332 button looks on 9 pages compared with the tested copy, 0 different. No page errors, 8 pages 200, missing page 404, live files equal main. Visit counter blocked, nothing sent. A second agent read the live files back: the style file is byte for byte the merged one, all its checks OK (it did not scroll the page).

## 2026-12-28 - Claude Code, PC: site icon is his real logo (draft PR, waits for Angel's yes)
- Angel: Google shows an "IO" icon, why not his brother's logo. Likely cause: media/logo.png (the tab icon) is 465 x 464, not square, so Google Search used apple-touch-icon icon-1024.png, an old "IO" placeholder.
- Changed: new square favicon-192.png and favicon.ico (16/32/48), white inside the ring so it reads on dark; icon-1024.png is now the logo on white (same file name); the icon link on all 9 pages. Shapes come from the logo tracing in assets/football.js. media/logo.png is untouched.
- Checked: compared with media/logo.png, seen on light and dark down to 16 px, all icon links answer 200 on a local copy. Not checked: an iPhone home screen.
- Next: merge on Angel's yes, check live. Google changes its picture later, on its own next visit.
- PUBLISHED with Angel's yes ("Put it live", 28 Dec): PR #22 merged (38a1b38). Live check 11:02 ET: 9 of 9 pages carry the new icon link, the three icon files match the repo. Google's own picture changes later.
