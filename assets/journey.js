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
const trailStart = 0.8;
const tileRatio = 2.2;
const maxBackingPixels = 1_400_000;
const revealTravel = 14;
const goalBar = 0.2;
const goalBase = 0.78;
const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2);

function watchHeroVideo(template) {
  let video;
  let visible = false;
  let active = false;
  const syncPlayback = () => {
    if (visible && active) video.play().catch(() => {});
    else video.pause();
  };
  return (enabled) => {
    active = enabled;
    if (!video && active) {
      video = template.content.firstElementChild.cloneNode(true);
      template.before(video);
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncPlayback();
      });
      observer.observe(video);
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

function ballPose(layout, scroll) {
  const {width, height, dockX, dockY, pinY, launchDiameter, diveDiameter, radius, entryRoll,
    routeTop, routeLeft, points, goalScroll, settleStart, settleSpan, finishRoll} = layout;
  const s = scroll / height;
  const dockOffset = dockX - width / 2;
  const firstLane = routeLeft + points[0].point.x - width / 2;
  if (s <= 0.3) {
    const launch = ease(s, 0.05, 0.3);
    return {
      x: mix(dockOffset, 0, launch),
      y: (dockY - pinY) * (1 - launch),
      diameter: mix(layout.dockDiameter, launchDiameter, launch),
      roll: fullTurn * launch,
      heading: 0,
    };
  }
  if (s <= 0.55) {
    const push = ease(s, 0.3, 0.5) * (1 - 0.04 * ease(s, 0.5, 0.55));
    return {x: 0, y: 0, diameter: mix(launchDiameter, diveDiameter, push), roll: fullTurn, heading: 0};
  }
  if (s < trailStart) {
    const t = (s - 0.55) / (trailStart - 0.55);
    const pull = ease(t, 0, 1);
    return {
      x: mix(0, firstLane, pull),
      y: 0,
      diameter: mix(mix(launchDiameter, diveDiameter, 0.96), radius * 2, pull),
      roll: fullTurn + entryRoll * t ** 2,
      heading: 0,
    };
  }

  // The pin's page position moves along the path until it reaches the rail's
  // bottom. Its sticky containing block takes it the rest of the way.
  const routeY = Math.min(scroll, goalScroll) + pinY - routeTop;
  const point = pointAtY(points, routeY);
  return {
    x: routeLeft + point.x - width / 2,
    y: 0,
    diameter: radius * 2,
    roll: settleRoll(fullTurn + entryRoll + point.distance / radius, settleStart, settleSpan, finishRoll),
    heading: point.heading,
  };
}

function startStory(elements, context, reducedMotion, setVideoActive) {
  const {canvas, rail, wrapper, logo, heroCopy, journey, svg, line, goalMarker, stops,
    thresholds, maxViewport, footer, header} = elements;
  const root = document.documentElement;
  const renderer = new WebGLRenderer({canvas, context, alpha: true, antialias: false});
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.toneMapping = ACESFilmicToneMapping;
  const [maxViewportWidth, maxViewportHeight] = context.getParameter(context.MAX_VIEWPORT_DIMS);
  const maxBufferSize = context.getParameter(context.MAX_RENDERBUFFER_SIZE);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.z = 10;
  const scene = new Scene();
  const ball = createFootball({
    restPose: new Quaternion().setFromEuler(new Euler(0.33, -0.39, 0.19)),
    anisotropy: Math.max(1, renderer.capabilities.getMaxAnisotropy()),
    logoPixels: 840,
    maxTextureSize: renderer.capabilities.maxTextureSize,
  });
  const {logoFacingPose, logoRadius} = ball.userData;
  const spin = new Quaternion();
  const shadow = createShadow();
  shadow.position.set(0.14, -0.85, -2);
  shadow.scale.set(2.6, 0.64, 1);
  scene.add(ball, shadow);
  lightFootball(scene);
  const goal = addGoal(svg);
  let layout;
  let scroll = 0;
  let frame = 0;
  let enabled = false;
  let contextLost = false;
  let renderFailed = false;
  let previousPose;
  let backingWidth = 0;
  let backingHeight = 0;
  let clearBacking = true;
  let scored = false;
  let inNet = false;
  let revealObserver;

  function measure() {
    if (!enabled) return;
    scroll = window.scrollY;
    const width = root.clientWidth;
    const height = thresholds.getBoundingClientRect().height;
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

    const entryRoll = (trailStart - 0.55) * height / (2 * radius);
    const trailAngle = points.at(-1).distance / radius;
    const unsettledEnd = fullTurn + entryRoll + trailAngle;
    const settleSpan = Math.min(trailAngle, fullTurn);
    const ratio = pixelRatio();
    const backingRatio = Math.min(ratio, Math.sqrt(maxBackingPixels / (width * tallHeight)),
      Math.min(maxViewportWidth, maxBufferSize) / width,
      Math.min(maxViewportHeight, maxBufferSize) / tallHeight);
    const bufferWidth = Math.max(1, Math.floor(width * backingRatio));
    const bufferHeight = Math.max(1, Math.floor(tallHeight * backingRatio));
    if (width !== layout?.width) wrapper.style.width = `${width}px`;
    if (bufferWidth !== backingWidth || bufferHeight !== backingHeight) {
      renderer.setDrawingBufferSize(bufferWidth, bufferHeight, 1);
      backingWidth = bufferWidth;
      backingHeight = bufferHeight;
      clearBacking = true;
    }
    layout = {
      width, height, tallHeight, headerHeight, pinY, ratio, routeTop, routeLeft: route.left, radius,
      dockX: dock.left + dock.width / 2, dockY: dock.top + dock.height / 2,
      dockDiameter: Math.min(dock.width, dock.height),
      launchDiameter: Math.min(width * 0.34, height * 0.56),
      diveDiameter: 0.9 * Math.min(width, height) / logoRadius,
      goalScroll, points, entryRoll,
      settleStart: unsettledEnd - settleSpan,
      settleSpan,
      finishRoll: Math.round(unsettledEnd / Math.PI) * Math.PI,
    };
    previousPose = undefined;
    updateGoal();
    queueDraw();
  }

  function updateGoal() {
    const reached = scroll >= layout.goalScroll - 0.5;
    if (inNet !== reached) {
      inNet = reached;
      root.classList.toggle('story-in-net', inNet);
    }
    if (reached && !scored) {
      scored = true;
      root.classList.add('story-scored');
    } else if (scored && scroll <= layout.goalScroll - layout.height) {
      scored = false;
      root.classList.remove('story-scored');
    }
  }

  function draw() {
    frame = 0;
    if (!enabled || !layout) return;
    const pose = ballPose(layout, scroll);
    const {x, y, diameter, roll, heading} = pose;
    const moved = !previousPose || x !== previousPose.x || y !== previousPose.y || diameter !== previousPose.diameter;
    if (!moved && roll === previousPose.roll && heading === previousPose.heading) return;

    try {
      // Clear the last occupied tile before moving the scissor to its new
      // position. Only a new backing buffer needs a full clear.
      if (clearBacking) renderer.setScissorTest(false);
      renderer.clear(true, true, false);
      if (clearBacking) {
        renderer.setScissorTest(true);
        clearBacking = false;
      }
      if (moved) {
        const centerX = layout.width / 2 + x;
        const centerY = layout.pinY + y;
        const unitsPerPixel = 2 / diameter;
        // Keep scale and position in WebGL. Changing the DOM transform can
        // invalidate the page's scrollable overflow even on a promoted layer.
        camera.left = -centerX * unitsPerPixel;
        camera.right = (layout.width - centerX) * unitsPerPixel;
        camera.top = centerY * unitsPerPixel;
        camera.bottom = (centerY - layout.tallHeight) * unitsPerPixel;
        camera.updateProjectionMatrix();
        const halfTile = diameter * tileRatio / 2;
        const scaleX = backingWidth / layout.width;
        const scaleY = backingHeight / layout.tallHeight;
        const left = Math.max(0, Math.floor((centerX - halfTile) * scaleX));
        const right = Math.min(backingWidth, Math.ceil((centerX + halfTile) * scaleX));
        const bottom = Math.max(0, Math.floor((layout.tallHeight - centerY - halfTile) * scaleY));
        const top = Math.min(backingHeight, Math.ceil((layout.tallHeight - centerY + halfTile) * scaleY));
        renderer.setScissor(left, bottom, right - left, top - bottom);
        shadow.material.opacity = 0.93 * (1 - ease(diameter, layout.width * 0.44, layout.width * 0.92));
      }
      ball.quaternion.setFromAxisAngle(viewAxis, heading)
        .multiply(spin.setFromAxisAngle(rollAxis, roll))
        .multiply(logoFacingPose);
      renderer.render(scene, camera);
      previousPose = pose;
    } catch {
      renderFailed = true;
      toggle();
    }
  }

  function queueDraw() {
    if (enabled && !frame) frame = requestAnimationFrame(draw);
  }

  function onScroll() {
    scroll = window.scrollY;
    if (enabled && layout) updateGoal();
    queueDraw();
  }

  function onResize() {
    // CSS sizes are observed separately. A browser toolbar can dispatch
    // resize without changing those sizes or the device pixel ratio.
    if (layout && layout.ratio !== pixelRatio()) measure();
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
      draw();
    } else {
      thresholdObserver.disconnect();
      revealObserver?.disconnect();
      revealObserver = undefined;
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      layout = undefined;
      root.style.removeProperty('--story-nav-height');
      root.style.removeProperty('--story-tail');
      root.classList.remove('story-scored', 'story-in-net');
      scored = false;
      inNet = false;
    }
  }

  window.addEventListener('scroll', onScroll, {passive: true});
  window.addEventListener('resize', onResize, {passive: true});
  window.addEventListener('pageshow', measure);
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
    backingWidth = backingHeight = 0;
    toggle();
  });
  toggle();
}

const elements = {
  canvas: document.getElementById('story-ball'),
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
