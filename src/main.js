const year = document.getElementById('copyright-year');
if (year) year.textContent = String(new Date().getFullYear());

// Observe only below-the-fold content; no hidden state or scroll interception.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !motionPreference.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('arriving');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  document.querySelectorAll('.coffee-section > *, .location, .moments figure, .shop .hero:not(:first-child) > *, .story-chapter > *, .story-ending > *').forEach(element => observer.observe(element));
  motionPreference.addEventListener('change', (event) => {
    if (event.matches) observer.disconnect();
  });
}
