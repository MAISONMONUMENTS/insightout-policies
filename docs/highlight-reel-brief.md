# Highlight reel - build brief (2 Dec 2026). Owner chose: highlight reel only (no quiz/library/polish pass yet),
# show real numbers with "+".

## Videos (already web-encoded, muted, in media/reels/ - use as-is; each has a .jpg poster with the same name)
| file | title (use exactly) | badge | link (opens in new tab) |
| reel-ball-mastery.mp4 | 15 Minute Ball Mastery Session | 218K+ views · 6K+ saves · Instagram | https://www.instagram.com/reel/DXE-jA_PqD3/ |
| reel-learn-to-juggle.mp4 | Learn to Juggle Like a Pro | 8.9K+ views · Instagram | https://www.instagram.com/insightout.fc/ |
| reel-midfield-turns.mp4 | 3 Must-Learn Turns for Midfielders | 7.3K+ views · YouTube | https://www.youtube.com/shorts/S3pNj-V8n1E |
| reel-flick-ups.mp4 | 5 Ways to Flick Up a Soccer Ball | 7.1K+ views · YouTube | https://www.youtube.com/shorts/yJVzc30IqP4 |
| reel-cone-challenge.mp4 | 3 Cone Touch Challenge | (no badge) · TikTok | https://www.tiktok.com/@insight.out.train/video/7708878072799366431 |
Numbers are verified (owner's Instagram screenshot 2 Dec 2026, YouTube public counts) - evidence in docs/evidence/.
Never show any other number. All videos are 9:16 portrait.

## What to build (index.html, replacing the current 3-thumbnail "Real training reels" section; keep its place in the ball's route)
- Section title stays in the same style; eyebrow "Most watched".
- FEATURED: reel-ball-mastery as a large portrait player (on desktop beside a text block: title, the badge, one line
  "A full session you can do anywhere." (it is the reel's own caption: "15 Minute Ball Mastery Session You Can Do ANYWHERE"),
  and a "Watch on Instagram" link). On phones: full content width, max ~75svh tall.
- Below: the other four as a tidy row (desktop 4 columns; phones a horizontal scroll-snap row with visible next-card peek,
  no page sideways scroll), each card: poster/video, title, badge (if any), platform link.
- Playback: <video muted playsinline loop preload="none" poster=...>. Start playing ONLY when the ball reaches the card
  (the ball passes / the card crosses the ball's pinned band) or when >=60% visible; pause when it leaves the viewport.
  At most 2 videos playing at once (featured + one). Tap toggles play/pause (button with aria-label). Reduced motion: never
  autoplay; show poster + play button. No sound ever by default.
- The ball's nudge+glow also applies to these cards (counts as clickable).
- Performance: no layout reads in the scroll path; lazy attach src on first approach; keep the rest of the page untouched.
- Update the proof row "Filmed and tracked"/existing items: replace any "1.7K+ views on one drill" anywhere on the site
  (index, sessions, about, links) with "218K+ views on one session". Keep "25 reels" only if it is still on the page.
- sessions.html "Reels" section: same 4-card row (no featured), same rules.
- Do not touch prices, form, facts, page names. Don't commit/push. Report files changed + risks.
