import gsap from 'gsap';
import { Renderer, Program, Mesh, Triangle, Texture } from 'ogl';

const vertex = /* glsl */ `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

const fragment = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uVideo, uTrail;
uniform vec2 uSize, uVideoSize, uFocus;
uniform float uCard, uCell, uDpr, uReady, uReveal;
out vec4 outColor;

const vec3 COBALT = vec3(0.184, 0.294, 1.0);
const vec3 DOT = vec3(0.302, 0.4, 1.0);
const vec3 INK = vec3(0.106, 0.071, 0.188);
const vec3 TOMATO = vec3(1.0, 0.353, 0.212);
const vec3 MARIGOLD = vec3(1.0, 0.722, 0.0);
const vec3 MINT = vec3(0.561, 0.839, 0.706);
const vec3 PAPER = vec3(0.98, 0.965, 1.0);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// A cell with a small plus sign in it
vec3 plus(vec2 f, vec3 back, vec3 front) {
  vec2 d = abs(f - 0.5);
  return min(d.x, d.y) < 0.08 && max(d.x, d.y) < 0.32 ? front : back;
}

void main() {
  vec2 px = gl_FragCoord.xy / uDpr;
  vec2 cell = floor(px / uCell);
  vec2 f = fract(px / uCell);
  vec2 center = (cell + 0.5) * uCell;
  float h = hash(cell);

  // Cells switch on from the bottom up, in a ragged line
  if (mix(center.y / uSize.y, hash(cell + 9.0), 0.5) > uReveal) { outColor = vec4(0.0); return; }

  vec3 color = max(abs(f.x - 0.5), abs(f.y - 0.5)) < 0.14 ? DOT : COBALT;

  // Read the video once per cell. It covers the space above the card, like
  // object-fit: cover, and carries on behind the card
  vec2 space = vec2(uSize.x, max(uSize.y - uCard, uSize.y * 0.3));
  float scale = max(space.x / uVideoSize.x, space.y / uVideoSize.y);
  vec2 shown = space / (uVideoSize * scale);
  vec2 corner = clamp(uFocus - shown * 0.5, vec2(0.0), max(1.0 - shown, 0.0));
  float energy = texture(uTrail, center / uSize).r;
  vec2 uv = corner + (center - vec2(0.0, uSize.y - space.y)) / space * shown + (h - 0.5) * energy * 0.12;
  float light = texture(uVideo, uv).r * uReady * step(0.0, uv.y) + (h - 0.5) * 0.05;

  // Brightness picks the ink. Below 0.2 counts as background
  if (light > 0.8) color = PAPER;
  else if (light > 0.56) color = MARIGOLD;
  else if (light > 0.36) color = TOMATO;
  else if (light > 0.2) color = plus(f, INK, MINT);

  if (energy > 0.25 + h * 0.6) color = plus(f, MINT, PAPER);
  outColor = vec4(color, 1.0);
}`;

export function initFooter(footer) {
  const canvas = footer.querySelector('canvas');
  const toggle = footer.querySelector('.toggle');
  const panel = footer.querySelector('.panel');
  let renderer;
  try {
    renderer = new Renderer({ canvas, alpha: true, premultipliedAlpha: true, depth: false, dpr: Math.min(devicePixelRatio, 2) });
  } catch { toggle.remove(); return; } // without WebGL the plain blue footer stays
  footer.classList.add('has-pixels');

  const { gl } = renderer;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto' });

  const linear = { generateMipmaps: false, minFilter: gl.LINEAR, magFilter: gl.LINEAR };
  const videoMap = new Texture(gl, linear);
  // The mouse trail, one byte per cell of a coarse grid
  const cols = 64, rows = 36;
  const trail = new Float32Array(cols * rows);
  const bytes = new Uint8Array(cols * rows * 4);
  const trailMap = new Texture(gl, { ...linear, image: bytes, width: cols, height: rows, flipY: false });

  const uniforms = {
    uVideo: { value: videoMap }, uTrail: { value: trailMap },
    uSize: { value: [1, 1] }, uVideoSize: { value: [16, 9] },
    uFocus: { value: [0.5, 0.6] }, // the part of the video to keep in view
    uCard: { value: 0 }, uCell: { value: 10 }, uDpr: { value: renderer.dpr }, uReady: { value: 0 }, uReveal: { value: 0 },
  };
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program: new Program(gl, { vertex, fragment, uniforms, depthTest: false }) });

  let lit = false, copied = -1;
  function frame(time, delta) {
    const box = footer.getBoundingClientRect();
    uniforms.uReveal.value = reduced.matches ? 1 : gsap.utils.clamp(0, 1, (innerHeight - box.top) / (box.height * 0.9)) * 1.02;
    // shortcut: copies at most 30 pictures a second, raise it for a video with more
    const picture = Math.floor(video.currentTime * 30);
    if (video.readyState >= 2 && picture !== copied) {
      copied = picture;
      videoMap.image = video;
      videoMap.needsUpdate = true;
      uniforms.uVideoSize.value = [video.videoWidth, video.videoHeight];
      uniforms.uReady.value = 1;
    }
    if (lit) {
      const fade = Math.exp(-delta / 450);
      lit = false;
      for (let i = 0; i < trail.length; i++) {
        trail[i] *= fade;
        if (trail[i] > 0.01) lit = true;
        bytes[i * 4] = trail[i] * 255;
      }
      trailMap.needsUpdate = true;
    }
    renderer.render({ scene: mesh });
  }

  footer.addEventListener('pointermove', (e) => {
    if (reduced.matches) return;
    const box = footer.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * cols, y = (1 - (e.clientY - box.top) / box.height) * rows;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const near = 1 - Math.hypot(col + 0.5 - x, row + 0.5 - y) / 3.2;
        if (near > 0) trail[row * cols + col] = Math.min(1, trail[row * cols + col] + near * 0.6);
      }
    }
    lit = true;
  }, { passive: true });

  const resize = new ResizeObserver(() => {
    const w = footer.clientWidth, h = footer.clientHeight;
    renderer.setSize(w, h);
    uniforms.uSize.value = [w, h];
    uniforms.uCell.value = w < 768 ? 6 : 10;
    uniforms.uFocus.value[0] = w >= 768 ? 0.5 : 0.64;
    // Phones have the card below the bird, wider screens beside it
    uniforms.uCard.value = w >= 768 ? 0 : panel.offsetHeight + parseFloat(getComputedStyle(footer).paddingBottom);
  });
  resize.observe(footer);
  resize.observe(panel);

  let paused = reduced.matches;
  let visible = false;
  const sync = () => {
    toggle.textContent = paused ? 'Play video' : 'Pause video';
    if (visible && !paused) video.play().catch((error) => {
      // Only a browser that blocks autoplay counts; loading interrupts play() too
      if (error.name === 'NotAllowedError') { paused = true; sync(); }
    });
    else video.pause();
  };
  toggle.addEventListener('click', () => { paused = !paused; sync(); });
  sync();

  // Load the video shortly before it is needed, and only draw while on screen
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    video.src = footer.dataset.video;
    sync();
  }, { rootMargin: '150% 0px' }).observe(footer);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    gsap.ticker[visible ? 'add' : 'remove'](frame);
    sync();
  }).observe(footer);
}
