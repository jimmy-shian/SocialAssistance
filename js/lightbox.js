(function () {
  function thumbUrl(src) {
    if (window.SiteUtils && typeof window.SiteUtils.getDerivedSrc === 'function') {
      return window.SiteUtils.getDerivedSrc(src, 480);
    }
    return src;
  }

  function safeUrl(src) {
    if (window.SiteUtils && typeof window.SiteUtils.sanitizeImageUrl === 'function') {
      return window.SiteUtils.sanitizeImageUrl(src);
    }
    return src || '';
  }

  function normalizeItems(sources, meta) {
    const captions = (meta && Array.isArray(meta.captions)) ? meta.captions : [];
    const defaultTitle = (meta && meta.title) ? String(meta.title) : '現場紀實圖版';
    const seen = new Map();
    const list = [];

    (sources || []).forEach(function (entry, idx) {
      const isObj = entry && typeof entry === 'object';
      const rawSrc = isObj ? entry.src : entry;
      const src = safeUrl(rawSrc);
      if (!src) return;
      if (seen.has(src)) return;
      seen.set(src, list.length);
      list.push({
        src: src,
        title: (isObj && entry.title) ? String(entry.title) : defaultTitle,
        caption: (isObj && entry.caption) ? String(entry.caption) : String(captions[idx] || '')
      });
    });

    return { list: list, seen: seen };
  }

  function ensureLightbox() {
    let lb = document.getElementById('global-lightbox');
    if (lb && lb.__controller) return lb.__controller;

    lb = document.createElement('div');
    lb.id = 'global-lightbox';
    lb.className = 'lightbox';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', '雜誌圖版檢視器');
    lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML =
      '<div class="magazine-folio">' +
        '<div class="magazine-folio__bar">' +
          '<span id="folio-bar-label"><strong>SOUND CORE</strong> · 01 / 01</span>' +
          '<button class="magazine-folio__close close-btn" type="button" aria-label="關閉">×</button>' +
        '</div>' +
        '<div class="magazine-folio__spread">' +
          '<div class="magazine-folio__plate-area">' +
            '<button class="magazine-folio__arrow magazine-folio__arrow--prev lightbox-prev" type="button" aria-label="上一張">&#8249;</button>' +
            '<div class="magazine-folio__mat"><img class="magazine-folio__img" decoding="async" alt="擴大顯示"></div>' +
            '<button class="magazine-folio__arrow magazine-folio__arrow--next lightbox-next" type="button" aria-label="下一張">&#8250;</button>' +
          '</div>' +
          '<aside class="magazine-folio__aside">' +
            '<div>' +
              '<div class="magazine-folio__plate-num" id="folio-plate-num">01</div>' +
              '<div class="magazine-folio__title" id="folio-title">現場紀實圖版</div>' +
              '<p class="magazine-folio__caption" id="folio-caption"></p>' +
            '</div>' +
            '<div>' +
              '<div class="magazine-folio__thumbs thumbs" role="listbox" aria-label="底片索引"></div>' +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</div>';
    document.body.appendChild(lb);

    const img = lb.querySelector('.magazine-folio__img');
    const barLabel = lb.querySelector('#folio-bar-label');
    const plateNum = lb.querySelector('#folio-plate-num');
    const titleEl = lb.querySelector('#folio-title');
    const captionEl = lb.querySelector('#folio-caption');
    const btnPrev = lb.querySelector('.lightbox-prev');
    const btnNext = lb.querySelector('.lightbox-next');
    const btnClose = lb.querySelector('.close-btn');
    const thumbs = lb.querySelector('.thumbs');
    const state = { index: 0, items: [], triggerEl: null };

    img.addEventListener('error', function () {
      captionEl.textContent = '圖片暫時無法載入';
      img.classList.remove('is-switching');
    });

    img.addEventListener('load', function () {
      img.classList.remove('is-switching');
    });

    function show(i) {
      if (!state.items.length) return;
      state.index = ((i % state.items.length) + state.items.length) % state.items.length;
      const item = state.items[state.index];
      const numStr = String(state.index + 1).padStart(2, '0');
      const totalStr = String(state.items.length).padStart(2, '0');

      img.classList.add('is-switching');
      img.src = item.src;
      img.alt = item.caption || item.title || ('圖版 ' + numStr);

      plateNum.textContent = numStr;
      barLabel.innerHTML = '<strong>SOUND CORE</strong> · ' + numStr + ' / ' + totalStr;
      titleEl.textContent = item.title || '現場紀實圖版';
      captionEl.textContent = item.caption || ('第 ' + (state.index + 1) + ' 幅，共 ' + state.items.length + ' 幅紀實紀錄。');

      const nodes = thumbs.querySelectorAll('button.magazine-folio__thumb-btn');
      nodes.forEach(function (btn, idx) {
        const isActive = idx === state.index;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
      const active = thumbs.querySelector('button.magazine-folio__thumb-btn.active');
      if (active) active.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });

      const single = state.items.length <= 1;
      btnPrev.hidden = single;
      btnNext.hidden = single;
      thumbs.hidden = single;
    }

    function renderThumbs() {
      thumbs.innerHTML = '';
      const frag = document.createDocumentFragment();
      state.items.forEach(function (item, idx) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'magazine-folio__thumb-btn';
        btn.dataset.index = String(idx);
        btn.setAttribute('role', 'option');
        btn.setAttribute('aria-label', '查看第 ' + (idx + 1) + ' 幅');
        const t = document.createElement('img');
        t.src = thumbUrl(item.src);
        t.alt = item.caption || ('縮圖 ' + (idx + 1));
        t.loading = 'lazy';
        t.decoding = 'async';
        btn.appendChild(t);
        frag.appendChild(btn);
      });
      thumbs.appendChild(frag);
    }

    function open(i, sources, meta) {
      state.triggerEl = document.activeElement;
      const requestedIndex = Number(i) || 0;
      if (Array.isArray(sources)) {
        const rawReq = sources[requestedIndex];
        const reqSrc = safeUrl(rawReq && typeof rawReq === 'object' ? rawReq.src : rawReq);
        const normalized = normalizeItems(sources, meta);
        state.items = normalized.list;
        const mapped = normalized.seen.has(reqSrc) ? normalized.seen.get(reqSrc) : 0;
        renderThumbs();
        show(mapped);
      } else {
        show(requestedIndex);
      }
      lb.classList.add('open');
      lb.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      btnClose.focus();
    }

    function close() {
      if (!lb.classList.contains('open')) return;
      lb.classList.remove('open');
      lb.setAttribute('aria-hidden', 'true');
      const blogModal = document.getElementById('blog-lightbox-modal');
      if (!blogModal || !blogModal.classList.contains('open')) {
        document.body.classList.remove('modal-open');
      }
      if (state.triggerEl && typeof state.triggerEl.focus === 'function') {
        state.triggerEl.focus();
      }
    }

    function next() { show(state.index + 1); }
    function prev() { show(state.index - 1); }

    lb.addEventListener('click', function (e) {
      if (e.target === lb) close();
    });
    btnClose.addEventListener('click', close);
    btnNext.addEventListener('click', next);
    btnPrev.addEventListener('click', prev);
    thumbs.addEventListener('click', function (e) {
      const btn = e.target.closest('button.magazine-folio__thumb-btn');
      if (!btn) return;
      show(parseInt(btn.dataset.index || '0', 10) || 0);
    });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        close();
      }
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    }, true);

    const controller = { open: open, close: close, next: next, prev: prev, show: show };
    lb.__controller = controller;
    return controller;
  }

  function enableLightboxOn(container, sources, meta) {
    const ctrl = ensureLightbox();
    container.addEventListener('click', function (e) {
      const target = e.target.closest('img');
      if (!target) return;
      e.preventDefault();
      const src = target.getAttribute('data-original-src') || target.getAttribute('src') || '';
      const idx = Math.max(0, (sources || []).indexOf(src));
      ctrl.open(idx, sources, meta);
    });
  }

  window.Lightbox = {
    ensureLightbox: ensureLightbox,
    enableLightboxOn: enableLightboxOn
  };
})();
