// Signal JS is active so CSS can enable scroll-reveal hiding (else content always shows)
document.documentElement.classList.add('js');

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

// ── Navbar: surface once scrolled, hide on scroll down, show on scroll up ──
const navbar = document.querySelector('.navbar');
let lastY = window.scrollY;
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  navbar?.classList.toggle('scrolled', y > 40);
  const locked = document.body.classList.contains('nav-open') || navbar?.contains(document.activeElement);
  navbar?.classList.toggle('hide', y > lastY && y > 200 && !locked);
  lastY = y;
}, { passive: true });

// ── Mobile drawer ──
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');
function setDrawer(open) {
  navLinks?.classList.toggle('open', open);
  document.body.classList.toggle('nav-open', open);
  hamburger?.setAttribute('aria-expanded', String(open));
}
hamburger?.addEventListener('click', () => setDrawer(hamburger.getAttribute('aria-expanded') !== 'true'));
navLinks?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setDrawer(false)));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && hamburger?.getAttribute('aria-expanded') === 'true') { setDrawer(false); hamburger.focus(); }
});
document.addEventListener('click', e => {
  if (hamburger?.getAttribute('aria-expanded') === 'true' &&
      !navLinks?.contains(e.target) && !hamburger?.contains(e.target)) {
    setDrawer(false);
  }
});

// ── Active nav link ──
const normPath = p => p.replace(/(.)\/$/, '$1').replace(/\.html$/, '');
const page = normPath(window.location.pathname);
document.querySelectorAll('.nav-links a, .footer-links a').forEach(a => {
  if (normPath(a.getAttribute('href')) === page) a.classList.add('active');
});

// ── Scroll reveal (stagger within each parent group) ──
const revealEls = document.querySelectorAll('.reveal, .reveal-left, .reveal-scale, .wipe, .wire-steps');
if ('IntersectionObserver' in window) {
  const wipeParents = new Map();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        if (wipeParents.has(e.target)) {
          wipeParents.get(e.target).forEach(w => w.classList.add('visible'));
        } else {
          e.target.classList.add('visible');
        }
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  const seen = new Map();
  revealEls.forEach(el => {
    if (el.classList.contains('wipe')) {
      const parent = el.parentElement;
      const n = seen.get(parent) || 0;
      seen.set(parent, n + 1);
      el.style.setProperty('--rd', `${Math.min(n, 4) * 50}ms`);
      if (!wipeParents.has(parent)) { wipeParents.set(parent, []); observer.observe(parent); }
      wipeParents.get(parent).push(el);
    } else {
      const n = seen.get(el.parentElement) || 0;
      seen.set(el.parentElement, n + 1);
      el.style.setProperty('--rd', `${Math.min(n, 5) * 100}ms`);
      observer.observe(el);
    }
  });
} else {
  revealEls.forEach(el => el.classList.add('visible'));
}

// ── Open-now chip (Mon–Sat 9:00–19:00 IST, the hours stated on the site) ──
const chip = document.getElementById('openChip');
if (chip) {
  const ist = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const open = ist.getDay() !== 0 && ist.getHours() >= 9 && ist.getHours() < 19;
  chip.classList.toggle('is-open', open);
  chip.querySelector('.oc-text').textContent = open ? 'Open now · Call or WhatsApp' : 'Closed · We reply from 9 AM';
}

// ── Magnetic CTA circle ──
const cta = document.querySelector('.cta-circle');
if (cta && finePointer && !reduceMotion) {
  cta.addEventListener('pointermove', e => {
    const r = cta.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    const dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    cta.style.setProperty('--mx', `${dx * 6}px`);
    cta.style.setProperty('--my', `${dy * 6}px`);
  });
  cta.addEventListener('pointerleave', () => { cta.style.setProperty('--mx', '0px'); cta.style.setProperty('--my', '0px'); });
}

// ── Category filter tabs ──
document.querySelectorAll('.filter-tab').forEach(tab => tab.addEventListener('click', () => {
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.toggle('active', t === tab));
  document.querySelectorAll('.product-card, .rack').forEach(c => c.classList.toggle('hidden', tab.dataset.filter !== 'all' && c.dataset.group !== tab.dataset.filter));
}));

// ── Contact form (Web3Forms; set the access key in contact.html) ──
const WA_NUMBER = '917200523519';
const form = document.getElementById('inquiryForm');
const statusEl = document.getElementById('formStatus');
const successEl = document.getElementById('formSuccess');

function waLink(data) {
  const lines = ['Hi Esan Electrical, I would like wholesale rates.',
    data.get('message') && `Requirement: ${data.get('message')}`,
    data.get('city') && `Town/City: ${data.get('city')}`,
    data.get('name') && `Name: ${data.get('name')}`,
    data.get('email') && `Email: ${data.get('email')}`].filter(Boolean);
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

// Inline validation: show a message only after the user leaves a field
const MESSAGES = { name: 'Please enter your name.', phone: 'Please enter a phone number we can call.', email: 'Please enter a valid email address.' };
function checkField(el) {
  el.parentElement.querySelector('.field-error')?.remove();
  el.removeAttribute('aria-invalid');
  if (el.checkValidity()) return;
  const msg = Object.assign(document.createElement('span'), { className: 'field-error', textContent: MESSAGES[el.name] || 'This field needs attention.', id: `${el.id}-err` });
  el.parentElement.appendChild(msg);
  el.setAttribute('aria-invalid', 'true');
  el.setAttribute('aria-describedby', msg.id);
}
form?.querySelectorAll('[required], [name="email"]').forEach(el => {
  el.addEventListener('blur', () => checkField(el));
  el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) checkField(el); });
});

// ── Quote photo: Turnstile loads only once a photo is picked; the photo is shrunk in the browser,
//    uploaded to /api/upload (private R2), and only its link goes to Web3Forms with the enquiry. ──
// Two pickers: "Take photo" (capture=environment opens the camera; hidden on mouse devices) and "Choose from gallery".
const photoInputs = [...document.querySelectorAll('.photo-input')];
const photoChosen = document.getElementById('photoChosen');
const photoMsg = document.getElementById('photoMsg');
const tsBox = document.getElementById('tsBox');
let chosenPhoto = null, tsId = null, tsRequested = false;
function setPhoto(file, from) {
  chosenPhoto = file;
  photoInputs.forEach(i => { if (i !== from) i.value = ''; });
  photoChosen.hidden = !file;
  if (file) photoMsg.hidden = true;
  if (file) photoChosen.querySelector('span').textContent = `Photo attached: ${file.name}`;
}
function loadTurnstile() {
  if (tsRequested) return;
  tsRequested = true;
  tsBox.hidden = false;
  window.onTurnstileLoad = () => { tsId = window.turnstile.render(tsBox, { sitekey: form.dataset.tsSitekey, action: 'contact' }); };
  document.head.appendChild(Object.assign(document.createElement('script'),
    { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad', async: true }));
}
photoInputs.forEach(input => input.addEventListener('change', () => {
  if (!input.files.length) return;
  setPhoto(input.files[0], input);
  loadTurnstile();
}));
document.getElementById('photoRemove')?.addEventListener('click', () => setPhoto(null, null));

// In-page camera. Browsers increasingly ignore <input capture> (Chrome/Edge on Android 14+ open the photo picker),
// so "Take photo" opens the camera itself with getUserMedia. Without that API (or HTTPS) it falls back to the
// capture file input; if the camera is blocked or missing it explains how to carry on.
const camBtn = document.getElementById('photoCamBtn');
const camModal = document.getElementById('camModal');
if (camBtn && camModal) {
  const camVideo = document.getElementById('camVideo');
  let camStream = null;
  const camNote = msg => { photoMsg.textContent = msg; photoMsg.hidden = false; };
  const stopCam = () => {
    camStream?.getTracks().forEach(t => t.stop());
    camStream = null;
    camVideo.srcObject = null;
    camModal.hidden = true;
    document.body.style.overflow = '';
    camBtn.focus();
  };
  camBtn.addEventListener('click', async () => {
    photoMsg.hidden = true;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) return document.getElementById('f-photo-cam').click();
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    } catch (err) {
      return camNote(err.name === 'NotAllowedError'
        ? 'Camera access is blocked. Allow it in your browser settings, or use "Choose from gallery".'
        : 'Could not open the camera. Please use "Choose from gallery".');
    }
    camVideo.srcObject = camStream;
    camModal.hidden = false;
    document.body.style.overflow = 'hidden';
    try { await camVideo.play(); } catch { /* autoplay is allowed for a muted, user-started stream */ }
    document.getElementById('camShot').focus();
  });
  document.getElementById('camShot').addEventListener('click', () => {
    if (!camVideo.videoWidth) return;
    const c = Object.assign(document.createElement('canvas'), { width: camVideo.videoWidth, height: camVideo.videoHeight });
    c.getContext('2d').drawImage(camVideo, 0, 0);
    c.toBlob(blob => {
      stopCam();
      if (!blob) return camNote('Could not capture the photo. Please try again.');
      setPhoto(new File([blob], `quote-photo-${Date.now()}.jpg`, { type: 'image/jpeg' }), null);
      loadTurnstile();
    }, 'image/jpeg', 0.9);
  });
  document.getElementById('camCancel').addEventListener('click', stopCam);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !camModal.hidden) stopCam(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && !camModal.hidden) stopCam(); });
}

async function shrinkPhoto(file) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return (await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82))) || file;
  } catch { return file; } // browser can't decode it: send the original and let the server decide
}

async function uploadPhoto(file) {
  const body = new FormData();
  const img = await shrinkPhoto(file);
  body.append('photo', img, img === file ? file.name : 'quote.jpg');
  body.append('cf-turnstile-response', window.turnstile.getResponse(tsId));
  try {
    const res = await fetch('/api/upload', { method: 'POST', body });
    if (!res.ok) throw new Error('upload failed');
    return (await res.json()).url;
  } finally {
    window.turnstile.reset(tsId); // tokens are single-use
  }
}

form?.addEventListener('submit', async e => {
  e.preventDefault();
  const required = [...form.querySelectorAll('[required], [name="email"]')];
  required.forEach(checkField);
  const bad = required.find(el => !el.checkValidity());
  if (bad) { bad.closest('details')?.setAttribute('open', ''); bad.focus(); return; }
  const photo = chosenPhoto;
  if (photo && !(tsId !== null && window.turnstile.getResponse(tsId))) {
    statusEl.textContent = 'One moment: please finish the security check under the photo, then send again.';
    return;
  }
  statusEl.textContent = '';
  const data = new FormData(form);
  data.delete('cf-turnstile-response');
  const btn = form.querySelector('.btn-submit');
  const label = btn.querySelector('.bt');
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  label.textContent = photo ? 'Uploading photo…' : 'Sending…';
  try {
    if (photo) { data.set('quote_photo', await uploadPhoto(photo)); label.textContent = 'Sending…'; }
    const res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
    if (!res.ok || !(await res.json()).success) throw new Error('send failed');
    document.getElementById('waFollow').href = waLink(data);
    form.reset();
    setPhoto(null, null);
    form.hidden = true;
    form.parentElement.querySelectorAll(':scope > h3, :scope > p').forEach(n => n.hidden = true);
    successEl.hidden = false;
    successEl.querySelector('h3').focus?.();
    showToast('Enquiry sent. We\'ll reach out shortly.');
  } catch {
    showToast('Could not send. Please use WhatsApp or call us.');
    statusEl.innerHTML = `<a href="${waLink(data)}" target="_blank" rel="noopener">Send this enquiry on WhatsApp →</a>`;
  }
  btn.disabled = false;
  btn.removeAttribute('aria-busy');
  label.textContent = 'Send Enquiry';
});

document.getElementById('formAgain')?.addEventListener('click', () => {
  successEl.hidden = true;
  form.hidden = false;
  form.parentElement.querySelectorAll(':scope > h3, :scope > p').forEach(n => n.hidden = false);
  statusEl.textContent = '';
});

function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = Object.assign(document.createElement('div'), { id: 'toast', className: 'toast' });
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
  }
  t.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg><span></span>';
  t.lastChild.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3500);
}


// ── Featured product videos: autoplay when in viewport, pause when out ──
if (!reduceMotion) {
  const featVids = [...document.querySelectorAll('.feat-media video')].filter(v => v.querySelector('source'));
  featVids.forEach(v => {
    v.muted = true;
    v.closest('.feat-media')?.querySelector('.feat-placeholder')?.remove();
  });

  // Fetch each clip only when its card is within ~600px of the viewport (posters show until then).
  // Skip video entirely on Save-Data connections and keep the poster.
  const saveData = navigator.connection && navigator.connection.saveData;
  if (saveData) featVids.length = 0;
  const prefetch = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    const v = e.target;
    v.preload = 'auto';
    // Never load() a clip that play() was already called on: it would abort that play request.
    if (v.readyState === 0 && v.paused) v.load();
    prefetch.unobserve(v);
  }), { rootMargin: '600px 0px' });
  featVids.forEach(v => prefetch.observe(v));

  if (featVids.length) {
    const inView = new Set();
    featVids.forEach(v => {
      let everSeen = false;
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) {
          everSeen = true;
          inView.add(v);
          v.muted = true;
          v.play().catch(() => {});
        } else {
          inView.delete(v);
          if (everSeen) v.pause();
        }
      }, { threshold: 0.1 }).observe(v);
    });
    // Fallback: retry in-view videos on any user interaction
    const tryPlay = () => inView.forEach(v => { v.muted = true; v.play().catch(() => {}); });
    ['pointerdown', 'scroll', 'touchstart', 'keydown'].forEach(e =>
      document.addEventListener(e, tryPlay, { passive: true, capture: true })
    );
  }
}

// ── Prefill contact form from ?category= and ?type= ──
if (form) {
  const params = new URLSearchParams(window.location.search);
  ['category', 'type'].forEach(k => {
    const v = params.get(k);
    const field = form.querySelector(`[name="${k === 'type' ? 'buyer_type' : k}"]`);
    if (v && field) { field.value = v; field.closest('details')?.setAttribute('open', ''); }
  });
}

// ── Brands marquee: pixel-perfect seamless loop ──
const brandsTrack = document.querySelector('.brands-track');
const brandsSet = document.querySelector('.brands-set');
if (brandsTrack && brandsSet && !reduceMotion) {
  const setW = brandsSet.offsetWidth;
  brandsTrack.style.setProperty('--set-w', `${setW}px`);
}

// ── Hero slideshow ──
const slides = document.querySelectorAll('.hero-slide');
if (slides.length > 1 && !reduceMotion) {
  let cur = 0;
  setInterval(() => {
    slides[cur].classList.remove('is-active');
    cur = (cur + 1) % slides.length;
    slides[cur].classList.add('is-active');
  }, 5000);
}
