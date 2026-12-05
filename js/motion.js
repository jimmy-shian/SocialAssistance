(function () {
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let observer = null;
  let progressBar = null;
  let headerEl = null;
  let backToTopBtn = null;
  let ticking = false;

  function ensureBackToTop() {
    if (!document.body) return;
    backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) return;
    backToTopBtn = document.createElement('button');
    backToTopBtn.id = 'back-to-top';
    backToTopBtn.type = 'button';
    backToTopBtn.className = 'back-to-top';
    backToTopBtn.setAttribute('aria-label', '回到頂端');
    backToTopBtn.setAttribute('title', '回到頂端');
    backToTopBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>';
    backToTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    document.body.appendChild(backToTopBtn);
  }

  function ensureHeaderEffects() {
    headerEl = document.querySelector('.site-header');
    if (headerEl && !headerEl.querySelector('.scroll-progress')) {
      progressBar = document.createElement('div');
      progressBar.className = 'scroll-progress';
      progressBar.setAttribute('aria-hidden', 'true');
      headerEl.appendChild(progressBar);
    } else if (headerEl) {
      progressBar = headerEl.querySelector('.scroll-progress');
    }
    ensureBackToTop();
    updateScrollState();
  }

  function updateScrollState() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (headerEl) {
      headerEl.classList.toggle('is-scrolled', y > 24);
    }
    if (progressBar) {
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }
    if (backToTopBtn) {
      const threshold = Math.min(360, Math.max(180, docHeight * 0.35));
      const show = docHeight > 160 && y >= threshold;
      backToTopBtn.classList.toggle('is-visible', show);
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateScrollState);
    }
  }

  function initObserver() {
    if (reduced || !('IntersectionObserver' in window)) return null;
    if (observer) return observer;
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });
    return observer;
  }

  function markRevealTargets(scope) {
    const root = scope || document;
    const selectors = [
      '.editorial-head',
      '.manifesto-copy',
      '.model-row',
      '.service-directory__row',
      '.featured-lead',
      '.featured-list__item',
      '.achievement-cell',
      '.news-column',
      '.map-frame',
      '.team-entry',
      '.sdg-cell',
      '.chronicle-item',
      '.service-chapter',
      '.photo-contact-sheet button',
      '.resource-item',
      '.plain-list-block',
      '.flow-item',
      '.article-row',
      '.case-gallery button'
    ];
    const nodes = root.querySelectorAll(selectors.join(','));
    const io = initObserver();
    const vh = window.innerHeight || 800;

    nodes.forEach(function (el) {
      if (el.dataset.motionBound === '1') return;
      el.dataset.motionBound = '1';
      el.classList.add('reveal-item');

      const parent = el.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(function (c) {
          return c.matches(selectors.join(','));
        });
        const idx = siblings.indexOf(el);
        if (idx > 0 && idx < 6) {
          el.style.setProperty('--stagger', (idx * 55) + 'ms');
        }
      }

      const rect = el.getBoundingClientRect();
      if (reduced || !io || rect.top < vh * 0.92) {
        el.classList.add('is-revealed');
      } else {
        io.observe(el);
      }
    });
    updateScrollState();
  }

  function boot() {
    if (!reduced) {
      document.documentElement.classList.add('js-motion');
    }
    ensureHeaderEffects();
    markRevealTargets(document);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  }

  document.addEventListener('nav-footer-rendered', ensureHeaderEffects);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.SiteMotion = {
    observe: markRevealTargets,
    refreshHeader: ensureHeaderEffects
  };
})();
