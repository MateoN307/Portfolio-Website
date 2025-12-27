/* ===============================
   Bottom navigation: smooth scroll
   =============================== */
document.querySelectorAll('[data-scroll]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.querySelector(btn.getAttribute('data-scroll'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

/* ===============================
   Dynamic spacer sizing

   To prevent collisions between project cards when Pattern 2 notes
   expand, we compute a per-card spacer height and a per-card
   max-height for Pattern 2. These values are exposed via CSS
   custom properties `--frame-h` and `--p2-max` respectively. On
   initial load, on resize and whenever a card is toggled, we
   recalculate these measurements so that the sticky behaviour stays
   smooth without large dead-scroll zones. A small debounce guards
   against excessive recalculation on rapid resize events.
   =============================== */

function debounce(fn, waitMs) {
  let timeoutId = null;
  return (...args) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn(...args);
    }, waitMs);
  };
}

function updateProjectSpacers() {
  const frames = document.querySelectorAll('.projectFrame');
  frames.forEach((frame) => {
    const card = frame.querySelector('.projectCard--swap');
    const p2 = frame.querySelector('.projectFace--p2');
    if (!card || !p2) return;

    // Remember expansion state so we can restore after measurement
    const wasExpanded = card.classList.contains('isFlipped');

    // Collapse to measure base (Pattern 1) height
    card.classList.remove('isFlipped');
    const collapsedHeight = card.getBoundingClientRect().height;

    // Get intrinsic content height of Pattern 2 even when collapsed
    const p2Height = p2.scrollHeight;

    // Set custom property on the frame so CSS can reserve enough height
    // for both the sticky card and the expanded notes.  We also set
    // the same property on the card so Pattern 2 can read it if needed.
    frame.style.setProperty('--p2-max', `${p2Height}px`);
    card.style.setProperty('--p2-max', `${p2Height}px`);

    /*
     * Estimate the expanded height without relying on a live
     * measurement during a CSS transition. Rather than toggling the
     * card to measure the DOM, approximate the expanded height by
     * adding the Pattern 2 content height to the collapsed card height.
     * Include a small fudge factor (60px) to account for the extra
     * padding on Pattern 2 and any border rounding. This avoids timing
     * issues where getBoundingClientRect would read stale values.
     */
    const expandedHeight = collapsedHeight + p2Height + 60;

    // Restore original expansion state
    if (wasExpanded) {
      card.classList.add('isFlipped');
    }

    const vh = window.innerHeight || document.documentElement.clientHeight;

    // Provide some sticky room to create the parallax feel; tune as desired
    // Provide a generous scroll room to prevent the next card from
    // colliding with even very tall note sections. Increase these
    // multipliers if your expanded content is still overlapping.
    const stickyRoom = Math.max(0, vh * 0.75);
    const buffer = 200; // additional padding to absorb transitions

    // With the new CSS, the frame height is calculated from
    // `var(--p2-max) + 80vh + var(--card-gap)`, so we no longer need
    // to set --frame-h here.
  });
}

const updateProjectSpacersDebounced = debounce(updateProjectSpacers, 80);

/* ===============================
   Project cards: tap/click toggle
   =============================== */
document.querySelectorAll('.projectCard--swap').forEach((card) => {
  card.addEventListener('click', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    if (tag === 'a' || tag === 'button') {
      return;
    }
    card.classList.toggle('isFlipped');
    // recompute spacers after toggling state
    updateProjectSpacers();
  });

  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      card.classList.toggle('isFlipped');
      updateProjectSpacers();
    }
    if (e.key === 'Escape') {
      card.classList.remove('isFlipped');
      updateProjectSpacers();
    }
  });
});

/* ===============================
   Intro paragraph scroll animation
   =============================== */
const introEl = document.getElementById('intro');
const rawText = introEl.textContent;
introEl.textContent = '';

const chars = [];

for (const ch of rawText) {
  const span = document.createElement('span');
  span.className = 'ch';
  span.textContent = ch;
  introEl.appendChild(span);
  chars.push(span);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp01(x) {
  return Math.max(0, Math.min(1, x));
}

const start = { r: 0xA7, g: 0xAF, b: 0xBD };
const end   = { r: 0xE9, g: 0xEE, b: 0xF7 };

function mixColor(t) {
  t = clamp01(t);
  const r = Math.round(lerp(start.r, end.r, t));
  const g = Math.round(lerp(start.g, end.g, t));
  const b = Math.round(lerp(start.b, end.b, t));
  return `rgb(${r}, ${g}, ${b})`;
}

const firstWordChars = (() => {
  const idx = rawText.indexOf(' ');
  return idx === -1 ? rawText.length : idx + 1;
})();

const minReveal = firstWordChars / chars.length;

function updateIntroColors() {
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const scrollY = window.scrollY || document.documentElement.scrollTop || 0;

  const scrollEnd = vh * 0.22;

  const progressRaw = clamp01(scrollY / scrollEnd);
  const reveal = minReveal + (1 - minReveal) * progressRaw;

  const n = chars.length;
  for (let i = 0; i < n; i++) {
    const charStart = i / n;
    const charEnd = (i + 1) / n;
    const t = clamp01((reveal - charStart) / (charEnd - charStart));
    chars[i].style.color = mixColor(t);
  }
}

window.addEventListener('scroll', updateIntroColors, { passive: true });
window.addEventListener('resize', updateIntroColors);
updateIntroColors();

// =================================
// Kick off dynamic spacer sizing
// Compute on load (with a few retries for background image decode),
// on resize and when the DOM content changes due to toggling. See
// updateProjectSpacers() for details.
window.addEventListener('load', () => {
  updateProjectSpacers();
  // run on next frame and a few times after to catch late layout changes
  requestAnimationFrame(updateProjectSpacers);
  setTimeout(updateProjectSpacers, 150);
  setTimeout(updateProjectSpacers, 600);
  setTimeout(updateProjectSpacers, 1200);
});
window.addEventListener('resize', updateProjectSpacersDebounced);
