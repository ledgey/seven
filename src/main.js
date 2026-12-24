const year = document.getElementById('copyright-year');
if (year) year.textContent = String(new Date().getFullYear());

// Native scrolling, with a stationary photo panel on roomy story layouts.
// The original figures remain the no-JS, small-screen and reduced-motion layout.
const story = document.querySelector('.story');
if (story) {
  const chapters = [...story.querySelectorAll('.story-chapter')];
  const layout = window.matchMedia('(min-width: 900px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)');
  const sequence = document.createElement('div');
  sequence.className = 'story-sequence';
  const panel = document.createElement('div');
  panel.className = 'story-panel';
  panel.setAttribute('aria-hidden', 'true');
  const text = document.createElement('div');
  text.className = 'story-chapters';
  const frames = chapters.map(chapter => {
    const frame = chapter.querySelector('figure').cloneNode(true);
    frame.className = 'story-frame';
    const img = frame.querySelector('img');
    img.dataset.src = img.getAttribute('src');
    img.removeAttribute('src');
    img.loading = 'eager';
    img.removeAttribute('fetchpriority');
    panel.append(frame);
    return frame;
  });
  chapters[0].before(sequence);
  sequence.append(panel, text);
  text.append(...chapters);
  let active = -1;
  let queued = false;
  let ready = false;
  let preparing = false;
  function update() {
    queued = false;
    if (!sequence.classList.contains('is-sticky')) return;
    const focus = innerHeight * .5;
    let next = 0;
    let nearest = Infinity;
    chapters.forEach((chapter, index) => {
      const box = chapter.getBoundingClientRect();
      const distance = Math.abs(box.top + box.height / 2 - focus);
      if (distance < nearest) { nearest = distance; next = index; }
    });
    if (next === active) return;
    frames.forEach((frame, index) => frame.classList.toggle('is-active', index === next));
    active = next;
  }
  function schedule() {
    if (!queued && sequence.classList.contains('is-sticky')) {
      queued = true;
      requestAnimationFrame(update);
    }
  }
  async function syncLayout() {
    if (!layout.matches) {
      sequence.classList.remove('is-sticky');
      return;
    }
    if (!ready) {
      if (preparing) return;
      preparing = true;
      try {
        // Decode before crossfading so a slow connection cannot reveal a blank frame.
        await Promise.all(frames.map(frame => {
          const img = frame.querySelector('img');
          img.src = img.dataset.src;
          return img.decode();
        }));
        ready = true;
      } catch { return; } finally { preparing = false; }
    }
    if (!layout.matches) return;
    sequence.classList.add('is-sticky');
    active = -1;
    update();
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  layout.addEventListener('change', syncLayout);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(text);
  syncLayout();
}
