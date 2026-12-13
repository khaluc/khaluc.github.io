const whale = document.querySelector('.blue-whale');
const pup = document.querySelector('.bowl-pup');
const face = pup.querySelector('.pup-face');
const turn = pup.querySelector('.pup-head');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
let gazeX = 0, gazeY = 0, goalX = 0, goalY = 0;
let frame = 0, lastTime = 0, hopTimer;

function look(time) {
  // Apply the same damping at 60 Hz and 120 Hz.
  const elapsed = lastTime ? Math.min(time - lastTime, 80) : 16;
  lastTime = time;
  const blend = 1 - Math.exp(-elapsed / 85);
  gazeX += (goalX - gazeX) * blend;
  gazeY += (goalY - gazeY) * blend;
  const settled = Math.abs(goalX - gazeX) + Math.abs(goalY - gazeY) < .003;
  if (settled) {
    gazeX = goalX;
    gazeY = goalY;
  }
  face.setAttribute('transform', `translate(${9 * gazeX} ${5 * gazeY})`);
  turn.setAttribute('transform', `rotate(${2.3 * gazeX + gazeY} 114 113)`);
  frame = settled ? 0 : requestAnimationFrame(look);
  if (settled) lastTime = 0;
}

function aim(x, y) {
  if (!motion.matches || document.hidden) return;
  goalX = x;
  goalY = y;
  if (!frame) frame = requestAnimationFrame(look);
}

window.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return;
  // Map the whole viewport into the face's range, including distant pointers.
  const x = Math.max(-1, Math.min(1, 2 * event.clientX / innerWidth - 1));
  const y = Math.max(-1, Math.min(1, 2 * event.clientY / innerHeight - 1));
  aim(x,y);
}, {passive:true});
document.documentElement.addEventListener('pointerleave', () => aim(0, 0));
window.addEventListener('blur', () => aim(0, 0));

function scheduleHop() {
  clearTimeout(hopTimer);
  whale.classList.remove('hopping');
  if (!motion.matches || document.hidden) return;
  hopTimer = setTimeout(() => {
    whale.classList.add('hopping');
    // Re-arm independently of CSS events, including interrupted animations.
    hopTimer = setTimeout(scheduleHop, 1400);
  }, 5000 + Math.random() * 10000);
}

function resetMotion() {
  cancelAnimationFrame(frame);
  frame = lastTime = gazeX = gazeY = goalX = goalY = 0;
  face.removeAttribute('transform');
  turn.removeAttribute('transform');
  scheduleHop();
}
document.addEventListener('visibilitychange', resetMotion);
motion.addEventListener('change', resetMotion);
scheduleHop();
const themeSwitch = document.querySelector('.theme-switch');
function applyTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  themeSwitch.setAttribute('aria-pressed', String(dark));
  themeSwitch.textContent = document.documentElement.lang === 'en' ? (dark ? 'Light' : 'Dark') : (dark ? 'Nền sáng' : 'Nền tối');
}
applyTheme(document.documentElement.classList.contains('dark'));
themeSwitch.addEventListener('click', () => {
  const dark = !document.documentElement.classList.contains('dark');
  applyTheme(dark);
  try { localStorage.setItem('blue-theme', dark ? 'dark' : 'light'); } catch {}
});
const navLinks = [...document.querySelectorAll('header nav a')];
const readingPane = document.querySelector('main');
const languageLink = document.querySelector('.tools a[hreflang]');
const languagePage = languageLink.href;
function markSection() {
  const top = document.querySelector('header').getBoundingClientRect().bottom + 45;
  let active = navLinks[0];
  for (const link of navLinks) {
    if (document.getElementById(link.hash.slice(1)).getBoundingClientRect().top <= top) active = link;
  }
  for (const link of navLinks) {
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  languageLink.href = languagePage + (location.hash || active.hash);
}
readingPane.addEventListener('scroll', markSection, {passive:true});
window.addEventListener('scroll', markSection, {passive:true});
window.addEventListener('hashchange', markSection);
window.addEventListener('resize', markSection);
markSection();

const viewer = document.querySelector('.figure-viewer');
const largeImage = viewer.querySelector('img');
const zoom = viewer.querySelector('.zoom');
const english = document.documentElement.lang === 'en';
function setZoom(on) {
  largeImage.classList.toggle('enlarged', on);
  zoom.setAttribute('aria-pressed', String(on));
  zoom.textContent = english ? (on ? 'Fit to width' : 'Zoom in') : (on ? 'Vừa khung' : 'Phóng to');
}
const flowSelect = viewer.querySelector('select');
flowSelect.addEventListener('change', () => {
  const diagramUrl = new URL(largeImage.src);
  diagramUrl.hash = flowSelect.value;
  largeImage.src = diagramUrl.href;
});
document.querySelectorAll('.diagram').forEach(link => link.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
  event.preventDefault();
  largeImage.src = link.href;
  flowSelect.length = 1;
  flowSelect.hidden = !link.dataset.flows;
  for (const [code, label] of Object.entries(JSON.parse(link.dataset.flows || '{}'))) {
    flowSelect.add(new Option(code + ' · ' + label, 'flow-' + code));
  }
  flowSelect.value = '';
  largeImage.alt = link.closest('figure').querySelector('img').alt;
  viewer.querySelector('strong').textContent = link.dataset.project || link.closest('article').querySelector('h3').textContent;
  setZoom(false);
  viewer.showModal();
  viewer.querySelector('.close').focus();
}));
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
zoom.addEventListener('click', () => setZoom(!largeImage.classList.contains('enlarged')));
