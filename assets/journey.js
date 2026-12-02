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
const cameraRestZ = 1400;
const diveEnd = 0.66;
const revealTravel = 14;
const goalBar = 0.2;
const goalBase = 0.78;
const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);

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

function routeToGoal(stops, finish, radius) {
  const clearance = radius + 14;
  const path = [`M${stops[0].x},0`];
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

function drawGoal(goal, box, ripple) {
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
  const back = (u, v) => {
    const weight = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
    const offset = ripple * weight * Math.cos((u - 0.5) * 5 + (v - 0.55) * 5);
    return p(mix(backLeft, backRight, u) + offset * 0.016, mix(rearBar, rearBase, v) + offset * 0.15);
  };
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

function showStoryFallback() {
  document.documentElement.classList.remove('story-enabled');
  document.documentElement.classList.add('story-fallback');
}

function cropHeroBall(x, y, radius, width, height) {
  // Retain the printed detail during the dive by drawing the visible crop.
  // These bounds include the soft shadow at the ball's normal size.
  const left = Math.max(0, x - radius * 1.2);
  const top = Math.max(0, y - radius);
  const right = Math.min(width, x + radius * 1.45);
  const bottom = Math.min(height, y + radius * 1.2);
  return {
    left, top,
    width: Math.max(1, right - left),
    height: Math.max(1, bottom - top),
    ballX: x - left,
    ballY: y - top,
  };
}

function verticalShift(element) {
  const transform = getComputedStyle(element).transform;
  return transform === 'none' ? 0 : new DOMMatrixReadOnly(transform).m42;
}

function ballOverlapsCopy(x, y, radius, box) {
  return x + radius + 4 > box.left && x - radius - 4 < box.right &&
    y + radius + 4 > box.top && y - radius - 4 < box.bottom;
}

function createSurface(canvas, context) {
  const renderer = new WebGLRenderer({canvas, context, alpha: true, antialias: true});
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  return {canvas, context, renderer, size: 0, ratio: 0, parkedLayout: undefined, lost: false};
}

function squareTile(x, y, size) {
  const half = size / 2;
  return {left: x - half, top: y - half, width: size, height: size, ballX: half, ballY: half};
}

function startStory(elements, [heroContext, journeyContext], reducedMotion) {
  const {heroCanvas, journeyCanvas, hero, stage, heroCopy, ballHome, journey, svg, line, stops, goalMarker} = elements;
  const root = document.documentElement;
  const heroSurface = createSurface(heroCanvas, heroContext);
  const journeySurface = createSurface(journeyCanvas, journeyContext);
  const surfaces = [heroSurface, journeySurface];
  const capabilities = surfaces.map(surface => surface.renderer.capabilities);
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 2800);
  const logoPixels = Math.max(
    Math.min(window.screen.width, window.screen.height),
    Math.min(root.clientWidth, window.innerHeight),
  ) * pixelRatio();
  const ball = createFootball({
    restPose: new Quaternion().setFromEuler(new Euler(0.33, -0.39, 0.19)),
    anisotropy: Math.max(1, Math.min(...capabilities.map(caps => caps.getMaxAnisotropy()))),
    logoPixels,
    maxTextureSize: Math.min(...capabilities.map(caps => caps.maxTextureSize)),
  });
  const {logoFacingPose, logoRadius} = ball.userData;
  const spin = new Quaternion();
  const header = document.querySelector('.nav');
  const quickActions = document.querySelector('.stickybar');
  const shadow = createShadow();
  scene.add(ball, shadow);
  lightFootball(scene);
  const goal = addGoal(svg);
  let frame = 0;
  let layoutDirty = true;
  let layout;
  let enabled = false;
  let renderFailed = false;

  function measure() {
    const width = root.clientWidth;
    const height = window.innerHeight;
    const scroll = window.scrollY;
    const phone = width <= 760;
    const routeRect = journey.getBoundingClientRect();
    const routeTop = routeRect.top + scroll;
    const radius = Number.parseFloat(getComputedStyle(journey).getPropertyValue('--story-ball-diameter')) / 2;
    const goalRect = goalMarker.getBoundingClientRect();
    const goalBox = {
      left: goalRect.left - routeRect.left,
      top: goalRect.top - routeRect.top,
      width: goalRect.width,
      height: goalRect.height,
    };
    const finish = {
      x: goalBox.left + goalBox.width / 2,
      y: goalBox.top + goalBox.height * (goalBar + goalBase) / 2,
    };
    const stopBoxes = stops.map(({lane, reveal}) => {
      const {left, width} = lane.getBoundingClientRect();
      const box = reveal.getBoundingClientRect();
      const shift = verticalShift(reveal);
      return {
        x: left + width / 2 - routeRect.left,
        left: box.left - routeRect.left,
        right: box.right - routeRect.left,
        top: box.top - routeRect.top - shift,
        bottom: box.bottom - routeRect.top - shift,
        reveal,
      };
    });

    svg.setAttribute('viewBox', `0 0 ${routeRect.width} ${routeRect.height}`);
    line.setAttribute('d', routeToGoal(stopBoxes, finish, radius));
    drawGoal(goal, goalBox, 0);

    const points = sampleRollingPath(line);
    const heroRect = hero.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const home = ballHome.getBoundingClientRect();
    const copyRect = heroCopy.getBoundingClientRect();
    const copyShift = verticalShift(heroCopy);
    const heroCopyBox = {
      left: copyRect.left - stageRect.left,
      right: copyRect.right - stageRect.left,
      top: copyRect.top - stageRect.top - copyShift,
      bottom: copyRect.bottom - stageRect.top - copyShift,
    };
    const maxScroll = root.scrollHeight - height;
    const heroStart = heroRect.top + scroll;
    const landingFocus = height * (phone ? 0.48 : 0.53);
    const heroEnd = routeTop - landingFocus;
    const endScroll = Math.min(maxScroll - 18, routeTop + finish.y - landingFocus);
    const runupSpan = Math.max(1, Math.min(radius, (heroEnd - heroStart) * (1 - diveEnd)));
    const entryRoll = runupSpan / (2 * radius);
    const journeyAngle = points.at(-1).distance / radius;
    const settleSpan = Math.min(journeyAngle, 2 * Math.PI);
    const settleStart = entryRoll + journeyAngle - settleSpan;
    const finishRoll = Math.max(1, Math.round((entryRoll + journeyAngle) / Math.PI)) * Math.PI;
    const overlay = (phone ? quickActions : header)?.getBoundingClientRect().height || 0;
    const navClearance = phone ? 0 : overlay;
    const entryBleed = Math.ceil(radius * 1.25);
    stage.style.setProperty('--story-nav-clearance', `${navClearance}px`);
    stage.style.setProperty('--story-entry-bleed', `${entryBleed}px`);
    journey.style.setProperty('--story-entry-bleed', `${entryBleed}px`);
    journey.style.setProperty('--story-anchor-top', `${height}px`);
    // Fill the available width or height while keeping the ring in view.
    const diveY = (height + (phone ? -overlay : overlay)) / 2;
    const closeDiameter = Math.min(width, Math.max(1, height - overlay));
    const closeRadius = closeDiameter * 0.49 / logoRadius;
    const firstCopyEntry = (routeTop + stopBoxes[0].top - height - heroStart) /
      Math.max(heroEnd - heroStart, 1);
    const clearCopyBy = clamp(firstCopyEntry, diveEnd + 0.001, 1);
    const homeX = home.left + home.width / 2;
    const homeY = home.top + home.height / 2 - stageRect.top;
    const homeRadius = Math.min(home.width, home.height) * 0.48;
    const heroRestTile = cropHeroBall(homeX - stageRect.left, homeY - navClearance, homeRadius,
      stageRect.width, stageRect.height + entryBleed - navClearance);
    const journeySize = Math.ceil(radius * 4.4);
    const start = points[0].point;
    return {
      width, height, routeTop, routeLeft: routeRect.left, heroStart, heroEnd, phone,
      homeX, homeY, homeRadius, heroRestTile, journeyStartTile: squareTile(start.x, start.y, journeySize),
      stageLeft: stageRect.left, stageWidth: stageRect.width, stageHeight: stageRect.height, heroCopyBox,
      navClearance, entryBleed, ratio: pixelRatio(),
      // Give desktop close-ups more print detail while keeping the largest
      // backing surface well below the old full-screen allocation.
      heroSize: Math.min(phone ? 420 : 768, Math.floor(Math.min(width, height) * (phone ? 1 : 0.8))),
      journeySize,
      diveY, closeRadius, clearCopyBy, goalBox, endScroll, finish, stopBoxes, points, radius,
      landingFocus, runupSpan, entryRoll, settleStart, settleSpan, finishRoll,
    };
  }

  function setBallPose(size, zoom, heading, roll, width) {
    ball.scale.setScalar(size / zoom);
    // Steering turns the axle with the line. The distance-driven spin carries
    // both prints past the camera along its rolling plane.
    ball.quaternion.setFromAxisAngle(viewAxis, heading)
      .multiply(spin.setFromAxisAngle(rollAxis, roll))
      .multiply(logoFacingPose);
    const shadowStrength = 1 - ease(size, width * 0.22, width * 0.46);
    shadow.position.set(size * 0.14 / zoom, -size * 0.85 / zoom, -900);
    shadow.scale.set(size * 2.6 / zoom, size * 0.64 / zoom, 1);
    shadow.material.opacity = shadowStrength * 0.93;
  }

  function renderBall(surface, tile, size, ratio, zoom, cameraZ) {
    const {canvas, renderer} = surface;
    if (surface.size !== size || surface.ratio !== ratio) {
      renderer.setDrawingBufferSize(size, size, ratio);
      canvas.style.width = canvas.style.height = `${size}px`;
      surface.size = size;
      surface.ratio = ratio;
    }
    const translate = `translate3d(${tile.left}px, ${tile.top}px, 0)`;
    canvas.style.transform = `${translate} scale(${tile.width / size}, ${tile.height / size})`;

    // The shared scene stays centered at the ball. Each canvas has its own crop.
    camera.position.z = cameraZ;
    camera.left = -tile.ballX / zoom;
    camera.right = camera.left + tile.width / zoom;
    camera.top = tile.ballY / zoom;
    camera.bottom = camera.top - tile.height / zoom;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    surface.parkedLayout = undefined;
  }

  function renderParkedBall(surface, tile, size, radius, roll, hidden) {
    if (surface.parkedLayout === layout && (hidden || !surface.canvas.hasAttribute('data-handoff-hidden'))) return;
    setBallPose(radius, 1, 0, roll, layout.width);
    renderBall(surface, tile, size, layout.ratio, 1, cameraRestZ);
    surface.parkedLayout = layout;
  }

  function draw() {
    frame = 0;
    if (!enabled) return;
    if (layoutDirty) {
      layout = measure();
      layoutDirty = false;
    }

    const {width, height, phone, heroStart, heroEnd, routeTop, routeLeft, homeX, homeY,
      homeRadius, diveY, closeRadius, clearCopyBy, radius, landingFocus, stopBoxes, finish, endScroll,
      goalBox, points, runupSpan, entryRoll, settleStart, settleSpan, finishRoll, stageLeft, stageWidth,
      stageHeight, heroCopyBox, heroRestTile, journeyStartTile, navClearance, entryBleed, heroSize,
      journeySize, ratio} = layout;
    const scroll = window.scrollY;
    const viewportHeight = window.innerHeight;
    const first = stopBoxes[0];
    const time = clamp((scroll - heroStart) / Math.max(heroEnd - heroStart, 1));
    const heroFocused = Boolean(heroCopy.querySelector(':focus-visible'));
    const fade = heroFocused ? 0 : ease(time, 0.11, 0.29);
    heroCopy.style.setProperty('--hero-opacity', 1 - fade);
    heroCopy.style.setProperty('--hero-shift', `${-28 * fade}px`);
    heroCopy.style.pointerEvents = fade >= 0.98 ? 'none' : '';

    let size;
    let roll;
    let heading = 0;
    let ripple = 0;
    let zoom = 1;
    let cameraZ = cameraRestZ;
    let x;
    let y;
    const inHero = scroll < heroEnd;
    const boundary = routeTop - scroll;
    // Match CSS sticky positioning without reading layout on a scroll frame.
    const stageTop = Math.min(Math.max(0, heroStart - scroll), boundary - stageHeight);
    if (inHero) {
      const center = heroFocused ? 0 : ease(time, 0.29, 0.41);
      const dive = heroFocused ? 0 : ease(time, 0.41, diveEnd);
      const land = ease(time, diveEnd, 1);
      const runup = clamp(1 - (heroEnd - scroll) / runupSpan);
      const runupDistance = runupSpan * runup ** 2 / 2;
      const startY = homeY + stageTop;
      x = mix(mix(homeX, width / 2, center), first.x + routeLeft, land);
      y = mix(mix(startY, diveY, center), boundary + runupDistance - runupSpan / 2, land);
      size = mix(mix(homeRadius, closeRadius, dive), radius, land);
      roll = runupDistance / radius;

      // The orthographic zoom supplies magnification during the push.
      cameraZ = mix(mix(cameraRestZ, homeRadius + 1, dive), cameraRestZ, land);
      zoom = mix(mix(1, closeRadius / Math.max(1, homeRadius), dive), 1, land);

      // Begin clearing the first text panel before it enters the viewport.
      const firstTop = routeTop + first.top - scroll;
      const routeX = x - routeLeft;
      const dx = Math.max(first.left - routeX, routeX - first.right, 0);
      const dy = Math.max(firstTop - y, 0);
      const clearance = Math.max(radius, Math.hypot(dx, dy) - 14);
      size = mix(size, Math.min(size, clearance), ease(time, diveEnd, clearCopyBy));
    } else {
      // Preserve the usual viewport tracking through the main story. If the
      // goal is low on a short screen, ease toward its final on-screen position.
      const naturalEnd = routeTop + finish.y - landingFocus;
      const extra = naturalEnd - endScroll;
      const finishProgress = ease(scroll, endScroll - height * 0.85, endScroll);
      const routeY = clamp(scroll - heroEnd + extra * finishProgress, 0, finish.y);
      const point = pointAtY(points, routeY);
      x = point.x + routeLeft;
      y = point.y + boundary;
      size = radius;
      const endDistance = points.at(-1).distance;
      // The final bend can still be turning as the ball reaches the net.
      const settleHeading = ease(point.distance, endDistance - radius / 4, endDistance);
      heading = point.heading * (1 - settleHeading);
      roll = settleRoll(entryRoll + point.distance / radius, settleStart, settleSpan, finishRoll);
      const impact = ease(routeY, finish.y - radius * 1.4, finish.y);
      ripple = Math.sin(impact * Math.PI * 3) * impact * (1 - impact) * 3;
    }

    for (const stop of stopBoxes) {
      const contact = scroll + landingFocus - routeTop - stop.top;
      const progress = ease(contact, -height * (phone ? 0.32 : 0.3), height * 0.12);
      stop.reveal.style.setProperty('--story-opacity', mix(0.8, 1, progress));
      stop.reveal.style.setProperty('--story-shift', `${mix(revealTravel, 0, progress)}px`);
    }

    if (goalBox.top + routeTop - scroll < height && goalBox.top + goalBox.height + routeTop - scroll > 0) {
      drawGoal(goal, goalBox, ripple);
    }

    const localX = x - stageLeft;
    const localY = y - stageTop;
    const overlapsCopy = ballOverlapsCopy(localX, localY, size, heroCopyBox);
    const splitHandoff = scroll >= heroEnd - runupSpan && boundary > 0 &&
      Math.abs(stageTop + stageHeight - boundary) < 0.5 &&
      !(heroFocused && overlapsCopy) && surfaces.every(surface => !surface.context.isContextLost());
    // The parked pixels can only make a second ball while their section is
    // also in view. On desktop the opaque header covers the top clearance.
    const parkedHeroBottom = stageTop + navClearance + heroRestTile.top + heroRestTile.height;
    const hideParkedHero = !inHero && !splitHandoff && stageTop + stageHeight > 0 &&
      parkedHeroBottom > navClearance;
    const hideParkedJourney = inHero && !splitHandoff && boundary - entryBleed < viewportHeight;
    try {
      setBallPose(size, zoom, heading, roll, width);
      if (inHero || splitHandoff) {
        const tile = splitHandoff
          ? cropHeroBall(localX, y, size, stageWidth, viewportHeight)
          : cropHeroBall(localX, localY - navClearance, size, stageWidth,
            stageHeight + entryBleed - navClearance);
        if (splitHandoff) tile.top -= Math.max(0, stageTop + navClearance);
        heroCanvas.toggleAttribute('data-copy-overlap', overlapsCopy);
        renderBall(heroSurface, tile, heroSize, ratio, zoom, cameraZ);
      }
      if (!inHero || splitHandoff) {
        const anchorTop = splitHandoff ? Math.max(height, boundary) : boundary;
        const tile = squareTile(x - routeLeft, y - anchorTop, journeySize);
        renderBall(journeySurface, tile, journeySize, ratio, zoom, cameraZ);
      }
      if (!inHero && !splitHandoff) {
        heroCanvas.toggleAttribute('data-copy-overlap',
          ballOverlapsCopy(homeX - stageLeft, homeY, homeRadius, heroCopyBox));
        renderParkedBall(heroSurface, heroRestTile, heroSize, homeRadius, 0, hideParkedHero);
      }
      if (inHero && !splitHandoff) {
        renderParkedBall(journeySurface, journeyStartTile, journeySize, radius, entryRoll, hideParkedJourney);
      }
    } catch {
      renderFailed = true;
      toggle();
      return;
    }

    const incoming = inHero ? heroSurface : journeySurface;
    if (incoming.context.isContextLost()) return;

    // During the handoff both sticky anchors keep the matching poses in view
    // while the section boundary moves, even before the next scroll frame.
    heroCanvas.toggleAttribute('data-handoff-hidden', hideParkedHero);
    journeyCanvas.toggleAttribute('data-handoff-hidden', hideParkedJourney);
    root.classList.toggle('story-handoff-overlap', splitHandoff);
    stage.classList.toggle('story-stage-active', inHero);
  }

  function queueDraw() {
    if (enabled && !frame) frame = requestAnimationFrame(draw);
  }

  function reflow() {
    layoutDirty = true;
    queueDraw();
  }

  function onResize() {
    // Mobile browser controls can change the visible area without changing
    // the choreography. Recheck the overlap using the current viewport.
    if (layout && root.clientWidth === layout.width && pixelRatio() === layout.ratio &&
        Math.abs(window.innerHeight - layout.height) < 120) {
      queueDraw();
      return;
    }
    reflow();
  }

  function toggle() {
    const shouldEnable = !reducedMotion.matches && !renderFailed && surfaces.every(surface => !surface.lost);
    if (enabled === shouldEnable) return;
    enabled = shouldEnable;
    if (enabled) {
      root.classList.remove('story-fallback');
      root.classList.add('story-enabled');
      reflow();
    } else {
      showStoryFallback();
      for (const {canvas} of surfaces) canvas.removeAttribute('data-handoff-hidden');
      root.classList.remove('story-handoff-overlap');
      cancelAnimationFrame(frame);
      frame = 0;
      heroCopy.style.removeProperty('--hero-opacity');
      heroCopy.style.removeProperty('--hero-shift');
      heroCopy.style.removeProperty('pointer-events');
      for (const {reveal} of stops) {
        reveal.style.removeProperty('--story-opacity');
        reveal.style.removeProperty('--story-shift');
      }
    }
  }

  window.addEventListener('scroll', queueDraw, {passive: true});
  window.addEventListener('resize', onResize, {passive: true});
  window.addEventListener('pageshow', reflow);
  heroCopy.addEventListener('focusin', queueDraw);
  heroCopy.addEventListener('focusout', queueDraw);
  reducedMotion.addEventListener('change', toggle);

  const resizeObserver = new ResizeObserver(reflow);
  for (const element of [hero, stage, ballHome, journey, goalMarker, ...stops.map(stop => stop.reveal)]) {
    resizeObserver.observe(element);
  }
  for (const surface of surfaces) {
    surface.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      surface.lost = true;
      toggle();
    });
    surface.canvas.addEventListener('webglcontextrestored', () => {
      surface.lost = false;
      surface.size = 0;
      surface.parkedLayout = undefined;
      toggle();
    });
  }
  toggle();
}

const elements = {
  heroCanvas: document.getElementById('story-hero-canvas'),
  journeyCanvas: document.getElementById('story-journey-canvas'),
  hero: document.getElementById('story-hero'),
  stage: document.querySelector('[data-hero-stage]'),
  heroCopy: document.querySelector('[data-hero-copy]'),
  ballHome: document.querySelector('[data-ball-home]'),
  journey: document.getElementById('journey'),
  svg: document.getElementById('story-route'),
  line: document.getElementById('pitch-line'),
  goalMarker: document.querySelector('[data-goal]'),
  stops: [...document.querySelectorAll('[data-stop]')].map(section => ({
    lane: section.querySelector('[data-lane]'),
    reveal: section.querySelector('[data-reveal]'),
  })),
};

if (Object.values(elements).every(Boolean) && elements.stops.length > 1 &&
    elements.stops.every(({lane, reveal}) => lane && reveal)) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // Probe before constructing Three's renderer so unsupported devices do not
  // report a GL initialization error or acquire any animation state.
  function initialize() {
    if (reducedMotion.matches) return;
    reducedMotion.removeEventListener('change', initialize);
    try {
      const contexts = [elements.heroCanvas, elements.journeyCanvas].map(canvas =>
        canvas.getContext('webgl2', {alpha: true, antialias: true}));
      if (contexts.every(context => context && !context.isContextLost())) {
        startStory(elements, contexts, reducedMotion);
        return;
      }
    } catch {
      // Renderer setup can fail even when a WebGL context is available.
    }
    showStoryFallback();
  }
  if (reducedMotion.matches) {
    showStoryFallback();
    reducedMotion.addEventListener('change', initialize);
  } else {
    initialize();
  }
}
