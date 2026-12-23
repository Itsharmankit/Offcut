import gsap from 'gsap';
import { Renderer, Camera, Transform, Program, Mesh, Plane, Texture } from 'ogl';
import { posters as all, loadFont, drawPoster, W, H } from './art.js';

const vertex = /* glsl */ `#version 300 es
in vec3 position;
in vec2 uv;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec2 uSize, uDir;
uniform float uFront, uRadius, uShadow;
out vec2 vUv;
out vec3 vNormal;
out float vLift;

void main() {
  vUv = uv;
  vec2 p = position.xy * uSize;
  vec3 pos = vec3(p, 0.0);
  float past = uFront - dot(p, uDir); // how far the fold line has passed this point
  float a = 0.0;
  if (past > 0.0) {
    // Wrap around a cylinder for half a turn, then lie flat on top
    a = min(past / uRadius, 3.14159265);
    float rest = max(past - 3.14159265 * uRadius, 0.0);
    pos.xy += uDir * (past - uRadius * sin(a) + rest);
    pos.z = uRadius * (1.0 - cos(a));
  }
  vNormal = mat3(modelMatrix) * vec3(uDir * sin(a), cos(a));
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vLift = world.z;
  // The shadow is the same sheet, pressed flat and pushed down and right
  if (uShadow > 0.5) world.xyz = vec3(world.xy + vec2(0.22, -0.3) * world.z, 0.0);
  else world.z += 1.0;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const fragment = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv;
in vec3 vNormal;
in float vLift;
uniform sampler2D uMap;
uniform vec3 uBack;
uniform float uShadow;
out vec4 color;

void main() {
  if (uShadow > 0.5) {
    color = vec4(0.0, 0.0, 0.0, 0.18 * smoothstep(0.0, 20.0, vLift) * (1.0 - smoothstep(150.0, 600.0, vLift)));
    return;
  }
  vec3 n = normalize(vNormal);
  vec3 base = gl_FrontFacing ? texture(uMap, vUv).rgb : uBack;
  if (!gl_FrontFacing) n = -n;
  // Flat paper keeps its exact colour; only bent paper is shaded
  float light = dot(n, normalize(vec3(-0.4, 0.5, 1.0))) / 0.8422;
  color = vec4(base * mix(0.8, 1.0, clamp(light, 0.0, 1.06)), 1.0);
}`;

export async function initPaper(section) {
  const button = section.querySelector('.sheet');
  const picks = [...section.querySelectorAll('[data-poster]')];
  const names = picks.map((pick) => pick.textContent.trim());
  const facts = [...section.querySelectorAll('.facts dd')];
  const page = button.querySelector('canvas').getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const posters = all.slice(0, picks.length);
  await loadFont();
  const art = posters.map((poster) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    drawPoster(canvas, poster);
    return canvas;
  });

  let current = 0;
  const show = (i) => page.drawImage(art[i], 0, 0);
  const label = () => {
    button.setAttribute('aria-label', `${names[current]} poster. Show the next one`);
    picks.forEach((pick, i) => pick.setAttribute('aria-pressed', i === current));
    facts.forEach((fact, i) => { fact.textContent = posters[current].facts[i]; });
    section.querySelector('.use').dataset.print = posters[current].name;
  };
  show(0);
  label();

  const curl = createCurl(section.querySelector('.curl'), button, art);
  const state = { front: 0, fly: 0 };
  let peel = null;

  const draw = () => curl.render(current, state);
  const reset = () => { state.front = state.fly = 0; show(current); curl.clear(); };

  function goTo(next) {
    peel?.progress(1); // finish a peel that is still running
    if (next === current) return;
    gsap.killTweensOf(state);
    const old = current;
    current = next;
    label();
    show(next);
    if (!reduced.matches) gsap.fromTo(facts, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, stagger: 0.07, ease: 'power3.out' });
    if (!curl || reduced.matches) return;
    peel = gsap.timeline({
      onUpdate: () => curl.render(old, state),
      onComplete: () => { peel = null; reset(); },
    })
      .to(state, { front: 1, duration: 0.75, ease: 'power2.inOut' })
      .to(state, { fly: 1, duration: 0.6, ease: 'power2.in' }, 0.25);
  }

  // Lift the corner so the next poster shows underneath
  function peek(open) {
    if (!curl || peel || reduced.matches) return;
    if (open) show((current + 1) % art.length);
    gsap.to(state, {
      front: open ? 0.3 : 0, duration: 0.6, ease: 'power2.out', overwrite: true,
      onUpdate: draw, onComplete: open ? null : reset,
    });
  }

  button.addEventListener('click', () => goTo((current + 1) % art.length));
  picks.forEach((pick, i) => pick.addEventListener('click', () => goTo(i)));
  button.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && peek(true));
  button.addEventListener('pointerleave', () => peek(false));

  // Hint that the sheet peels, the first time it is on screen
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    peek(true);
    gsap.delayedCall(1.2, () => button.matches(':hover') || peek(false));
  }, { threshold: 0.7 }).observe(button);
}

// Returns null when WebGL is missing; the posters then swap without the curl
function createCurl(canvas, sheet, art) {
  let renderer;
  try {
    renderer = new Renderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: true, dpr: Math.min(devicePixelRatio, 2) });
  } catch { return null; }
  const { gl } = renderer;
  gl.clearColor(0, 0, 0, 0);

  const distance = 1600; // at this camera distance, 1 unit is 1 CSS pixel
  const camera = new Camera(gl, { near: 200, far: 5000 });
  camera.position.z = distance;
  const scene = new Transform();
  const pivot = new Transform();
  pivot.setParent(scene);

  const maps = art.map((image) => new Texture(gl, { image, anisotropy: 8 }));
  const shared = { uSize: { value: [1, 1] }, uDir: { value: [0, 1] }, uFront: { value: 0 }, uRadius: { value: 1 } };
  const geometry = new Plane(gl, { widthSegments: 90, heightSegments: 120 });
  const layer = (uShadow, extra) => new Mesh(gl, {
    geometry, frustumCulled: false,
    program: new Program(gl, { vertex, fragment, cullFace: false, uniforms: { ...shared, uMap: { value: maps[0] }, uBack: { value: [0.98, 0.97, 0.99] }, uShadow: { value: uShadow } }, ...extra }),
  });
  const paper = layer(0);
  paper.setParent(pivot);
  layer(1, { transparent: true, depthFunc: gl.LESS }).setParent(pivot);

  const clear = () => { canvas.style.visibility = 'hidden'; };
  clear();
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    renderer.setSize(w, h);
    camera.perspective({ fov: (2 * Math.atan(h / 2 / distance) * 180) / Math.PI, aspect: w / h });
  }).observe(canvas.parentElement);

  return {
    clear,
    render(index, { front, fly }) {
      canvas.style.visibility = 'visible';
      const stage = canvas.getBoundingClientRect();
      const box = sheet.getBoundingClientRect();
      const { width: w, height: h } = box;
      const diagonal = Math.hypot(w, h);

      // Peel from the bottom right corner, a little past the middle, so the picture stays in view
      const dir = [-h / diagonal, w / diagonal];
      const half = (Math.abs(dir[0]) * w + Math.abs(dir[1]) * h) / 2;
      shared.uSize.value = [w + 2, h + 2]; // a hair bigger, so the poster below never shows at the edges
      shared.uDir.value = dir;
      shared.uFront.value = half * (1.3 * front - 1);
      shared.uRadius.value = w * (0.09 + 0.1 * front);
      paper.program.uniforms.uMap.value = maps[index];

      // Then the wind takes it off to the right, away from the text
      pivot.position.set(
        box.left - stage.left + w / 2 - stage.width / 2 + fly * (stage.right - box.left + w * 0.6),
        stage.height / 2 - (box.top - stage.top + h / 2) + fly * h * 0.15,
        fly * 260,
      );
      pivot.rotation.set(fly * 0.3, fly * 0.5, fly * -0.35);
      renderer.render({ scene, camera });
    },
  };
}
