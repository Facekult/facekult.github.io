const categories = {
  face: [
    ['Массаж лица', '30 минут', '2 000 ₽'],
    ['Массаж лица', '1 час', '2 500 ₽'],
    ['Массаж лица', '1,5 часа', '3 500 ₽'],
  ],
  body: [
    ['Массаж тела', '1 час', '3 000 ₽'],
    ['Массаж тела', '1,5 часа', '5 000 ₽'],
    ['Коррекция фигуры', '1 час', '3 500 ₽'],
  ],
  complex: [
    ['Массаж лица и тела', '2 часа', '5 000 ₽'],
    ['Массаж лица и тела полностью', '2,5 часа', '6 500 ₽'],
    ['Лицо + STYX обёртывание', '2 часа', '6 000 ₽'],
  ],
};
const openers = document.querySelectorAll('[data-open]');
function setPanel(panel, isOpen) {
  const opener = document.querySelector(`[aria-controls="${panel.id}"]`);
  panel.classList.toggle('is-open', isOpen);
  panel.closest('.banner').classList.toggle('panel-open', isOpen);
  panel.setAttribute('aria-hidden', String(!isOpen));
  panel.inert = !isOpen;
  opener.setAttribute('aria-expanded', String(isOpen));
}
openers.forEach(button => button.addEventListener('click', () => {
  const panel = document.getElementById(button.dataset.open);
  setPanel(panel, true);
  panel.querySelector('[data-close]').focus({ preventScroll: true });
}));
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => {
  const panel = button.closest('.overlay');
  const opener = document.querySelector(`[aria-controls="${panel.id}"]`);
  setPanel(panel, false);
  opener.focus({ preventScroll: true });
}));
const categoryButtons = document.querySelectorAll('[data-category]');
categoryButtons.forEach(button => button.addEventListener('click', () => {
  const details = document.getElementById('service-detail');
  const items = document.getElementById('service-items');
  const panel = document.getElementById('procedures-panel');
  const isSelected = button.getAttribute('aria-pressed') === 'true';
  categoryButtons.forEach(item => item.setAttribute('aria-pressed', String(!isSelected && item === button)));
  if (isSelected) {
    details.setAttribute('aria-hidden', 'true');
    panel.classList.remove('has-selection');
    return;
  }
  items.replaceChildren();
  categories[button.dataset.category].forEach(([name, time, price]) => {
    const row = document.createElement('a'); row.className = 'service-row'; row.href = 'https://t.me/faceskul_bot';
    const label = document.createElement('span'); label.textContent = name;
    const duration = document.createElement('small'); duration.textContent = time; label.append(duration);
    const cost = document.createElement('b'); cost.textContent = price;
    row.append(label, cost); items.append(row);
  });
  details.setAttribute('aria-hidden', 'false');
  panel.classList.add('has-selection');
}));

const photos = ['01-cabinet.webp', ...Array.from({ length: 18 }, (_, i) => `${String(i + 2).padStart(2, '0')}.webp`)].filter(photo => !['04.webp','09.webp','11.webp','13.webp','15.webp'].includes(photo));
const grid = document.getElementById('gallery-grid');
const previous = document.getElementById('previous');
const next = document.getElementById('next');
const galleryCount = document.getElementById('gallery-page');
const lightbox = document.getElementById('lightbox');
const track = document.getElementById('lightbox-track');
const photoCount = document.getElementById('lightbox-count');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let galleryGoal = 0;
let galleryAnimating = false;
let galleryStopTimer = null;
let currentPhoto = 0;
let photoVersion = 0;
let photoAnimating = false;
let photoQueue = [];
let closingTimer = null;
function photoDescription(index) {
  return index === 0 ? 'Массажный кабинет' : `Фотография работы ${index}`;
}
function galleryStep() {
  const card = grid.querySelector('button');
  if (!card) return 0;
  return card.getBoundingClientRect().width + (parseFloat(getComputedStyle(grid).columnGap) || 0);
}
function updateGalleryControls() {
  const step = galleryStep();
  if (!step || !grid.clientWidth) return;
  const maxScroll = Math.max(0, grid.scrollWidth - grid.clientWidth);
  const visible = Math.max(1, Math.round((grid.clientWidth + (parseFloat(getComputedStyle(grid).columnGap) || 0)) / step));
  const first = Math.max(0, Math.min(photos.length - 1, Math.round(grid.scrollLeft / step)));
  galleryCount.textContent = `${first + 1}–${Math.min(first + visible, photos.length)} / ${photos.length}`;
  previous.disabled = grid.scrollLeft <= 1 && (!galleryAnimating || galleryGoal <= 1);
  next.disabled = grid.scrollLeft >= maxScroll - 1 && (!galleryAnimating || galleryGoal >= maxScroll - 1);
}
function moveGallery(direction) {
  const step = galleryStep();
  if (!step) return;
  if (!galleryAnimating) galleryGoal = grid.scrollLeft;
  const maxScroll = Math.max(0, grid.scrollWidth - grid.clientWidth);
  galleryGoal = Math.min(maxScroll, Math.max(0, (Math.round(galleryGoal / step) + direction) * step));
  galleryAnimating = true;
  grid.scrollTo({ left: galleryGoal, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  clearTimeout(galleryStopTimer);
  galleryStopTimer = setTimeout(() => { galleryAnimating = false; galleryGoal = grid.scrollLeft; updateGalleryControls(); }, 900);
  updateGalleryControls();
}
function showThumbnail(index) {
  const card = grid.querySelector(`[data-photo-index="${index}"]`);
  if (!card) return;
  const container = grid.getBoundingClientRect();
  const rect = card.getBoundingClientRect();
  let destination = grid.scrollLeft;
  if (rect.left < container.left) destination += rect.left - container.left;
  if (rect.right > container.right) destination += rect.right - container.right;
  grid.scrollTo({ left: destination, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  card.focus({ preventScroll: true });
}
function createPhotoSlide(index) {
  const slide = document.createElement('div'); slide.className = 'lightbox-slide';
  const image = document.createElement('img'); image.className = 'lightbox-photo';
  image.src = `assets/gallery/${photos[index]}`; image.alt = photoDescription(index);
  slide.append(image); return slide;
}
function setPhotoCount() { photoCount.textContent = `${currentPhoto + 1} / ${photos.length}`; }
function openLightbox(index) {
  if (closingTimer) return;
  photoVersion++;
  photoQueue = [];
  photoAnimating = false;
  currentPhoto = index;
  track.style.transition = 'none';
  track.style.transform = 'translateX(0)';
  track.replaceChildren(createPhotoSlide(index));
  setPhotoCount();
  lightbox.showModal();
  requestAnimationFrame(() => requestAnimationFrame(() => lightbox.classList.add('is-visible')));
}
async function advancePhotoQueue() {
  if (photoAnimating || !photoQueue.length || !lightbox.open || closingTimer) return;
  photoAnimating = true;
  const direction = photoQueue.shift();
  const version = photoVersion;
  const nextIndex = (currentPhoto + direction + photos.length) % photos.length;
  const incoming = createPhotoSlide(nextIndex);
  const incomingImage = incoming.querySelector('img');
  try { await incomingImage.decode(); } catch (_) { /* Browser will display any image load error normally. */ }
  if (version !== photoVersion || !lightbox.open || closingTimer) { photoAnimating = false; return; }
  const outgoing = track.firstElementChild;
  currentPhoto = nextIndex;
  setPhotoCount();
  if (reducedMotion.matches || !outgoing) {
    track.style.transition = 'none'; track.style.transform = 'translateX(0)';
    track.replaceChildren(incoming);
    photoAnimating = false; advancePhotoQueue(); return;
  }
  track.style.transition = 'none';
  track.replaceChildren(...(direction > 0 ? [outgoing, incoming] : [incoming, outgoing]));
  track.style.transform = direction > 0 ? 'translateX(0)' : 'translateX(-100%)';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (version !== photoVersion || !lightbox.open || closingTimer) { photoAnimating = false; return; }
    let finished = false;
    const finish = event => {
      if (event && (event.target !== track || event.propertyName !== 'transform')) return;
      if (finished) return;
      finished = true;
      track.removeEventListener('transitionend', finish);
      if (version !== photoVersion) return;
      track.style.transition = 'none';
      track.style.transform = 'translateX(0)';
      track.replaceChildren(incoming);
      photoAnimating = false;
      advancePhotoQueue();
    };
    track.addEventListener('transitionend', finish);
    track.style.transition = 'transform .58s cubic-bezier(.22,1,.36,1)';
    track.style.transform = direction > 0 ? 'translateX(-100%)' : 'translateX(0)';
    setTimeout(finish, 750);
  }));
}
function movePhoto(direction) {
  if (!lightbox.open || closingTimer) return;
  photoQueue.push(direction);
  advancePhotoQueue();
}
function closeLightbox() {
  if (!lightbox.open || closingTimer) return;
  photoVersion++;
  photoQueue = [];
  photoAnimating = false;
  lightbox.classList.remove('is-visible');
  closingTimer = setTimeout(() => {
    lightbox.close();
    closingTimer = null;
    showThumbnail(currentPhoto);
  }, reducedMotion.matches ? 0 : 650);
}
function renderGallery() {
  grid.replaceChildren();
  photos.forEach((photo, photoIndex) => {
    const button = document.createElement('button'); const image = document.createElement('img');
    button.type = 'button'; button.dataset.photoIndex = String(photoIndex);
    image.src = `assets/gallery/${photo}`; image.alt = photoDescription(photoIndex); image.loading = 'lazy';
    button.setAttribute('aria-label', `Открыть: ${image.alt}`); button.append(image);
    button.addEventListener('click', () => openLightbox(photoIndex)); grid.append(button);
  });
  requestAnimationFrame(updateGalleryControls);
}
grid.addEventListener('scroll', () => {
  updateGalleryControls();
  clearTimeout(galleryStopTimer);
  galleryStopTimer = setTimeout(() => { galleryAnimating = false; galleryGoal = grid.scrollLeft; updateGalleryControls(); }, 150);
}, { passive: true });
window.addEventListener('resize', updateGalleryControls);
document.querySelector('[data-open="photos-panel"]').addEventListener('click', () => requestAnimationFrame(updateGalleryControls));
previous.addEventListener('click', () => moveGallery(-1));
next.addEventListener('click', () => moveGallery(1));
document.getElementById('lightbox-prev').addEventListener('click', () => movePhoto(-1));
document.getElementById('lightbox-next').addEventListener('click', () => movePhoto(1));
document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
lightbox.addEventListener('cancel', event => { event.preventDefault(); closeLightbox(); });
lightbox.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', event => {
  if (lightbox.open) {
    if (event.key === 'ArrowLeft') { event.preventDefault(); movePhoto(-1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); movePhoto(1); }
    return;
  }
  if (event.key !== 'Escape') return;
  const activePanel = document.activeElement.closest('.overlay');
  if (activePanel && activePanel.classList.contains('is-open')) {
    setPanel(activePanel, false);
    document.querySelector(`[aria-controls="${activePanel.id}"]`).focus({ preventScroll: true });
  }
});
renderGallery();
