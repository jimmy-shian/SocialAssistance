(function () {
  const root = document.getElementById('services-root');
  if (!root) return;

  const U = window.SiteUtils;
  const data = window.servicesContent || {};
  const items = Array.isArray(data.items) ? data.items : [];
  const rawGallery = Array.isArray(data.gallery) && data.gallery.length
    ? data.gallery
    : items.map(function (item) { return item.image; });
  const gallery = Array.from(new Set(rawGallery.map(function (s) { return U.sanitizeImageUrl(s); }).filter(Boolean)));

  const serviceFolioItems = items.map(function (item, idx) {
    return {
      src: item.image,
      title: String(idx + 1).padStart(2, '0') + '｜' + item.title,
      caption: item.desc || item.detail || ''
    };
  }).filter(function (x) { return U.sanitizeImageUrl(x.src); });

  const galleryFolioItems = gallery.map(function (src, idx) {
    return {
      src: src,
      title: '活動現場紀實',
      caption: '現場紀錄圖版 ' + String(idx + 1).padStart(2, '0')
    };
  });

  root.innerHTML =
    '<section class="page-masthead">' +
      '<div class="container-wide">' +
        '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">SERVICES</span><span>PROGRAMS</span></div>' +
        '<h1>' + U.escapeHtml(data.title || '服務項目') + '</h1>' +
        '<p class="page-masthead__lead">' + U.escapeHtml(data.lead || '') + '</p>' +
      '</div>' +
    '</section>' +

    '<section class="editorial-section editorial-section--art">' +
      '<img class="editorial-art editorial-art--canopy-right" src="./img/art/decor-tree-climb.webp" alt="" aria-hidden="true" loading="lazy" decoding="async">' +
      '<div class="container-wide services-timeline-layout">' +
        '<aside class="services-rail" aria-label="服務項目章節導覽">' +
          '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">INDEX</span><span>PROGRAMS</span></div>' +
          '<nav class="service-timeline-nav" aria-label="服務項目快速跳轉">' +
            items.map(function (item, i) {
              const num = String(i + 1).padStart(2, '0');
              return '<a class="service-timeline-link' + (i === 0 ? ' is-active' : '') + '" href="#service-' + (i + 1) + '" data-service-target="service-' + (i + 1) + '" aria-label="' + num + ' ' + U.escapeHtml(item.title) + '" title="' + num + ' ' + U.escapeHtml(item.title) + '">' +
                '<span class="service-timeline-link__dot" aria-hidden="true"></span>' +
                '<span class="service-timeline-link__num tabular-nums">' + num + '</span>' +
                '<span class="service-timeline-link__title">' + U.escapeHtml(item.title) + '</span>' +
              '</a>';
            }).join('') +
          '</nav>' +
        '</aside>' +
        '<div class="services-chapters">' +
          items.map(function (item, i) {
            return '<article class="service-chapter" id="service-' + (i + 1) + '">' +
              '<div class="service-chapter__media-wrap">' +
                '<button type="button" class="photo-zoom-trigger" data-service-folio="' + i + '" aria-label="放大檢視 ' + U.escapeHtml(item.title) + ' 現場照">' +
                  '<div class="service-chapter__media">' +
                    U.buildImgTag(item.image, item.title, { preferredWidth: 960, sizes: '(max-width: 980px) 100vw, 42vw' }) +
                  '</div>' +
                '</button>' +
              '</div>' +
              '<div class="service-chapter__body">' +
                '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num tabular-nums">' + String(i + 1).padStart(2, '0') + '</span><span>PROGRAM</span></div>' +
                '<h2>' + U.escapeHtml(item.title) + '</h2>' +
                '<p class="service-chapter__lead">' + U.escapeHtml(item.desc || '') + '</p>' +
                '<p>' + U.escapeHtml(item.detail || item.content || '') + '</p>' +
                '<div style="margin-top:20px"><a class="button-text" href="./explore.html">查看相關探索場域 →</a></div>' +
              '</div>' +
            '</article>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>' +

    (gallery.length
      ? '<section class="editorial-section editorial-section--band">' +
          '<div class="container-wide">' +
            '<div class="editorial-head">' +
              '<div>' +
                '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">ARCHIVE</span><span>CONTACT SHEET</span></div>' +
                '<h2>活動現場紀實</h2>' +
              '</div>' +
              '<span class="text-muted" style="font-size:14px">點擊照片開啟雜誌圖版檢視</span>' +
            '</div>' +
            '<div class="photo-contact-sheet" id="services-gallery">' +
              gallery.map(function (src, idx) {
                return '<button type="button" data-gallery-index="' + idx + '" aria-label="檢視現場照片 ' + (idx + 1) + '">' +
                  U.buildImgTag(src, '服務活動現場照片 ' + (idx + 1), { preferredWidth: 480, sizes: '(max-width: 980px) 50vw, 25vw' }) +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>'
      : '');

  const timelineLinks = Array.from(root.querySelectorAll('.service-timeline-link'));
  const chapterEls = Array.from(root.querySelectorAll('.service-chapter'));

  function setActiveTimeline(id) {
    timelineLinks.forEach(function (link) {
      const active = link.dataset.serviceTarget === id;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  if (chapterEls.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(function (entries) {
      const visible = entries.filter(function (entry) { return entry.isIntersecting; });
      if (!visible.length) return;
      visible.sort(function (a, b) {
        return Math.abs(a.boundingClientRect.top - 120) - Math.abs(b.boundingClientRect.top - 120);
      });
      setActiveTimeline(visible[0].target.id);
    }, { rootMargin: '-18% 0px -55% 0px', threshold: [0, 0.25, 0.5] });
    chapterEls.forEach(function (el) { spy.observe(el); });
  }

  root.addEventListener('click', function (e) {
    const timelineLink = e.target.closest('.service-timeline-link');
    if (timelineLink) {
      e.preventDefault();
      const targetId = timelineLink.dataset.serviceTarget;
      if (targetId) {
        setActiveTimeline(targetId);
        U.smoothScrollTo(targetId, 92);
      }
      return;
    }
    if (!window.Lightbox) return;
    const svcBtn = e.target.closest('[data-service-folio]');
    if (svcBtn && serviceFolioItems.length) {
      window.Lightbox.ensureLightbox().open(Number(svcBtn.dataset.serviceFolio || 0), serviceFolioItems);
      return;
    }
    const galBtn = e.target.closest('button[data-gallery-index]');
    if (galBtn && galleryFolioItems.length) {
      window.Lightbox.ensureLightbox().open(Number(galBtn.dataset.galleryIndex || 0), galleryFolioItems);
    }
  });

  if (window.SiteMotion) window.SiteMotion.observe(root);
})();
