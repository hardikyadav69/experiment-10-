// ─── Config ────────────────────────────────────────────────────────────────
const BASE = (typeof window.RENDER_API_URL !== 'undefined' && window.RENDER_API_URL)
  ? window.RENDER_API_URL
  : '';
const CONTACT_API = `${BASE}/api/contact`;

// ─── Navbar scroll effect ───────────────────────────────────────────────────
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 30);
}, { passive: true });

// ─── Mobile hamburger menu ──────────────────────────────────────────────────
const hamburger = document.getElementById('hamburger');
const navLinks  = document.getElementById('nav-links');
hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  const open = navLinks.classList.contains('open');
  hamburger.setAttribute('aria-expanded', open);
});
// Close menu on link click
navLinks.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => navLinks.classList.remove('open'));
});

// ─── Reveal on scroll (IntersectionObserver) ───────────────────────────────
const reveals = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      setTimeout(() => entry.target.classList.add('visible'), i * 80);
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
reveals.forEach(el => revealObserver.observe(el));

// ─── Contact form submission ────────────────────────────────────────────────
const form      = document.getElementById('contact-form');
const submitBtn = document.getElementById('submit-btn');
const btnLabel  = document.getElementById('btn-label');
const btnLoading = document.getElementById('btn-loading');
const formMsg   = document.getElementById('form-msg');

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const name    = document.getElementById('cf-name').value.trim();
  const email   = document.getElementById('cf-email').value.trim();
  const subject = document.getElementById('cf-subject').value.trim();
  const message = document.getElementById('cf-message').value.trim();

  if (!name || !email || !subject || !message) {
    showFormMsg('Please fill in all fields.', 'error');
    return;
  }

  // Loading state
  submitBtn.disabled = true;
  btnLabel.classList.add('hidden');
  btnLoading.classList.remove('hidden');
  formMsg.classList.add('hidden');

  try {
    const res = await fetch(CONTACT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, subject, message })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Submission failed');

    form.reset();
    showFormMsg('✓ Message sent! We\'ll get back to you within 24 hours.', 'success');
    showToast('Message sent successfully!', 'success');
  } catch (err) {
    console.error(err);
    showFormMsg(err.message || 'Something went wrong. Please try again.', 'error');
    showToast('Failed to send message.', 'error');
  } finally {
    submitBtn.disabled = false;
    btnLabel.classList.remove('hidden');
    btnLoading.classList.add('hidden');
  }
});

// ─── Form message helper ────────────────────────────────────────────────────
function showFormMsg(msg, type) {
  formMsg.textContent = msg;
  formMsg.className = `form-msg ${type}`;
  formMsg.classList.remove('hidden');
  setTimeout(() => formMsg.classList.add('hidden'), 6000);
}

// ─── Toast notification ─────────────────────────────────────────────────────
function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = `toast ${type} show`;
  setTimeout(() => { toast.classList.remove('show'); }, 3500);
}

// ─── Smooth active link highlighting ───────────────────────────────────────
const sections = document.querySelectorAll('section[id]');
const linkMap  = {};
document.querySelectorAll('.nav-links a[href^="#"]').forEach(a => {
  linkMap[a.getAttribute('href').slice(1)] = a;
});

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    const link = linkMap[entry.target.id];
    if (link) link.style.color = entry.isIntersecting ? 'var(--text)' : '';
  });
}, { threshold: 0.4 });
sections.forEach(s => sectionObserver.observe(s));
