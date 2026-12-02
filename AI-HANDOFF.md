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
