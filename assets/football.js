import {
  AmbientLight, BufferGeometry, CanvasTexture, DirectionalLight, Float32BufferAttribute,
  Group, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry,
  SRGBColorSpace, Vector3,
} from './vendor/three.module.min.js';

const GOLDEN_RATIO = (1 + Math.sqrt(5)) / 2;
const WHITE_LEATHER = '#eeeae0';
const PANEL_EDGE_INSET = 0.012;
const PANEL_EDGE_DEPTH = 0.011;
const LOGO_PRINT_SCALE = 0.86;
const JOURNEY_PRINT_FRACTION = 0.575;

// Truncate the 12 vertices into pentagons and the 20 triangles into hexagons.
function panelLayout() {
  const corners = [];
  for (const a of [-1, 1]) {
    for (const b of [-GOLDEN_RATIO, GOLDEN_RATIO]) {
      corners.push(new Vector3(0, a, b), new Vector3(a, b, 0), new Vector3(b, 0, a));
    }
  }

  const adjacent = corners.map(a => corners.map(b => a.distanceToSquared(b) < 4.01 && a !== b));
  const clip = (a, b) => corners[a].clone().lerp(corners[b], 1 / 3).normalize();
  const panels = corners.map((_, a) => ({
    black: true,
    vertices: corners.flatMap((_, b) => adjacent[a][b] ? [clip(a, b)] : []),
  }));

  for (let a = 0; a < corners.length; a++) {
    for (let b = a + 1; b < corners.length; b++) {
      for (let c = b + 1; c < corners.length; c++) {
        if (adjacent[a][b] && adjacent[b][c] && adjacent[c][a]) {
          panels.push({
            black: false,
            vertices: [clip(a, b), clip(b, a), clip(b, c), clip(c, b), clip(c, a), clip(a, c)],
          });
        }
      }
    }
  }
  for (const panel of panels) {
    panel.center = panel.vertices
      .reduce((sum, vertex) => sum.add(vertex), new Vector3())
      .multiplyScalar(1 / panel.vertices.length);
  }
  return panels;
}

function leatherGrain() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const context = tile.getContext('2d');
  const data = context.createImageData(tile.width, tile.height);
  let seed = 98135;
  for (let i = 0; i < data.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const pixel = 140 + (seed >>> 25);
    data.data[i] = pixel;
    data.data[i + 1] = pixel;
    data.data[i + 2] = pixel;
    data.data[i + 3] = 255;
  }
  context.putImageData(data, 0, 0);
  const texture = new CanvasTexture(tile);
  texture.anisotropy = 4;
  return texture;
}

function createLogoTexture(anisotropy, resolution, leather = true) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = resolution;
  const context = tile.getContext('2d');
  if (leather) {
    context.fillStyle = WHITE_LEATHER;
    context.fillRect(0, 0, tile.width, tile.height);
  }

  // Trace the ring, bar and dot from media/logo.png in its 465 × 464 pixel
  // coordinates so the close-up gets clean edges at the chosen texture size.
  const scale = tile.width * LOGO_PRINT_SCALE / 465;
  context.translate((tile.width - 465 * scale) / 2, (tile.height - 464 * scale) / 2);
  context.scale(scale, scale);
  context.fillStyle = '#ff914d';
  context.beginPath();
  context.ellipse(232.5, 232.1, 232, 232, 0, 0, Math.PI * 2);
  context.moveTo(417.9, 232.1);
  context.ellipse(232.5, 232.1, 185.4, 185.1, 0, 0, Math.PI * 2);
  context.fill('evenodd');
  context.fillStyle = '#00a153';
  context.fillRect(147.25, 125.25, 66.75, 213.75);
  context.beginPath();
  context.arc(290.4, 231.4, 53.4, 0, Math.PI * 2);
  context.fill();

  const texture = new CanvasTexture(tile);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return texture;
}

function applyJourneyPrint(material, uniforms) {
  // Sample the same print across adjacent leather panels before lighting.
  // The existing geometry, seams, grain and stitches still shape the result.
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying vec3 vFootballPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvFootballPosition = position;',
    );
    shader.fragmentShader = `
      varying vec3 vFootballPosition;
      uniform float journeyPrintAmount;
      uniform sampler2D journeyPrintMap;
      uniform vec3 journeyPrintFront;
      uniform vec3 journeyPrintRight;
      uniform vec3 journeyPrintUp;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      if (journeyPrintAmount > 0.0 && dot(vFootballPosition, journeyPrintFront) > 0.0) {
        vec2 printUv = vec2(dot(vFootballPosition, journeyPrintRight),
                            dot(vFootballPosition, journeyPrintUp)) + 0.5;
        #ifdef USE_MAP
          // The hero panel keeps its high-res texture as this projection grows.
          diffuseColor.rgb = texture2D(map, printUv).rgb;
        #else
          vec4 ink = texture2D(journeyPrintMap, printUv);
          diffuseColor.rgb = mix(diffuseColor.rgb, ink.rgb, ink.a);
        #endif
      } else {
        #include <map_fragment>
      }
    `);
  };
}

function makePanel(panel, positions, normals, uvs, threads) {
  const {center} = panel;
  const outward = center.clone().normalize();
  const right = panel.vertices[0].clone().sub(center).normalize();
  const up = outward.clone().cross(right).normalize();
  const angle = point => {
    const offset = point.clone().sub(center);
    return Math.atan2(offset.dot(up), offset.dot(right));
  };

  const vertices = panel.vertices.sort((a, b) => angle(a) - angle(b));
  const samples = 9;

  for (let edge = 0; edge < vertices.length; edge++) {
    const a = vertices[edge];
    const b = vertices[(edge + 1) % vertices.length];
    const rows = [];

    for (let j = 0; j <= samples; j++) {
      const row = [];
      for (let k = 0; k <= samples - j; k++) {
        const u = j / samples;
        const v = k / samples;
        // A recessed seam remains between the softly raised leather edges.
        const point = center.clone().multiplyScalar(1 - u - v)
          .addScaledVector(a, (1 - PANEL_EDGE_INSET) * u)
          .addScaledVector(b, (1 - PANEL_EDGE_INSET) * v)
          .addScaledVector(center, PANEL_EDGE_INSET * (u + v));
        const normal = point.clone().normalize();
        const shoulder = Math.max(0, (u + v - 0.82) / 0.18);
        point.copy(normal).multiplyScalar(1 - PANEL_EDGE_DEPTH * shoulder ** 3);
        row.push({point, normal});
      }
      rows.push(row);
    }

    const write = ({point, normal}) => {
      positions.push(point.x, point.y, point.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(0.5 + point.dot(right) * 1.2, 0.5 + point.dot(up) * 1.2);
    };
    for (let j = 0; j < samples; j++) {
      for (let k = 0; k < samples - j; k++) {
        write(rows[j][k]);
        write(rows[j + 1][k]);
        write(rows[j][k + 1]);
        if (j + k < samples - 1) {
          write(rows[j + 1][k]);
          write(rows[j + 1][k + 1]);
          write(rows[j][k + 1]);
        }
      }
    }

    const stitch = t => a.clone().lerp(b, t).lerp(center, 0.036).normalize().multiplyScalar(0.997);
    for (let n = 1; n < 9; n++) {
      const start = stitch(n / 9);
      const end = stitch(n / 9 + 0.024);
      threads.push(start.x, start.y, start.z, end.x, end.y, end.z);
    }
  }
}

function writeLogoUvs(panel, positions, start, uvs, viewUp) {
  const {center, vertices} = panel;
  const outward = center.clone().normalize();
  const right = viewUp.clone().cross(outward).normalize();
  const up = outward.clone().cross(right);
  // Use the distance to the middle of an edge so the ring fits between seams.
  const edge = vertices[0].clone().lerp(vertices[1], 0.5)
    .lerp(center, PANEL_EDGE_INSET).normalize().multiplyScalar(1 - PANEL_EDGE_DEPTH);
  const radius = Math.hypot(edge.dot(right), edge.dot(up));
  const scale = 0.5 / radius;
  const point = new Vector3();
  for (let i = start * 3; i < positions.length; i += 3) {
    point.fromArray(positions, i);
    uvs.push(0.5 + point.dot(right) * scale, 0.5 + point.dot(up) * scale);
  }
  return {outward, right, up, radius};
}

export function createFootball({
  restPose = new Quaternion(), anisotropy = 1, logoPixels = 0, maxTextureSize = 4096,
} = {}) {
  const group = new Group();
  const layout = panelLayout();
  const whitePanels = layout.filter(panel => !panel.black);
  const view = restPose.clone().invert();
  const viewForward = new Vector3(0, 0, 1).applyQuaternion(view);
  const viewUp = new Vector3(0, 1, 0).applyQuaternion(view);
  const front = whitePanels.reduce((best, panel) =>
    panel.center.dot(viewForward) > best.center.dot(viewForward) ? panel : best);
  const back = whitePanels.reduce((best, panel) =>
    panel.center.dot(front.center) < best.center.dot(front.center) ? panel : best);
  const logoPanels = [front, back];
  const grain = leatherGrain();
  const journeyPrint = {
    journeyPrintAmount: {value: 0},
    journeyPrintMap: {value: createLogoTexture(anisotropy, Math.min(512, maxTextureSize), false)},
    journeyPrintFront: {value: new Vector3()},
    journeyPrintRight: {value: new Vector3()},
    journeyPrintUp: {value: new Vector3()},
  };
  const seam = new Mesh(
    new SphereGeometry(0.987, 64, 40),
    new MeshStandardMaterial({color: 0x35362f, roughness: 0.94}),
  );
  group.add(seam);

  for (const black of [false, true]) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const threads = [];
    const panels = black ? layout.filter(panel => panel.black) : whitePanels;
    for (const panel of panels) {
      if (!logoPanels.includes(panel)) makePanel(panel, positions, normals, uvs, threads);
    }
    const plainCount = positions.length / 3;
    const logoUvs = [];
    for (const panel of black ? [] : logoPanels) {
      const start = positions.length / 3;
      makePanel(panel, positions, normals, uvs, threads);
      const {outward, right, up, radius} = writeLogoUvs(panel, positions, start, logoUvs, viewUp);
      if (panel === front) {
        // Invert the print's local axes to face the camera with the artwork upright.
        const basis = new Matrix4().makeBasis(right, up, outward);
        group.userData.logoFacingPose = new Quaternion().setFromRotationMatrix(basis).invert();
        const heroPrintRadius = radius * LOGO_PRINT_SCALE;
        group.userData.logoRadius = heroPrintRadius;
        journeyPrint.journeyPrintFront.value.copy(outward);
        group.userData.setJourneyPrint = (amount, roll) => {
          journeyPrint.journeyPrintAmount.value = amount;
          const printRadius = heroPrintRadius + (JOURNEY_PRINT_FRACTION - heroPrintRadius) * amount;
          const printScale = LOGO_PRINT_SCALE / (2 * printRadius);
          // Let the panels roll all the way around while the crest leans gently.
          const correction = (0.13 * Math.sin(roll) - roll) * amount;
          const cos = printScale * Math.cos(correction);
          const sin = printScale * Math.sin(correction);
          journeyPrint.journeyPrintRight.value.copy(right).multiplyScalar(cos).addScaledVector(up, sin);
          journeyPrint.journeyPrintUp.value.copy(up).multiplyScalar(cos).addScaledVector(right, -sin);
        };
      }
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    const material = new MeshStandardMaterial({
      color: black ? 0x202322 : WHITE_LEATHER,
      roughness: black ? 0.54 : 0.67,
      bumpMap: grain,
      bumpScale: 0.012,
    });
    applyJourneyPrint(material, journeyPrint);
    const mesh = new Mesh(geometry, material);
    group.add(mesh);

    if (!black) {
      const vertexCount = positions.length / 3;
      const printUvs = new Float32Array(vertexCount * 2);
      printUvs.set(logoUvs, plainCount * 2);
      geometry.setAttribute('uv1', new Float32BufferAttribute(printUvs, 2));
      const printed = material.clone();
      printed.color.setHex(0xffffff);
      const resolution = 2 ** Math.ceil(Math.log2(logoPixels / LOGO_PRINT_SCALE));
      printed.map = createLogoTexture(anisotropy, Math.min(4096, maxTextureSize, Math.max(1024, resolution)));
      printed.map.channel = 1;
      applyJourneyPrint(printed, journeyPrint);
      geometry.addGroup(0, plainCount, 0);
      geometry.addGroup(plainCount, vertexCount - plainCount, 1);
      mesh.material = [material, printed];
    }

    const stitchGeometry = new BufferGeometry();
    stitchGeometry.setAttribute('position', new Float32BufferAttribute(threads, 3));
    group.add(new LineSegments(stitchGeometry, new LineBasicMaterial({
      color: black ? 0x53534c : 0x88887e,
      transparent: true,
      opacity: 0.36,
    })));
  }
  return group;
}

export function lightFootball(scene) {
  scene.add(new AmbientLight(0xe2edee, 1.32));
  const key = new DirectionalLight(0xfff5e4, 2.7);
  key.position.set(-3, 5, 6);
  scene.add(key);
  const fill = new DirectionalLight(0xb9dfd0, 0.72);
  fill.position.set(4, -1, 1.5);
  scene.add(fill);
  const rim = new DirectionalLight(0xc2ffce, 1.12);
  rim.position.set(3, 1, -4);
  scene.add(rim);
}
