/* Reel thumbnails load when they come near the screen, so the hero image loads first. */
(function () {
  var vids = document.querySelectorAll('video[data-poster]');
  function show(v) { v.poster = v.dataset.poster; }
  if (!('IntersectionObserver' in window)) { vids.forEach(show); return; }
  var io = new IntersectionObserver(function (entries) {
    // Cards sit in a sideways row, so load every thumbnail once any card is near.
    if (entries.some(function (e) { return e.isIntersecting; })) { vids.forEach(show); io.disconnect(); }
  }, { rootMargin: '800px 0px' });
  vids.forEach(function (v) { io.observe(v); });
})();

(function () {
  'use strict';

  if (!('IntersectionObserver' in window)) return;

  const minimumVisible = 0.6;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const reels = [...document.querySelectorAll('[data-reel]')].map(card => {
    const button = card.querySelector('[data-reel-toggle]');
    return {
      card,
      button,
      video: card.querySelector('video'),
      title: button.getAttribute('aria-label').slice('Play '.length),
      featured: card.hasAttribute('data-reel-featured'),
      visible: 0,
      inBand: false,
      near: false,
      manual: false,
      stopped: false,
      selected: false,
    };
  });
  // The full-frame button stays put when the ball nudges the video.
  const byFrame = new Map(reels.map(reel => [reel.button, reel]));

  function attachSource(video) {
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
  }

  function showPoster(reel) {
    const {video} = reel;
    if (!video.hasAttribute('src')) return;
    video.removeAttribute('src');
    video.load();
    updateButton(reel);
  }

  function updateButton(reel) {
    const playing = !reel.video.paused;
    reel.card.toggleAttribute('data-reel-playing', playing);
    reel.button.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${reel.title}`);
  }

  function priority(reel, tap) {
    if (document.hidden || reel.stopped || (!reel.visible && reel !== tap)) return 0;
    if (reel.manual) return 4;
    if (reducedMotion.matches) return 0;
    if (reel.visible >= minimumVisible) return 3;
    if (reel.inBand && root.classList.contains('story-enabled')) return 2;
    // Keep playing through partial visibility unless another card qualifies.
    return reel.selected ? 1 : 0;
  }

  function syncPlayback(tap) {
    let featured;
    let companion;
    for (const reel of reels) {
      const rank = priority(reel, tap);
      if (!rank) continue;
      const current = reel.featured ? featured : companion;
      if (current && (current.rank > rank || (current.rank === rank && !reel.selected))) continue;
      if (reel.featured) featured = {reel, rank};
      else companion = {reel, rank};
    }

    // Release the current player before requesting the next to keep the cap.
    for (const reel of reels) {
      if (reel === featured?.reel || reel === companion?.reel) continue;
      reel.selected = false;
      if (!reel.video.paused) {
        reel.video.pause();
        updateButton(reel);
      }
    }
    for (const reel of [featured?.reel, companion?.reel]) {
      if (!reel || (reel.selected && reel !== tap)) continue;
      reel.selected = true;
      attachSource(reel.video);
      reel.video.muted = true;
      reel.video.play().catch(() => updateButton(reel));
      updateButton(reel);
    }
  }

  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const reel = byFrame.get(entry.target);
      reel.visible = entry.isIntersecting ? entry.intersectionRatio : 0;
      if (!reel.visible) {
        reel.manual = reel.stopped = false;
        if (reducedMotion.matches) showPoster(reel);
      }
    }
    syncPlayback();
  }, {threshold: [0, 0.001, minimumVisible]});

  const approach = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const reel = byFrame.get(entry.target);
      reel.near = entry.isIntersecting;
      if (reel.near && !reducedMotion.matches) attachSource(reel.video);
    }
  }, {rootMargin: '160px 0px'});

  for (const reel of reels) {
    reel.button.hidden = false;
    reel.button.addEventListener('click', () => {
      if (reel.video.paused) {
        for (const other of reels) {
          if (other.featured === reel.featured) other.manual = false;
        }
        reel.manual = true;
        reel.stopped = false;
        syncPlayback(reel);
        // Refresh viewport state after keyboard focus or a scroll just before the tap.
        visibility.unobserve(reel.button);
        visibility.observe(reel.button);
      } else {
        reel.manual = false;
        reel.stopped = true;
        syncPlayback();
      }
    });
    reel.video.addEventListener('play', () => updateButton(reel));
    reel.video.addEventListener('pause', () => updateButton(reel));
    visibility.observe(reel.button);
    approach.observe(reel.button);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      for (const reel of reels) reel.manual = false;
    }
    syncPlayback();
  });
  reducedMotion.addEventListener('change', () => {
    syncPlayback();
    for (const reel of reels) {
      if (reducedMotion.matches && !reel.manual) showPoster(reel);
      if (!reducedMotion.matches && reel.near) attachSource(reel.video);
    }
  });

  const storyViewport = document.querySelector('.story-thresholds');
  if (!storyViewport || !('ResizeObserver' in window)) return;

  let band;
  let storyHeight;
  let bandMargins;
  function observeBand() {
    // Match the ball's 48svh pin and its 60px pass range in journey.js.
    const pin = storyHeight * 0.48;
    const range = 60;
    const margins = `${range - pin}px 0px ${pin + range - window.innerHeight}px 0px`;
    if (!storyHeight || margins === bandMargins) return;
    bandMargins = margins;
    band?.disconnect();
    const observer = new IntersectionObserver(entries => {
      if (band !== observer) return;
      for (const entry of entries) {
        byFrame.get(entry.target).inBand = entry.isIntersecting && entry.intersectionRatio > 0;
      }
      syncPlayback();
    }, {rootMargin: margins, threshold: [0, 0.001]});
    band = observer;
    for (const reel of reels) {
      reel.inBand = false;
      band.observe(reel.button);
    }
  }
  new ResizeObserver(([entry]) => {
    storyHeight = entry.contentRect.height;
    observeBand();
  }).observe(storyViewport);
  window.addEventListener('resize', observeBand, {passive: true});
})();
