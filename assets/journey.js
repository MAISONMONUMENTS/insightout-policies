import {
  ACESFilmicToneMapping, CanvasTexture, Euler, Mesh, MeshBasicMaterial, OrthographicCamera,
  PlaneGeometry, Quaternion, Scene, Vector3, WebGLRenderer,
} from './vendor/three.module.min.js';
import {createFootball, lightFootball} from './football.js';

const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (x, start, end) => {
  const t = clamp((x - start) / (end - start));
  return t * t * (3 - 2 * t);
};
const svgNS = 'http://www.w3.org/2000/svg';
const viewAxis = new Vector3(0, 0, 1);
const rollAxis = new Vector3(1, 0, 0);
const fullTurn = Math.PI * 2;
const dockEnd = 0.05;
const launchEnd = 0.3;
const diveEnd = 0.55;
const trailStart = 0.8;
const tileRatio = 2.2;
const bitmapTileRatio = 1.18;
const mobileBitmapLimit = 4096;
const desktopBitmapLimit = 6400;
const animationTimeConstant = 96;
const heroScreensPerSecond = 1.2;
const maxScreensPerSecond = 3.5;
const snapLagScreens = 0.75;
const settleEpsilon = 0.05;
const highlightRange = 60;
const highlightDuration = 700;
const revealTravel = 14;
const goalBar = 0.2;
const goalBase = 0.78;
const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);

function watchHeroVideo(template) {
  let video;
  let visible = false;
  let active = false;
  let covered = false;
  const syncPlayback = () => {
    if (visible && active && !covered && !document.hidden) video.play().catch(() => {});
    else video.pause();
  };
  return (enabled, diveCovered = false) => {
    active = enabled;
    covered = diveCovered;
    if (!video && active) {
      video = template.content.firstElementChild.cloneNode(true);
      template.before(video);
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncPlayback();
      });
      observer.observe(template.parentElement);
      document.addEventListener('visibilitychange', syncPlayback);
    }
    if (video) syncPlayback();
  };
}

function createShadow() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 64;
  const ctx = tile.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
  gradient.addColorStop(0, 'rgba(0,0,0,.66)');
  gradient.addColorStop(0.35, 'rgba(0,0,0,.45)');
  gradient.addColorStop(0.7, 'rgba(0,0,0,.17)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
    map: new CanvasTexture(tile),
    transparent: true,
    depthWrite: false,
  }));
}

function sampleRollingPath(path) {
  const length = path.getTotalLength();
  const steps = Math.max(1, Math.ceil(length / 6));
  const points = Array.from({length: steps + 1}, (_, i) => {
    const distance = length * i / steps;
    return {point: path.getPointAtLength(distance), distance, heading: 0};
  });
  // The route leaves and arrives vertically. In between, steer the rolling
  // plane so its horizontal axle stays perpendicular to the path tangent.
  for (let i = 1; i < steps; i++) {
    const before = points[i - 1].point;
    const after = points[i + 1].point;
    points[i].heading = Math.atan2(after.x - before.x, after.y - before.y);
  }
  return points;
}

function pointAtY(points, y) {
  let low = 0;
  let high = points.length - 1;
  while (high - low > 1) {
    const mid = (high + low) >>> 1;
    if (points[mid].point.y < y) low = mid;
    else high = mid;
  }
  const a = points[low];
  const b = points[high];
  const t = b.point.y > a.point.y ? clamp((y - a.point.y) / (b.point.y - a.point.y)) : 0;
  return {
    x: mix(a.point.x, b.point.x, t),
    y: mix(a.point.y, b.point.y, t),
    distance: mix(a.distance, b.distance, t),
    heading: mix(a.heading, b.heading, t),
  };
}

function settleRoll(roll, settleStart, span, finishRoll) {
  if (roll <= settleStart) return roll;

  // Match the incoming roll speed, then come to rest on the nearest print.
  // This cubic has slope 1 at the start and slope 0 at the finish.
  const t = clamp((roll - settleStart) / span);
  const advance = span * t * (1 - t) ** 2;
  return mix(settleStart, finishRoll, ease(t, 0, 1)) + advance;
}

function routeToGoal(stops, finish, radius, lead) {
  const clearance = radius + 14;
  const path = [`M${stops[0].x},${-lead}`];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    if (a.x === b.x) continue;
    const start = a.bottom + revealTravel + clearance;
    const end = b.top - clearance;
    const mid = (start + end) / 2;
    path.push(`L${a.x},${start}C${a.x},${mid} ${b.x},${mid} ${b.x},${end}`);
  }
  const last = stops.at(-1);
  if (Math.abs(last.x - finish.x) > 0.5) {
    // On narrow screens the goal sits below the form. Stay in the left
    // gutter until there is enough room to cross all the way into its mouth.
    const crossesCopy = finish.x + clearance > last.left && finish.x - clearance < last.right;
    const approach = crossesCopy ? last.bottom + revealTravel + clearance : finish.y - radius * 2;
    const mid = (approach + finish.y) / 2;
    path.push(`L${last.x},${approach}C${last.x},${mid} ${finish.x},${mid} ${finish.x},${finish.y}`);
  } else {
    path.push(`L${finish.x},${finish.y}`);
  }
  return path.join('');
}

function addGoal(svg) {
  const group = document.createElementNS(svgNS, 'g');
  const net = document.createElementNS(svgNS, 'path');
  const frame = document.createElementNS(svgNS, 'path');
  net.setAttribute('class', 'goal-net');
  frame.setAttribute('class', 'goal-frame');
  group.setAttribute('fill', 'none');
  group.setAttribute('stroke-linecap', 'round');
  group.setAttribute('stroke-linejoin', 'round');
  net.setAttribute('stroke', '#e5ece2');
  net.setAttribute('stroke-opacity', '.57');
  frame.setAttribute('stroke', '#f5f5ec');
  group.append(net, frame);
  svg.append(group);
  return {net, frame};
}

function drawGoal(goal, box) {
  const {left, top, width, height} = box;
  // Three net surfaces in a shallow three-quarter view. Only the net flexes.
  const frontLeft = 0.1;
  const frontRight = 0.9;
  const backLeft = 0.22;
  const backRight = 0.97;
  const rearBar = 0.06;
  const rearBase = 0.65;
  const p = (x, y) => `${(left + x * width).toFixed(1)},${(top + y * height).toFixed(1)}`;
  const frontTop = u => p(mix(frontLeft, frontRight, u), goalBar);
  const frontBase = u => p(mix(frontLeft, frontRight, u), goalBase);
  const back = (u, v) => p(mix(backLeft, backRight, u), mix(rearBar, rearBase, v));
  const path = [];
  const columns = 13;
  const rows = 7;
  for (let i = 0; i <= columns; i++) {
    const u = i / columns;
    path.push(`M${frontTop(u)}L${back(u, 0)}`);
    path.push(`M${back(u, 0)}`);
    for (let j = 1; j <= rows; j++) path.push(`L${back(u, j / rows)}`);
  }
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    path.push(`M${back(0, v)}`);
    for (let i = 1; i <= columns; i++) path.push(`L${back(i / columns, v)}`);
    path.push(`M${back(1, v)}L${p(frontRight, mix(goalBar, goalBase, v))}`);
  }
  goal.net.setAttribute('d', path.join(''));
  goal.frame.setAttribute('stroke-width', width > 190 ? '4' : '2.6');
  goal.frame.setAttribute('d',
    `M${frontBase(0)}L${frontTop(0)}L${frontTop(1)}L${frontBase(1)}L${back(1, 1)}L${back(1, 0)}L${frontTop(1)}` +
    `M${frontTop(0)}L${back(0, 0)}L${back(1, 0)}M${back(0, 0)}L${back(0, 1)}L${back(1, 1)}M${frontBase(0)}L${back(0, 1)}`);
}

function ballPose(layout, scroll, progress) {
  const {width, height, dockX, dockY, pinY, launchDiameter, diveDiameter, radius,
    routeTop, routeLeft, points, goalScroll, settleStart, settleSpan, finishRoll} = layout;
  const s = progress / height;
  const dockOffset = dockX - width / 2;
  if (s <= launchEnd) {
    const launch = ease(s, dockEnd, launchEnd);
    return {
      x: mix(dockOffset, 0, launch),
      y: (dockY - pinY) * (1 - launch),
      diameter: mix(layout.dockDiameter, launchDiameter, launch),
      rotation: fullTurn * launch,
    };
  }
  if (s <= diveEnd) {
    const push = ease(s, launchEnd, 0.5) * (1 - 0.04 * ease(s, 0.5, diveEnd));
    return {x: 0, y: 0, diameter: mix(launchDiameter, diveDiameter, push), rotation: 0};
  }

  // The sticky pin follows native scrolling. Sample the lane at its actual
  // page position, even when the animated roll is still catching up.
  const routeY = Math.min(scroll, goalScroll) + pinY - routeTop;
  const laneX = routeLeft + pointAtY(points, routeY).x - width / 2;
  const handoff = trailStart * height;
  if (progress < handoff) {
    const pull = ease(s, diveEnd, trailStart);
    return {
      x: laneX * pull,
      y: 0,
      diameter: mix(mix(launchDiameter, diveDiameter, 0.96), radius * 2, pull),
      rotation: 0,
    };
  }

  const point = progress === handoff ? points[0] : pointAtY(points, progress + pinY - routeTop);
  return {
    x: laneX,
    y: 0,
    diameter: radius * 2,
    rotation: 0,
    roll: settleRoll(point.distance / radius, settleStart, settleSpan, finishRoll),
    heading: point.heading,
  };
}

function followScroll(progress, target, elapsed, height, inputDelta) {
  const gap = target - progress;
  const distance = Math.abs(gap);
  if (inputDelta === undefined && (distance <= settleEpsilon || distance > snapLagScreens * height)) return target;

  const speed = mix(heroScreensPerSecond, maxScreensPerSecond, ease(progress / height, trailStart, 1.15));
  const maxStep = height * speed * elapsed / 1000;
  const step = (inputDelta ?? gap) * -Math.expm1(-elapsed / animationTimeConstant);
  return progress + clamp(step, -maxStep, maxStep);
}

function watchPasses(targets) {
  const buttons = new Map();
  for (const element of targets) {
    // Move the visible content, leaving each link or button at its original
    // hit box. For inline links, keep the existing word breaks.
    if (element.matches('.btn, button, .reel, .more-link')) {
      const visual = document.createElement(element.matches('.reel') ? 'div' : 'span');
      visual.className = 'story-ball-action';
      visual.append(...element.childNodes);
      element.append(visual);
    } else {
      for (const node of [...element.childNodes]) {
        if (node.nodeType !== Node.TEXT_NODE) continue;
        const words = node.textContent.split(/(\s+)/);
        node.replaceWith(...words.map(word => {
          if (!word.trim()) return word;
          const visual = document.createElement('span');
          visual.className = 'story-ball-word';
          visual.textContent = word;
          return visual;
        }));
      }
    }
    buttons.set(element, {armed: true, alternate: false});
  }
  let observer;
  let viewportHeight;
  let pinnedY;
  let previousY;

  function pulse(element, state) {
    if (!state.armed) return;
    state.armed = false;
    state.alternate = !state.alternate;
    clearTimeout(state.timer);
    element.classList.toggle('story-ball-nudge-alt', state.alternate);
    element.classList.add('story-ball-nudge');
    state.timer = setTimeout(() => element.classList.remove('story-ball-nudge', 'story-ball-nudge-alt'), highlightDuration);
  }

  function resize(pinY) {
    const view = window.innerHeight;
    if (observer && viewportHeight === view && pinnedY === pinY) return;
    viewportHeight = view;
    pinnedY = pinY;
    observer?.disconnect();
    const band = new IntersectionObserver(entries => {
      if (observer !== band) return;
      for (const entry of entries) {
        const state = buttons.get(entry.target);
        const inBand = previousY >= state.bandTop && previousY <= state.bandBottom;
        if (entry.isIntersecting && entry.boundingClientRect.height > 0 && inBand) pulse(entry.target, state);
      }
    }, {rootMargin: `${highlightRange - pinY}px 0px ${pinY + highlightRange - view}px 0px`});
    observer = band;
    for (const element of buttons.keys()) band.observe(element);
  }

  function measure(scroll, layout) {
    previousY = Math.min(Math.max(0, scroll), layout.goalScroll) + layout.pinY;
    for (const [element, state] of buttons) {
      const rect = element.getBoundingClientRect();
      const visible = rect.height > 0 && !element.closest('[hidden], details:not([open])');
      state.bandTop = visible ? rect.top + scroll - highlightRange : Infinity;
      state.bandBottom = visible ? rect.bottom + scroll + highlightRange : Infinity;
      state.height = rect.height;
      if (!visible || previousY < state.bandTop - state.height || previousY > state.bandBottom + state.height) {
        state.armed = true;
      }
    }
    resize(layout.pinY);
  }

  function pass(scroll, layout) {
    const y = Math.min(scroll, layout.goalScroll) + layout.pinY;
    if (y === previousY) return;
    for (const [element, state] of buttons) {
      const {bandTop, bandBottom, height} = state;
      // Check entry from either side, including flicks over the entire band
      // between observer samples. Keep the pulse disarmed while nearby.
      const crossed = (previousY < bandTop && y >= bandTop) || (previousY > bandBottom && y <= bandBottom);
      if (crossed) pulse(element, state);
      if (y < bandTop - height || y > bandBottom + height) state.armed = true;
    }
    previousY = y;
  }

  function disconnect() {
    observer?.disconnect();
    observer = undefined;
    for (const [element, state] of buttons) {
      clearTimeout(state.timer);
      element.classList.remove('story-ball-nudge', 'story-ball-nudge-alt');
      state.armed = true;
    }
  }

  return {measure, resize, pass, disconnect};
}

function startStory(elements, context, reducedMotion, setVideoActive) {
  const {canvas, bitmap, rail, wrapper, logo, heroCopy, journey, svg, line, goalMarker, stops,
    thresholds, maxViewport, footer, header} = elements;
  const root = document.documentElement;
  const renderer = new WebGLRenderer({canvas, context, alpha: true, antialias: false});
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  const [maxViewportWidth, maxViewportHeight] = context.getParameter(context.MAX_VIEWPORT_DIMS);
  const maxBufferSize = context.getParameter(context.MAX_RENDERBUFFER_SIZE);
  const camera = new OrthographicCamera(-tileRatio, tileRatio, tileRatio, -tileRatio, 0.1, 20);
  camera.position.z = 10;
  const scene = new Scene();
  const ball = createFootball({
    restPose: new Quaternion().setFromEuler(new Euler(0.33, -0.39, 0.19)),
    anisotropy: Math.max(1, renderer.capabilities.getMaxAnisotropy()),
    logoPixels: Math.min(mobileBitmapLimit, Math.min(root.clientWidth, thresholds.offsetHeight) * pixelRatio()),
    maxTextureSize: renderer.capabilities.maxTextureSize,
  });
  const {logoFacingPose, logoRadius} = ball.userData;
  const spin = new Quaternion();
  const shadow = createShadow();
  shadow.position.set(0.14, -0.85, -2);
  shadow.scale.set(2.08, 0.64, 1);
  scene.add(ball, shadow);
  lightFootball(scene);

  // The printed ring uses only part of the ball. Size the capture for its
  // actual zoom at capped DPR, then release the large WebGL drawing buffer.
  const divePrintPixels = Math.min(root.clientWidth, thresholds.offsetHeight) * 0.9 * pixelRatio();
  const bitmapLimit = matchMedia('(pointer: fine)').matches ? desktopBitmapLimit : mobileBitmapLimit;
  let captureSize = Math.min(bitmapLimit, maxViewportWidth, maxViewportHeight, maxBufferSize,
    Math.max(1400, Math.ceil(divePrintPixels * bitmapTileRatio / logoRadius)));
  const capture = bitmap.getContext('2d');
  if (!capture) {
    renderer.dispose();
    return;
  }
  const bitmapCamera = new OrthographicCamera(-bitmapTileRatio, bitmapTileRatio,
    bitmapTileRatio, -bitmapTileRatio, 0.1, 20);
  bitmapCamera.position.z = camera.position.z;
  ball.quaternion.copy(logoFacingPose);
  shadow.material.opacity = 0.93;

  function captureBitmap(size) {
    try {
      bitmap.width = bitmap.height = size;
      renderer.setDrawingBufferSize(size, size, 1);
      if (context.drawingBufferWidth < size || context.drawingBufferHeight < size) return false;
      renderer.render(scene, bitmapCamera);
      capture.drawImage(canvas, 0, 0);
      const centre = Math.floor(size / 2);
      return capture.getImageData(centre, centre, 1, 1).data[3] > 0;
    } catch {
      return false;
    }
  }
  if (!captureBitmap(captureSize)) {
    if (captureSize <= mobileBitmapLimit || context.isContextLost() || !captureBitmap(mobileBitmapLimit)) {
      renderer.dispose();
      bitmap.width = bitmap.height = canvas.width = canvas.height = 1;
      return;
    }
    captureSize = mobileBitmapLimit;
  }
  const bitmapCssSize = captureSize / pixelRatio();
  bitmap.style.width = bitmap.style.height = `${bitmapCssSize}px`;

  const goal = addGoal(svg);
  let layout;
  let progress;
  let frame = 0;
  let previousTime;
  let previousScroll;
  let inputTarget;
  let followInputUntil = 0;
  let enabled = false;
  let contextLost = false;
  let renderFailed = false;
  let previousPose;
  let backingSize = 0;
  let previousRoll;
  let previousHeading;
  let rolling = false;
  let diveCovered = false;
  let logoReleased = false;
  let logoReturned = false;
  let scored = false;
  let inNet = false;
  let revealObserver;
  const highlights = watchPasses(journey.querySelectorAll('[data-stop] :is(a[href], button, .btn)'));

  function measure() {
    if (!enabled) return;
    const scroll = window.scrollY;
    const width = root.clientWidth;
    const height = thresholds.getBoundingClientRect().height;
    const previousHeight = layout?.height;
    const tallHeight = maxViewport.getBoundingClientRect().height;
    if (!revealObserver || height !== layout?.height) observeReveals(height);
    const pinY = height * 0.48;
    const headerHeight = header.getBoundingClientRect().height;
    if (headerHeight !== layout?.headerHeight) {
      root.style.setProperty('--story-nav-height', `${headerHeight}px`);
    }

    const dock = logo.getBoundingClientRect();
    const route = journey.getBoundingClientRect();
    const routeTop = route.top + scroll;
    const radius = Number.parseFloat(getComputedStyle(journey).getPropertyValue('--story-ball-diameter')) / 2;
    const goalRect = goalMarker.getBoundingClientRect();
    const goalBox = {
      left: goalRect.left - route.left,
      top: goalRect.top - route.top,
      width: goalRect.width,
      height: goalRect.height,
    };
    const finish = {
      x: goalBox.left + goalBox.width / 2,
      y: goalBox.top + goalBox.height * (goalBar + goalBase) / 2,
    };
    const stopBoxes = stops.map(({section, lane, reveal}) => {
      const laneBox = lane.getBoundingClientRect();
      const copy = reveal.getBoundingClientRect();
      // These offsets come from layout, so reveal transitions can't move the route.
      const top = section.offsetTop + reveal.offsetTop;
      return {
        x: laneBox.left + laneBox.width / 2 - route.left,
        left: copy.left - route.left,
        right: copy.right - route.left,
        top,
        bottom: top + reveal.offsetHeight,
      };
    });

    const footerEnd = footer.getBoundingClientRect().bottom + scroll;
    const lead = Math.max(0, routeTop - pinY - trailStart * height);
    svg.style.setProperty('--story-route-lead', `${lead}px`);
    svg.setAttribute('viewBox', `0 ${-lead} ${route.width} ${route.height + lead}`);
    line.setAttribute('d', routeToGoal(stopBoxes, finish, radius, lead));
    drawGoal(goal, goalBox);
    const points = sampleRollingPath(line);
    const goalPageY = routeTop + finish.y;
    const goalScroll = goalPageY - pinY;
    // The zero-height pin releases exactly at the net. Cover any missing
    // space after the footer on a tall viewport so that release is reachable.
    rail.style.height = `${goalPageY}px`;
    const tail = Math.max(0, goalScroll + tallHeight - footerEnd + 2);
    root.style.setProperty('--story-tail', `${tail}px`);

    const trailAngle = points.at(-1).distance / radius;
    const settleSpan = Math.min(trailAngle, fullTurn);
    const ratio = pixelRatio();
    const tileSize = radius * 2 * tileRatio;
    const nextBackingSize = Math.min(maxViewportWidth, maxViewportHeight, maxBufferSize, Math.ceil(tileSize * ratio));
    if (width !== layout?.width) rail.style.setProperty('--story-width', `${width}px`);
    if (radius !== layout?.radius) wrapper.style.setProperty('--story-roll-size', `${tileSize}px`);
    if (nextBackingSize !== backingSize) {
      renderer.setDrawingBufferSize(nextBackingSize, nextBackingSize, 1);
      backingSize = nextBackingSize;
      previousRoll = undefined;
    }
    layout = {
      width, height, headerHeight, pinY, ratio, routeTop, routeLeft: route.left, radius,
      dockX: dock.left + dock.width / 2, dockY: dock.top + dock.height / 2,
      dockDiameter: Math.min(dock.width, dock.height),
      launchDiameter: Math.min(width * 0.34, height * 0.56),
      diveDiameter: 0.9 * Math.min(width, height) / logoRadius,
      goalScroll, points,
      settleStart: trailAngle - settleSpan,
      settleSpan,
      finishRoll: Math.round(trailAngle / Math.PI) * Math.PI,
    };
    if (progress !== undefined) {
      if (height !== previousHeight && progress <= trailStart * previousHeight) {
        progress *= height / previousHeight;
      }
      progress = Math.min(progress, goalScroll);
    }
    highlights.measure(scroll, layout);
    queueDraw();
  }

  function updateGoal(scroll) {
    const reached = scroll >= layout.goalScroll - 0.5;
    if (inNet !== reached) {
      inNet = reached;
      root.classList.toggle('story-in-net', inNet);
    }
    if (reached && !scored && progress >= layout.goalScroll - 0.5) {
      scored = true;
      root.classList.add('story-scored');
    } else if (scored && scroll <= layout.goalScroll - layout.height) {
      scored = false;
      root.classList.remove('story-scored');
    }
  }

  function updateHero(s) {
    const released = s > dockEnd;
    const returned = s >= 0.12;
    const covered = s > launchEnd && s < diveEnd;
    if (released !== logoReleased) {
      logoReleased = released;
      root.classList.toggle('story-logo-released', released);
    }
    if (returned !== logoReturned) {
      logoReturned = returned;
      root.classList.toggle('story-logo-returned', returned);
    }
    if (covered !== diveCovered) {
      diveCovered = covered;
      root.classList.toggle('story-dive-covered', covered);
      setVideoActive(true, covered);
    }
  }

  function draw(now) {
    frame = 0;
    if (!enabled || !layout) return;

    // Scroll is sampled throughout momentum and while the animation catches up.
    // All viewport, element and path geometry comes from measure().
    const scroll = Math.max(0, window.scrollY);
    highlights.pass(scroll, layout);
    const target = Math.min(scroll, layout.goalScroll);
    const delta = target - Math.min(previousScroll ?? scroll, layout.goalScroll);
    previousScroll = scroll;
    const elapsed = previousTime === undefined ? 1000 / 60 : clamp(now - previousTime, 0, 50);
    progress ??= target;
    // A reversal can leave the raw target on the old side of the ball. Smooth
    // toward the signed input step, including between wheel/touch samples.
    if (delta) {
      if (delta * (target - progress) < 0) {
        inputTarget = clamp(progress + delta, 0, layout.goalScroll);
        followInputUntil = now + animationTimeConstant;
      } else {
        followInputUntil = 0;
      }
    }
    const inputDelta = now < followInputUntil
      ? Math.min(inputTarget, layout.goalScroll) - progress
      : undefined;
    progress = followScroll(progress, target, elapsed, layout.height, inputDelta);
    const {x, y, diameter, rotation, roll, heading} = ballPose(layout, scroll, progress);
    const isRolling = roll !== undefined;
    const scale = isRolling ? 1 : diameter * bitmapTileRatio / bitmapCssSize;
    try {
      if (isRolling && (!rolling || roll !== previousRoll || heading !== previousHeading)) {
        ball.quaternion.setFromAxisAngle(viewAxis, heading)
          .multiply(spin.setFromAxisAngle(rollAxis, roll))
          .multiply(logoFacingPose);
        renderer.render(scene, camera);
        previousRoll = roll;
        previousHeading = heading;
      }
      if (isRolling !== rolling) {
        rolling = isRolling;
        wrapper.classList.toggle('story-rolling', rolling);
      }
      if (!previousPose || x !== previousPose.x || y !== previousPose.y ||
          scale !== previousPose.scale || rotation !== previousPose.rotation) {
        wrapper.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale}) rotateZ(${rotation}rad)`;
        previousPose = {x, y, scale, rotation};
      }
      updateHero(progress / layout.height);
      updateGoal(scroll);
    } catch {
      renderFailed = true;
      toggle();
    }
    if (progress !== target) {
      previousTime = now;
      queueDraw();
    } else {
      previousTime = undefined;
    }
  }

  function queueDraw() {
    if (enabled && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function onScroll() {
    if (enabled && layout) highlights.pass(Math.max(0, window.scrollY), layout);
    queueDraw();
  }

  function onResize() {
    // CSS sizes are observed separately. A browser toolbar can dispatch
    // resize without changing those sizes or the device pixel ratio.
    if (layout && layout.ratio !== pixelRatio()) measure();
    else if (layout) highlights.resize(layout.pinY);
    queueDraw();
  }

  function syncScrollPosition() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = previousScroll = progress = undefined;
    followInputUntil = 0;
    measure();
  }

  const thresholdNodes = thresholds.querySelectorAll('[data-story-threshold]');
  const thresholdObserver = new IntersectionObserver(entries => {
    if (!enabled) return;
    for (const entry of entries) {
      root.classList.toggle(`story-${entry.target.dataset.storyThreshold}`, !entry.isIntersecting);
    }
  });
  function observeReveals(height) {
    revealObserver?.disconnect();
    revealObserver = new IntersectionObserver(entries => {
      if (!enabled) return;
      for (const entry of entries) {
        const passed = entry.boundingClientRect.top < 0;
        entry.target.classList.toggle('story-visible', entry.isIntersecting || passed);
      }
    }, {rootMargin: `0px 0px -${Math.round(height * 0.28)}px 0px`});
    for (const {reveal} of stops) revealObserver.observe(reveal);
  }
  const resizeObserver = new ResizeObserver(measure);

  function toggle() {
    const shouldEnable = !reducedMotion.matches && !renderFailed && !contextLost;
    if (enabled === shouldEnable) return;
    enabled = shouldEnable;
    root.classList.toggle('story-enabled', enabled);
    setVideoActive(enabled);
    if (enabled) {
      for (const node of thresholdNodes) thresholdObserver.observe(node);
      for (const node of [header, thresholds, maxViewport, journey, goalMarker, footer, ...stops.map(stop => stop.section)]) {
        resizeObserver.observe(node);
      }
      measure();
      // Paint a valid dock or restored scroll pose before revealing the rail.
      cancelAnimationFrame(frame);
      draw(performance.now());
    } else {
      thresholdObserver.disconnect();
      revealObserver?.disconnect();
      revealObserver = undefined;
      resizeObserver.disconnect();
      highlights.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = previousScroll = previousPose = progress = undefined;
      followInputUntil = 0;
      layout = undefined;
      root.style.removeProperty('--story-nav-height');
      root.style.removeProperty('--story-tail');
      root.classList.remove('story-scored', 'story-in-net', 'story-dive-covered',
        'story-logo-released', 'story-logo-returned');
      scored = inNet = diveCovered = logoReleased = logoReturned = false;
    }
  }

  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('touchmove', queueDraw, {passive: true});
  window.addEventListener('wheel', queueDraw, {passive: true});
  window.addEventListener('resize', onResize, {passive: true});
  window.addEventListener('load', syncScrollPosition, {once: true});
  window.addEventListener('pageshow', syncScrollPosition);
  if ('onscrollend' in document) document.addEventListener('scrollend', onScroll, {passive: true});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      previousTime = undefined;
    } else {
      onScroll();
    }
  });
  heroCopy.addEventListener('focusin', event => {
    root.classList.toggle('story-copy-focused', event.target.matches(':focus-visible'));
  });
  heroCopy.addEventListener('focusout', event => {
    if (!heroCopy.contains(event.relatedTarget)) root.classList.remove('story-copy-focused');
  });
  reducedMotion.addEventListener('change', toggle);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    toggle();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    backingSize = 0;
    toggle();
  });
  toggle();
}

const elements = {
  canvas: document.getElementById('story-ball'),
  bitmap: document.getElementById('story-ball-bitmap'),
  rail: document.querySelector('.ball-rail'),
  wrapper: document.querySelector('.ball-wrapper'),
  logo: document.querySelector('.story-logo'),
  heroCopy: document.querySelector('[data-hero-copy]'),
  journey: document.getElementById('journey'),
  svg: document.getElementById('story-route'),
  line: document.getElementById('pitch-line'),
  goalMarker: document.querySelector('[data-goal]'),
  thresholds: document.querySelector('.story-thresholds'),
  maxViewport: document.querySelector('.story-max-viewport'),
  footer: document.querySelector('footer'),
  header: document.querySelector('.nav'),
  stops: [...document.querySelectorAll('[data-stop]')].map(section => ({
    section,
    lane: section.querySelector('[data-lane]'),
    reveal: section.querySelector('[data-reveal]'),
  })),
};

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const heroVideo = document.getElementById('story-video');
const setVideoActive = heroVideo && 'IntersectionObserver' in window ? watchHeroVideo(heroVideo) : () => {};

if ('ResizeObserver' in window && 'IntersectionObserver' in window &&
    Object.values(elements).every(Boolean) && elements.stops.length > 1 &&
    elements.stops.every(({lane, reveal}) => lane && reveal)) {
  function initialize() {
    if (reducedMotion.matches) return;
    reducedMotion.removeEventListener('change', initialize);
    try {
      const context = elements.canvas.getContext('webgl2', {alpha: true, antialias: false});
      if (context && !context.isContextLost()) startStory(elements, context, reducedMotion, setVideoActive);
    } catch {
      document.documentElement.classList.remove('story-enabled');
      setVideoActive(false);
    }
  }
  if (reducedMotion.matches) reducedMotion.addEventListener('change', initialize);
  else initialize();
}
