import { activeTheme, themes } from "./sphere-themes.mjs?v=4";

if (new URLSearchParams(location.search).get('theme') === 'dark') document.documentElement.classList.remove('light-preview');

const sphere = document.querySelector('#orbit-sphere');
const theme = themes[activeTheme] ?? themes.base;
const banner = sphere.closest('.brand-banner');
for (const [property,value] of Object.entries(theme.palette)) banner.style.setProperty(property,value);
sphere.querySelector('img').src = theme.fallback;
let draw;
let yaw = -.52;
let pitch = .08;
let pointer;
async function loadSphere() {
  try {
    const renderer = theme.model ? await import('./sphere-model.mjs') : await import('./orbit-sphere.mjs?v=6');
    draw = await renderer.mountSphere(sphere, theme);
    draw(yaw, pitch);
    if (sphere.dataset.renderer) sphere.querySelector('img').hidden = true;
  } catch {
    // The static image remains available if the optional renderer fails.
  }
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    loadSphere();
  });
  observer.observe(sphere);
} else {
  loadSphere();
}

sphere.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !draw) return;
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch, dragging: false };
});
sphere.addEventListener('pointermove', event => {
  if (pointer?.id !== event.pointerId) return;
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  if (!pointer.dragging) {
    if (Math.hypot(dx, dy) < 6 || (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx))) return;
    sphere.setPointerCapture(event.pointerId);
    pointer.dragging = true;
  }
  const sensitivity = .014;
  yaw = pointer.yaw + dx * sensitivity;
  pitch = Math.max(-1.25, Math.min(1.25, pointer.pitch + dy * sensitivity));
  draw(yaw, pitch);
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  sphere.addEventListener(name, event => {
    if (pointer?.id === event.pointerId) pointer = undefined;
  });
}
sphere.addEventListener('pointerleave', () => {
  if (!pointer?.dragging) pointer = undefined;
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // Online navigation does not depend on offline registration.
  });
}
