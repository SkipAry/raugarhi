const WHATSAPP = '919272303682';
document.querySelectorAll('[data-whatsapp]').forEach(link => {
  link.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(link.dataset.whatsapp)}`;
  link.target = '_blank'; link.rel = 'noopener';
});
const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('nav');
toggle.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open);
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false');
}));

// Escape closes the mobile navigation and restores its trigger focus.
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus();
  }
});
// Keep the fixed enquiry link clear of phone menus, media and booking controls.
const floatingContact = document.querySelector('.floating-contact');
if ('IntersectionObserver' in window) {
  const phone = window.matchMedia('(max-width: 740px)');
  const phoneSections = new Set(document.querySelectorAll('#menu, #reels, #gallery, #reserve, #visit'));
  const visibleSections = new Set();
  const updateContact = () => {
    floatingContact.hidden = [...visibleSections].some(section => !phoneSections.has(section) || phone.matches);
  };
  floatingContact.hidden = true;
  const contactObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => entry.isIntersecting ? visibleSections.add(entry.target) : visibleSections.delete(entry.target));
    updateContact();
  }, {threshold:0});
  [document.querySelector('.hero'), document.querySelector('footer'), ...phoneSections].forEach(section => contactObserver.observe(section));
  phone.addEventListener('change', updateContact);
}

const form = document.querySelector('#reservation-form');
const dateField = form.elements.date;
const localDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};
const timeField = form.elements.time;
function updateBookingLimits() {
  const now = new Date();
  dateField.min = localDate();
  timeField.min = dateField.value === localDate()
    ? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` : '';
}
[dateField, timeField].forEach(field => {
  field.addEventListener('input', () => { timeField.setCustomValidity(''); updateBookingLimits(); });
  field.addEventListener('focus', updateBookingLimits);
});
updateBookingLimits();
form.addEventListener('submit', event => {
  event.preventDefault(); updateBookingLimits();
  timeField.setCustomValidity('');
  if (dateField.value && timeField.value) {
    const requestedTime = new Date(`${dateField.value}T${timeField.value}`);
    if (requestedTime.getTime() <= Date.now()) {
      timeField.setCustomValidity('Please choose a date and time in the future.');
    }
  }
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const name = String(data.get('name')).trim();
  if (!name) { form.elements.name.setCustomValidity('Please enter your name.'); form.elements.name.reportValidity(); return; }
  const formattedDate = new Date(`${data.get('date')}T12:00:00`).toLocaleDateString('en-IN', {weekday:'long', day:'numeric', month:'long', year:'numeric'});
  const message = ['Namaskar! I’d like to request a table at Rau Garhi.', '', `Name: ${name}`, `Date: ${formattedDate}`, `Preferred time: ${data.get('time')}`, `Guests: ${data.get('guests')}`, `Occasion: ${data.get('occasion') || 'A meal together'}`, ...(String(data.get('note')).trim() ? [`Note: ${String(data.get('note')).trim()}`] : []), '', 'Please let me know availability and confirm my reservation. Thank you!'].join('\n');
  const link = document.createElement('a');
  link.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;
  link.target = '_blank'; link.rel = 'noopener'; link.click();
  document.querySelector('#form-status').textContent = 'Your WhatsApp request is ready. Tap send in WhatsApp; our team will reply to confirm availability.';
});
form.elements.name.addEventListener('input', () => form.elements.name.setCustomValidity(''));
// Only enable submission once the WhatsApp handler is attached.
form.querySelector('button[type="submit"]').disabled = false;
const video = document.querySelector('#hero-video');
const hero = video.closest('.hero');
const heroPoster = hero.querySelector('.hero-media img');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const portraitHero = window.matchMedia('(max-width: 767px) and (orientation: portrait)');
const saveData = Boolean(navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType)));
let heroInView = false;
let heroReady = false;

function syncHeroFilm() {
  const canPlay = heroReady && heroInView && !document.hidden && !reducedMotion.matches && !saveData;
  if (!canPlay) {
    if (!video.paused) video.pause();
    return;
  }
  if (!video.hasAttribute('src')) {
    video.src = portraitHero.matches ? video.dataset.portraitSrc : video.dataset.src;
  }
  // Explicitly restart at the end, including on WebKit.
  if (video.ended) video.currentTime = 0;
  if (video.paused) video.play().catch(() => { /* Keep the poster when autoplay is unavailable. */ });
}

video.addEventListener('playing', () => video.classList.add('is-playing'), {once:true});
video.addEventListener('ended', syncHeroFilm);
reducedMotion.addEventListener('change', syncHeroFilm);
document.addEventListener('visibilitychange', syncHeroFilm);
if ('IntersectionObserver' in window) {
  const heroObserver = new IntersectionObserver(([entry]) => {
    heroInView = entry.isIntersecting && entry.intersectionRatio >= .25;
    syncHeroFilm();
  }, {threshold:.25});
  heroObserver.observe(hero);
} else {
  function checkHeroVisibility() {
    const bounds = hero.getBoundingClientRect();
    heroInView = bounds.bottom > 0 && bounds.top < window.innerHeight;
    syncHeroFilm();
  }
  checkHeroVisibility();
  window.addEventListener('scroll', checkHeroVisibility, {passive:true});
}

// Give the hero image and headline a chance to paint before requesting video.
Promise.allSettled([heroPoster.decode(), document.fonts.ready]).then(() => {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    heroReady = true;
    syncHeroFilm();
  }));
});

document.querySelector('#year').textContent = new Date().getFullYear();
const menuTabs = [...document.querySelectorAll('[role="tab"]')];
function selectMenuTab(tab, moveFocus = false) {
  menuTabs.forEach(item => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
  });
  if (moveFocus) tab.focus();
}
menuTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectMenuTab(tab));
  tab.addEventListener('keydown', event => {
    const keys = { ArrowRight: (index + 1) % menuTabs.length, ArrowLeft: (index - 1 + menuTabs.length) % menuTabs.length, Home: 0, End: menuTabs.length - 1 };
    if (event.key in keys) { event.preventDefault(); selectMenuTab(menuTabs[keys[event.key]], true); }
  });
});
document.querySelector('.print-menu').addEventListener('click', () => window.print());
// Search the complete bilingual menu, retaining category navigation when cleared.
const menuSearch = document.querySelector('#menu-search');
const menuPanels = [...document.querySelectorAll('.menu-panel')];
const menuTabList = document.querySelector('.menu-tabs');
const menuResults = document.querySelector('#menu-results');
const menuEmpty = document.querySelector('#menu-empty');
menuSearch.addEventListener('input', () => {
  const query = menuSearch.value.trim().normalize('NFC').toLocaleLowerCase('en-IN');
  menuTabList.hidden = Boolean(query);
  let matches = 0;
  menuPanels.forEach(panel => {
    let panelMatches = 0;
    panel.querySelectorAll('.menu-subcategory').forEach(group => {
      let groupMatches = 0;
      group.querySelectorAll('.menu-dish').forEach(dish => {
        const found = !query || dish.textContent.normalize('NFC').toLocaleLowerCase('en-IN').includes(query);
        dish.hidden = !found;
        if (found) groupMatches++;
      });
      group.hidden = !groupMatches;
      panelMatches += groupMatches;
    });
    panel.hidden = !panelMatches;
    matches += panelMatches;
  });
  menuEmpty.hidden = matches > 0;
  menuResults.textContent = query ? `${matches} matching selections` : `${matches} menu selections`;
  if (!query) selectMenuTab(menuTabs.find(tab => tab.getAttribute('aria-selected') === 'true') || menuTabs[0]);
});
// Photo album: every supplied image can be inspected at full size.
const photoCards = [...document.querySelectorAll('[data-gallery-index]')];
const galleryGrid = document.querySelector('#gallery-photos');
const galleryToggle = document.querySelector('.gallery-toggle');
galleryGrid.dataset.expanded = 'false';
galleryToggle.hidden = false;
galleryToggle.addEventListener('click', () => {
  const expanded = galleryToggle.getAttribute('aria-expanded') !== 'true';
  galleryToggle.setAttribute('aria-expanded', String(expanded));
  galleryGrid.dataset.expanded = String(expanded);
  galleryToggle.textContent = expanded ? 'Show fewer photos' : `Show all ${photoCards.length} photos`;
  if (!expanded) galleryToggle.scrollIntoView({block:'nearest'});
});

const mapPreview = document.querySelector('.visit-map-preview');
mapPreview.hidden = false;
mapPreview.addEventListener('toggle', () => {
  if (!mapPreview.open) return;
  const map = mapPreview.querySelector('iframe');
  if (!map.hasAttribute('src')) map.src = map.dataset.src;
});

const photoDialog = document.querySelector('#photo-lightbox');
let currentPhoto = 0;
function showPhoto(index) {
  currentPhoto = (index + photoCards.length) % photoCards.length;
  const card = photoCards[currentPhoto];
  const image = photoDialog.querySelector('img');
  image.src = card.dataset.full;
  image.alt = card.querySelector('img').alt;
  photoDialog.querySelector('figcaption').textContent = card.dataset.caption;
  photoDialog.querySelector('.lightbox-count').textContent = `${currentPhoto + 1} / ${photoCards.length}`;
}
photoCards.forEach((card,index) => card.addEventListener('click', () => {showPhoto(index);photoDialog.showModal();}));
photoDialog.querySelector('.lightbox-close').addEventListener('click', () => photoDialog.close());
photoDialog.querySelector('.lightbox-prev').addEventListener('click', () => showPhoto(currentPhoto - 1));
photoDialog.querySelector('.lightbox-next').addEventListener('click', () => showPhoto(currentPhoto + 1));
photoDialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault(); showPhoto(currentPhoto + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
photoDialog.addEventListener('click', event => {if(event.target === photoDialog) {const rect=photoDialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)photoDialog.close();}});
// Progressive motion: content stays visible when observers are unavailable.
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const revealTargets = document.querySelectorAll('.photo-card,.welcome-copy,.section-intro,.history-heading,.history-image,.history-chapter,.wada-copy,.album-heading,.reservation-copy,#reservation-form,.visit-heading,.visit-links');
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
  }), {threshold:0.08,rootMargin:'0px 0px -30px 0px'});
  revealTargets.forEach(target => {target.classList.add('reveal');observer.observe(target);});
  document.documentElement.classList.add('js-motion');
}
const progress = document.createElement('div');
progress.className = 'scroll-progress';progress.setAttribute('aria-hidden','true');document.body.append(progress);
let progressQueued = false;
function updateProgress() {
  const range = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${range > 0 ? Math.min(1,window.scrollY / range) : 0})`;
  progressQueued = false;
}
window.addEventListener('scroll', () => {if(!progressQueued){progressQueued=true;window.requestAnimationFrame(updateProgress);}}, {passive:true});
window.addEventListener('resize', updateProgress);
updateProgress();

// Reels use native scrolling and controls; only the chosen film loads and plays.
const reelVideos = [...document.querySelectorAll('.reel-video')];
function loadReelPoster(reel) {
  reel.poster = reel.dataset.poster;
}
if ('IntersectionObserver' in window) {
  const posterObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    loadReelPoster(entry.target);
    posterObserver.unobserve(entry.target);
  }), {rootMargin:'240px 0px'});
  reelVideos.forEach(reel => posterObserver.observe(reel));
} else {
  reelVideos.forEach(loadReelPoster);
}

reelVideos.forEach(video => video.addEventListener('play', () => {
  reelVideos.forEach(other => {if (other !== video) other.pause();});
}));
if ('IntersectionObserver' in window) {
  const reelObserver = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.intersectionRatio < .25) entry.target.pause();
  }), {threshold:[0,.25]});
  reelVideos.forEach(video => reelObserver.observe(video));
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) reelVideos.forEach(video => video.pause());
});
