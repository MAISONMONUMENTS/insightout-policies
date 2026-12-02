# InsightOut FC website redesign - build brief (2026-12-01)

You are building in this folder (a git work copy of the live site repo, branch web/redesign).
Static site on GitHub Pages (Jekyll "legacy" build). Anything merged to main goes live, so you only edit files here; do NOT commit, push or merge.

## Why
Angel wants more parents to SIGN UP for training with his brother's soccer academy, Insight Out (coach: Leang Valenzuela).
The current site looks good but converts poorly: the only way to sign up is call/text, the coach is never shown,
and nothing tells a parent what happens after they reach out.

## Who it is for
Parents of youth/teen soccer players in South Florida (and older players booking for themselves). Most visit on a phone,
often from Instagram/TikTok.

## Hard rules (breaking any = failed build)
1. Keep these exact URLs working: index.html, sessions.html, prices.html, about.html, contact.html, links.html, terms.html, privacy.html. Do not rename or delete any page. Do not delete any file in media/.
2. NEVER invent facts: no reviews, testimonials, star ratings, player counts, results, credentials, certifications, years of experience, ages served, town names, or prices that are not in the current pages. Use only facts already on the live pages (listed below). Where a real fact is still missing (coach photo, coach bio, reviews), leave an HTML comment `<!-- TODO(angel): coach photo -->` etc. and show nothing visible in its place. No visible "coming soon"/"TBD" text.
3. Prices and packages exactly as now:
   Private (60 min): Pro Touch $100 / 1 session; Elite Builder $450 / 5 sessions (save $50, "Most popular"); Premier Grind $800 / 10 sessions (save $200). Keep each package's current feature bullets from sessions.html word for word.
   Group (75 min): Dynamic Duo $120 / 2 players ($60 each, save $80); Triple Play $165 / 3 players ($55 each, save $135); Power Play $200 / 4 players ($50 each, save $200); Team Lab $40 each, 6-10 players (position stations, conditioning circuits); Custom: 10+ players or a full team, call for pricing.
4. Contact facts: phone/text 561-639-1645 (tel:+15616391645), WhatsApp https://wa.me/15616391645, Instagram https://www.instagram.com/insightout.fc, TikTok https://www.tiktok.com/@insight.out.train, YouTube https://www.youtube.com/@insightoutfc. Location wording: "South Florida - the exact field is sent with the session time."
5. Other real facts you may use: every session is coached live, filmed and tracked/reviewed; 60' private / 75' group; "1.7K+ views on one drill"; "25 reels of real training"; the About page text (approach, session, proof, standard) - you may tighten wording but not add claims.
6. No new external services, no accounts, no API keys, no analytics/tracking scripts, no third-party fonts or CDNs. Everything self-contained.
7. Real media only: media/hero.mp4 (+ hero.jpg poster), media/thumb-1..3.jpg, media/logo.png. No stock or generated images. Every img has real alt text.
8. Keep the brand: dark background, the current green accent, the Insight Out logo, the bold condensed headline style. Make it look like a premium sports academy, not a template.
9. Don't edit AI-HANDOFF.md. Add "docs" to the exclude list in _config.yml (keep AI-HANDOFF.md excluded).

## What to build
Shared files: assets/site.css and assets/signup.js used by every page (move the repeated inline CSS into site.css; keep pages light).

### The sign-up form (main new feature)
A short form, on index.html (section id="signup"), sessions.html and contact.html:
- Parent / player name (required), phone (required), player age (required, number 4-40), position (select: Goalkeeper, Defender, Midfielder, Forward, Not sure), "The one thing that has to improve" (required, short text), package (select listing the real packages above + "Not sure yet"), best days/times (optional).
- No server. On submit (after validation), show two buttons: "Send by text" -> `sms:+15616391645?&body=<encoded message>` and "Send on WhatsApp" -> `https://wa.me/15616391645?text=<encoded message>`. The message reads like: "Hi Coach Leang - I'd like to sign up. Name: ... Phone: ... Player age: ... Position: ... Goal: ... Package: ... Best times: ... (sent from insightoutfc.com)".
- Nothing is stored or sent anywhere else. Under the form: "Tapping send opens your own text or WhatsApp app - nothing is saved on this site." plus "Or call 561-639-1645".
- Accessible: real <label>s, inline error messages tied with aria-describedby, focus moves to first error, works by keyboard, works with JS off (fallback: plain call/text links visible).

### index.html (home) - order
1. Nav: logo, links (Training, Prices, About, Contact), primary button "Sign up" -> #signup. On phones the button must fit on ONE line, no wrapping.
2. Hero: hero.mp4 (muted, autoplay, loop, playsinline, poster hero.jpg; respect prefers-reduced-motion by showing the poster). Darker overlay so the text burned into the video never shows through the buttons. Headline "Reps make the difference." Sub line from current site. Buttons: "Sign up for training" (#signup) and "See packages" (sessions.html#packages).
3. Proof strip (real facts only): Coached live, filmed and tracked - 60' private / 75' group - South Florida - 1.7K+ views on one drill.
4. How it works, 3 steps: Send the form (age, position, the one thing to improve) -> Coach Leang texts back a time, same day -> Train: every session filmed and tracked.
5. Packages preview: the 3 private packages as cards with real prices + one line linking to group training; button to sessions.html#packages.
6. Meet the coach: "Coach Leang Valenzuela" + the approach/standard wording from About. Photo slot as TODO comment only (layout must look complete without it).
7. Real training: the 3 thumbs linking to Instagram/TikTok/YouTube, "Daily drills from real sessions".
8. FAQ (answers ONLY from facts above): How long is a session? Where do you train? What happens after I sign up? Do you train groups or teams? What does it cost? (point to prices; don't invent payment methods).
9. Sign-up form section.
10. Footer: logo, links, socials, Terms, Privacy, (c) 2026 Insight Out.
11. Phones only: a sticky bottom bar with "Sign up" and "Call" that hides when the sign-up form is on screen.

### Other pages
- sessions.html: keep all packages content and the #packages anchor, restyle to match, add the form at the end, same nav/footer/sticky bar.
- prices.html, about.html (add "Coach Leang Valenzuela" heading), contact.html (form at top, then call/WhatsApp/socials), links.html, terms.html, privacy.html: same nav/footer/style. Don't change the legal wording of terms/privacy.
- Every page: unique <title> and meta description, og:title/og:description/og:image (https://insightoutfc.com/media/hero.jpg), favicon as now. On index.html add JSON-LD LocalBusiness with ONLY real facts (name Insight Out, telephone, areaServed South Florida, url https://insightoutfc.com, sameAs socials, priceRange "$40-$800").

## Quality bar
- 390px phone width: no sideways scroll, tap targets >= 44px, nothing overlapping. Also check 768px and 1440px.
- Text contrast WCAG AA, visible focus styles, one h1 per page, alt text on all images.
- Fast: no new heavy files; lazy-load the thumbs; video preload="metadata".
- Valid HTML; no console errors.

## When done
Do not push. Print a short list of files changed and anything you could not do.
