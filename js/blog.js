(function () {
  const root = document.getElementById('blog-root');
  if (!root) return;

  const U = window.SiteUtils;
  const LABELS = { all: '全部', daily: '聽見日常', news: '重要通知', interview: '人物專訪', glory: '榮耀時刻' };
  const CATS = ['all', 'daily', 'news', 'interview', 'glory'];
  const SUB_TAGS = ['職人專訪', '寒假營隊', '暑假營隊', '在地產業', '藝術文化', '團隊榮耀'];

  let selectedCats = new Set();
  let selectedTags = new Set();
  let returnUrl = null;
  let lastTriggerEl = null;

  function derivePostMeta(post) {
    const title = String((post && post.title) || '');
    const excerpt = String((post && post.excerpt) || '');
    const cat = String((post && post.category) || '');
    const tags = [];
    let subject = '聽見核心團隊';

    if (cat === 'interview') {
      tags.push('職人專訪');
      const personMatch = excerpt.match(/專訪[^。，\s]*?([A-Za-z]+|[\u4e00-\u9fff]{2,4})(?:[。，\s]|$)/);
      const partnerName = title.replace(/專訪$/, '').trim();
      if (personMatch && personMatch[1]) {
        subject = personMatch[1] + ' · ' + partnerName;
      } else {
        subject = partnerName || '合作職人';
      }
      if (/吉他|劇團|DJ|司儀|藝術/i.test(title + excerpt)) {
        tags.push('藝術文化');
      } else {
        tags.push('在地產業');
      }
    } else if (cat === 'glory') {
      subject = '聽見核心工作室';
      tags.push('團隊榮耀');
    } else {
      if (title.includes('寒假')) {
        const y = title.match(/(\d{3})/);
        subject = (y ? y[1] + ' ' : '') + '寒假營隊';
        tags.push('寒假營隊');
      } else if (title.includes('暑假')) {
        const y = title.match(/(\d{3})/);
        subject = (y ? y[1] + ' ' : '') + '暑假營隊';
        tags.push('暑假營隊');
      }
      if (excerpt.includes('職人') || excerpt.includes('在地產業')) {
        tags.push('在地產業');
      }
    }

    return { subject: subject, tags: Array.from(new Set(tags)) };
  }

  function sortedPosts() {
    const raw = (window.blogContent && Array.isArray(window.blogContent.posts)) ? window.blogContent.posts : [];
    return raw
      .map(function (p, idx) {
        return { post: p, idx: idx, score: U.parseDateScore(p && p.date), meta: derivePostMeta(p) };
      })
      .sort(function (a, b) {
        return (b.score - a.score) || (a.idx - b.idx);
      });
  }

  function filteredEntries() {
    return sortedPosts().filter(function (entry) {
      const catOk = selectedCats.size === 0 || selectedCats.has(entry.post.category);
      const tagOk = selectedTags.size === 0 || entry.meta.tags.some(function (t) { return selectedTags.has(t); });
      return catOk && tagOk;
    });
  }

  function activeHeadingLabel() {
    const parts = [];
    if (selectedCats.size === 0 && selectedTags.size === 0) return '全部最新消息';
    selectedCats.forEach(function (c) { parts.push(LABELS[c] || c); });
    selectedTags.forEach(function (t) { parts.push(t); });
    return parts.join(' ＋ ');
  }

  function singleSelectedCategory() {
    if (selectedCats.size === 1 && selectedTags.size === 0) {
      return Array.from(selectedCats)[0];
    }
    return 'all';
  }

  function initReturnUrl() {
    const url = new URL(location.href);
    const from = url.searchParams.get('from');
    if (from) {
      returnUrl = U.sanitizeReturnUrl(from);
      url.searchParams.delete('from');
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
  }

  initReturnUrl();

  function emptyStateHtml() {
    return '<div class="empty-state-box" role="status">' +
      '<div class="empty-state-box__title">無符合項目</div>' +
      '<p class="empty-state-box__desc">目前篩選條件沒有相符文章。</p>' +
      '<button type="button" class="button-secondary" data-clear-blog-filters>清除篩選</button>' +
    '</div>';
  }

  function gloryChronicleHtml(entries) {
    const events = [];
    entries.forEach(function (entry) {
      (Array.isArray(entry.post.timeline) ? entry.post.timeline : []).forEach(function (item) {
        events.push(item);
      });
    });
    events.sort(function (a, b) {
      return U.parseRocTimelineScore(b.time) - U.parseRocTimelineScore(a.time);
    });
    if (!events.length) return emptyStateHtml();
    return '<div class="chronicle-list">' +
      events.map(function (item) {
        return '<article class="chronicle-item">' +
          '<div class="chronicle-item__time tabular-nums">' + U.escapeHtml(item.time) + '</div>' +
          '<div><h3>' + U.escapeHtml(item.title) + '</h3><p>' + U.escapeHtml(item.detail) + '</p></div>' +
        '</article>';
      }).join('') +
    '</div>';
  }

  function postRow(entry) {
    const post = entry.post;
    const meta = entry.meta;
    const hasRealCover = !U.isPlaceholderCover(post.image);
    return '<article class="article-row' + (hasRealCover ? '' : ' article-row--text-only') + '">' +
      (hasRealCover
        ? '<button type="button" class="article-row__image" data-open="' + U.escapeHtml(post.id) + '" aria-label="閱讀 ' + U.escapeHtml(post.title) + '">' +
            U.buildImgTag(post.image, post.title, { preferredWidth: 480, sizes: '220px' }) +
          '</button>'
        : '') +
      '<div>' +
        '<div class="meta-line">' +
          '<span class="meta-tag meta-tag--' + U.escapeHtml(post.category || 'daily') + '">' + U.escapeHtml(LABELS[post.category] || post.category || '') + '</span>' +
          '<span class="meta-subject">' + U.escapeHtml(meta.subject) + '</span>' +
          '<span class="tabular-nums">' + U.escapeHtml(post.date || '') + '</span>' +
        '</div>' +
        '<h3><button type="button" class="plain-button-title" data-open="' + U.escapeHtml(post.id) + '">' + U.escapeHtml(post.title) + '</button></h3>' +
        '<p class="line-clamp-2">' + U.escapeHtml(post.excerpt || post.content || '') + '</p>' +
        (meta.tags.length
          ? '<div class="post-subtags">' + meta.tags.map(function (t) { return '<span class="post-subtag">#' + U.escapeHtml(t) + '</span>'; }).join('') + '</div>'
          : '') +
      '</div>' +
    '</article>';
  }

  function formatQAContent(body) {
    const qaItems = [];
    const lines = String(body || '').split('\n').filter(function (l) { return l.trim() !== ''; });
    let currentQ = null;
    let currentA = [];

    lines.forEach(function (line) {
      if (line.startsWith('問：')) {
        if (currentQ) qaItems.push({ q: currentQ, a: currentA.join('\n') });
        currentQ = line.slice(2).trim();
        currentA = [];
      } else if (line.startsWith('答：')) {
        currentA.push(line.slice(2).trim());
      } else if (currentA.length) {
        currentA.push(line.trim());
      }
    });
    if (currentQ) qaItems.push({ q: currentQ, a: currentA.join('\n') });

    return '<div class="qa-section">' +
      qaItems.map(function (item) {
        return '<div class="qa-item">' +
          '<div class="qa-question"><span class="qa-badge qa-badge--q">Q</span><span>' + U.escapeHtml(item.q) + '</span></div>' +
          '<div class="qa-answer"><span class="qa-badge qa-badge--a">A</span><span>' + U.escapeHtml(item.a) + '</span></div>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function syncBodyLock() {
    const drawer = document.getElementById('blog-drawer');
    const modal = document.getElementById('blog-lightbox-modal');
    const lb = document.getElementById('global-lightbox');
    const locked = Boolean(
      (drawer && drawer.classList.contains('open')) ||
      (modal && modal.classList.contains('open')) ||
      (lb && lb.classList.contains('open'))
    );
    document.body.classList.toggle('modal-open', locked);
  }

  function setDrawerOpen(open) {
    const drawer = document.getElementById('blog-drawer');
    const backdrop = document.getElementById('blog-drawer-backdrop');
    const fab = document.getElementById('blog-fab');
    if (!drawer) return;
    drawer.classList.toggle('open', open);
    if (backdrop) backdrop.classList.toggle('open', open);
    if (fab) fab.setAttribute('aria-expanded', String(open));
    syncBodyLock();
  }

  function buildShell() {
    const latest = sortedPosts().slice(0, 5);

    root.innerHTML =
      '<div class="drawer-backdrop" id="blog-drawer-backdrop"></div>' +
      '<header class="page-masthead">' +
        '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">JOURNAL</span><span>FIELD NOTES &amp; NEWS</span></div>' +
        '<h1>最新消息</h1>' +
        '<p class="page-masthead__lead">整理活動紀實、重要通知、在地職人人物專訪與榮耀時刻，支援多標籤疊加篩選，快速找到關心的對象與活動。</p>' +
      '</header>' +
      '<div class="blog-layout">' +
        '<aside class="side-panel mobile-drawer-panel" id="blog-drawer" aria-label="文章分類與最新文章">' +
          '<div class="drawer-handle" aria-hidden="true"></div>' +
          '<div class="drawer-header">' +
            '<strong>分類與標籤篩選</strong>' +
            '<button type="button" class="drawer-close-btn" data-close-blog-drawer aria-label="關閉分類">關閉</button>' +
          '</div>' +
          '<h2>文章分類</h2>' +
          '<div class="chip-list" id="blog-cat-chips">' +
            CATS.map(function (c) {
              return '<button class="chip category-filter chip--' + c + '" type="button" data-category="' + c + '" aria-pressed="false">' + LABELS[c] + '</button>';
            }).join('') +
          '</div>' +
          '<div style="margin-top:22px">' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">TOPICS</span><span>主題與對象標籤</span></div>' +
            '<div class="chip-list" id="blog-subtag-chips">' +
              SUB_TAGS.map(function (t) {
                return '<button class="chip" type="button" data-subtag="' + U.escapeHtml(t) + '" aria-pressed="false">' + U.escapeHtml(t) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div style="margin-top:26px">' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">RECENT</span><span>最新發布</span></div>' +
            '<div class="blog-latest-list">' +
              latest.map(function (entry) {
                return '<button type="button" class="blog-latest-btn" data-open="' + U.escapeHtml(entry.post.id) + '">' +
                  '<span class="blog-latest-btn__meta tabular-nums">' + U.escapeHtml(entry.post.date || '') + ' · ' + U.escapeHtml(entry.meta.subject) + '</span>' +
                  '<span class="blog-latest-btn__title">' + U.escapeHtml(entry.post.title) + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="drawer-footer-bar">' +
            '<div class="drawer-footer-actions">' +
              '<button type="button" class="button-primary" id="blog-drawer-apply" data-close-blog-drawer>查看結果</button>' +
              '<button type="button" class="button-secondary hidden" id="blog-drawer-reset" data-clear-blog-filters>重設</button>' +
            '</div>' +
          '</div>' +
        '</aside>' +
        '<section>' +
          '<div class="blog-mobile-bar">' +
            '<select id="blog-category-select" aria-label="篩選文章分類">' +
              CATS.map(function (c) {
                return '<option value="' + c + '">' + LABELS[c] + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div id="blog-list-title" class="blog-list-heading">' +
            '<h2 id="blog-heading-text" style="margin:0"></h2>' +
            '<span id="blog-count-text" class="text-muted tabular-nums" style="font-size:14px"></span>' +
          '</div>' +
          '<div id="blog-results-container" aria-live="polite"></div>' +
        '</section>' +
      '</div>' +
      '<div class="floating-drawer-bar">' +
        '<button type="button" class="floating-fab" id="blog-fab" aria-expanded="false" aria-controls="blog-drawer">' +
          '<span id="blog-fab-label">多標籤篩選</span>' +
        '</button>' +
      '</div>';

    if (window.UiSelect) window.UiSelect.init(root);
  }

  function renderResults(options) {
    const opts = options || {};
    const list = filteredEntries();
    const isGloryOnly = selectedCats.size === 1 && selectedCats.has('glory') && selectedTags.size === 0;
    const totalActiveFilters = selectedCats.size + selectedTags.size;
    let listHtml = '';
    let countText = list.length + ' 篇文章';
    let drawerApplyText = list.length ? ('查看結果 · ' + list.length) : '無符合項目';

    if (isGloryOnly) {
      const total = list.reduce(function (acc, entry) {
        return acc + (Array.isArray(entry.post.timeline) ? entry.post.timeline.length : 0);
      }, 0);
      countText = total + ' 個里程碑';
      drawerApplyText = total ? ('查看結果 · ' + total) : '無符合項目';
      listHtml = gloryChronicleHtml(list);
    } else {
      listHtml = list.length ? list.map(postRow).join('') : emptyStateHtml();
    }

    const headingEl = document.getElementById('blog-heading-text');
    const countEl = document.getElementById('blog-count-text');
    const resultsEl = document.getElementById('blog-results-container');
    const fabLabel = document.getElementById('blog-fab-label');
    const applyBtn = document.getElementById('blog-drawer-apply');
    const resetBtn = document.getElementById('blog-drawer-reset');
    const sel = document.getElementById('blog-category-select');

    if (headingEl) headingEl.textContent = activeHeadingLabel();
    if (countEl) countEl.textContent = countText;
    if (resultsEl) resultsEl.innerHTML = listHtml;
    if (fabLabel) fabLabel.textContent = '多標籤篩選' + (totalActiveFilters ? ' · ' + totalActiveFilters : '');
    if (applyBtn) applyBtn.textContent = drawerApplyText;
    if (resetBtn) resetBtn.classList.toggle('hidden', totalActiveFilters === 0);

    root.querySelectorAll('#blog-cat-chips [data-category]').forEach(function (btn) {
      const c = btn.dataset.category;
      const isActive = c === 'all' ? (selectedCats.size === 0 && selectedTags.size === 0) : selectedCats.has(c);
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    root.querySelectorAll('#blog-subtag-chips [data-subtag]').forEach(function (btn) {
      const isActive = selectedTags.has(btn.dataset.subtag);
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    if (sel) {
      sel.value = singleSelectedCategory();
      if (window.UiSelect) window.UiSelect.sync(sel);
    }

    if (window.SiteMotion && resultsEl) window.SiteMotion.observe(resultsEl);
    if (opts.scrollToTitle) {
      U.smoothScrollTo('blog-list-title', 96);
    }
  }

  let activeModalFolio = [];

  function modalContent(post) {
    const meta = derivePostMeta(post);
    const body = post.content || post.excerpt || '';
    const rawImages = Array.isArray(post.images) && post.images.length ? post.images : (post.image ? [post.image] : []);
    const images = rawImages.map(function (s) { return U.sanitizeImageUrl(s); }).filter(function (s) { return s && !U.isPlaceholderCover(s); });
    activeModalFolio = images.map(function (src) {
      return {
        src: src,
        title: post.title || '文章圖版',
        caption: [post.date, post.excerpt].filter(Boolean).join(' · ')
      };
    });
    const showCover = !U.isPlaceholderCover(post.image);
    const timeline = (Array.isArray(post.timeline) ? post.timeline.slice() : []).sort(function (a, b) {
      return post.category === 'glory' ? (U.parseRocTimelineScore(b.time) - U.parseRocTimelineScore(a.time)) : 0;
    });
    const formattedBody = (post.category === 'interview' && body.includes('問：') && body.includes('答：'))
      ? formatQAContent(body)
      : body.split('\n').filter(Boolean).map(function (p) { return '<p>' + U.escapeHtml(p) + '</p>'; }).join('');
    const externalLink = (post.link && post.link !== './blog.html')
      ? U.sanitizeUrl(post.link, { protocols: ['https:', 'http:'], fallback: '' })
      : '';

    return '<div class="stack-sm">' +
      (showCover
        ? '<div class="blog-modal-cover">' +
            '<div class="blog-modal-cover__img">' + U.buildImgTag(post.image, post.title, { preferredWidth: 960, sizes: '(max-width: 860px) 100vw, 760px' }) + '</div>' +
          '</div>'
        : '') +
      '<div class="meta-line">' +
        '<span class="meta-tag meta-tag--' + U.escapeHtml(post.category || 'daily') + '">' + U.escapeHtml(LABELS[post.category] || post.category || '') + '</span>' +
        '<span class="meta-subject">' + U.escapeHtml(meta.subject) + '</span>' +
        '<span class="tabular-nums">' + U.escapeHtml(post.date || '') + '</span>' +
      '</div>' +
      '<h2 id="blog-modal-title">' + U.escapeHtml(post.title) + '</h2>' +
      formattedBody +
      (timeline.length
        ? '<div class="chronicle-list">' +
            timeline.map(function (t) {
              return '<div class="chronicle-item"><div class="chronicle-item__time tabular-nums">' + U.escapeHtml(t.time) + '</div><div><h3>' + U.escapeHtml(t.title) + '</h3><p>' + U.escapeHtml(t.detail) + '</p></div></div>';
            }).join('') +
          '</div>'
        : '') +
      (images.length > 1
        ? '<div class="case-gallery">' +
            images.map(function (src, i) {
              return '<button type="button" data-modal-folio="' + i + '" aria-label="放大文章照片 ' + (i + 1) + '">' +
                U.buildImgTag(src, '文章照片 ' + (i + 1), { preferredWidth: 480, sizes: '200px' }) +
              '</button>';
            }).join('') +
          '</div>'
        : '') +
      (externalLink ? '<div style="margin-top:16px"><a class="button-primary" href="' + U.escapeHtml(externalLink) + '" target="_blank" rel="noopener noreferrer">前往相關連結 ↗</a></div>' : '') +
    '</div>';
  }

  let modalScrollRaf = 0;

  function updateModalScrollState(modal) {
    const targetModal = modal || document.getElementById('blog-lightbox-modal');
    if (!targetModal) return;
    const bodyEl = targetModal.querySelector('.blog-lightbox-body');
    const topbarEl = targetModal.querySelector('.blog-lightbox-topbar');
    const headerEl = targetModal.querySelector('.blog-lightbox-header');
    const progressBar = targetModal.querySelector('.blog-lightbox-progress__bar');
    if (!bodyEl || !topbarEl) return;

    const maxScroll = bodyEl.scrollHeight - bodyEl.clientHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, bodyEl.scrollTop / maxScroll)) : 0;
    if (progressBar) {
      progressBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    }

    const titleEl = bodyEl.querySelector('#blog-modal-title');
    let showHeader = false;
    if (titleEl && bodyEl.scrollTop > 0) {
      const titleRect = titleEl.getBoundingClientRect();
      const topbarRect = topbarEl.getBoundingClientRect();
      showHeader = titleRect.bottom <= topbarRect.bottom + 8;
    }
    topbarEl.classList.toggle('is-scrolled', showHeader);
    if (headerEl) {
      headerEl.setAttribute('aria-hidden', String(!showHeader));
    }
  }

  function scheduleModalScrollUpdate(modal) {
    if (modalScrollRaf) return;
    modalScrollRaf = window.requestAnimationFrame(function () {
      modalScrollRaf = 0;
      updateModalScrollState(modal);
    });
  }

  function ensureModal() {
    let modal = document.getElementById('blog-lightbox-modal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.id = 'blog-lightbox-modal';
    modal.className = 'blog-lightbox-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
      '<div class="blog-lightbox-backdrop" data-close-blog></div>' +
      '<article class="blog-lightbox-panel" role="dialog" aria-modal="true" aria-labelledby="blog-modal-title">' +
        '<div class="blog-lightbox-topbar">' +
          '<div class="blog-lightbox-header" aria-hidden="true">' +
            '<div class="blog-lightbox-header__title"></div>' +
            '<div class="blog-lightbox-header__meta"></div>' +
          '</div>' +
          '<button type="button" class="blog-lightbox-close" data-close-blog aria-label="關閉">×</button>' +
          '<div class="blog-lightbox-progress" aria-hidden="true"><div class="blog-lightbox-progress__bar"></div></div>' +
        '</div>' +
        '<div class="blog-lightbox-body"></div>' +
      '</article>';
    document.body.appendChild(modal);

    const bodyEl = modal.querySelector('.blog-lightbox-body');
    if (bodyEl) {
      bodyEl.addEventListener('scroll', function () {
        scheduleModalScrollUpdate(modal);
      }, { passive: true });
    }

    window.addEventListener('resize', function () {
      if (modal.classList.contains('open')) {
        scheduleModalScrollUpdate(modal);
      }
    });

    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close-blog]')) {
        closeModal();
        return;
      }
      const lbBtn = e.target.closest('[data-modal-folio]');
      if (lbBtn && window.Lightbox && activeModalFolio.length) {
        window.Lightbox.ensureLightbox().open(Number(lbBtn.dataset.modalFolio || 0), activeModalFolio);
      }
    });

    return modal;
  }

  function populateModalTopbar(modal, post, meta) {
    const titleEl = modal.querySelector('.blog-lightbox-header__title');
    const metaEl = modal.querySelector('.blog-lightbox-header__meta');
    if (titleEl) {
      titleEl.textContent = post.title || '';
    }
    if (metaEl) {
      metaEl.innerHTML =
        '<span class="meta-tag meta-tag--' + U.escapeHtml(post.category || 'daily') + '">' + U.escapeHtml(LABELS[post.category] || post.category || '') + '</span>' +
        (post.date ? '<span class="tabular-nums">' + U.escapeHtml(post.date) + '</span>' : '') +
        (meta && meta.subject ? '<span class="blog-lightbox-header__subject">' + U.escapeHtml(meta.subject) + '</span>' : '');
    }
  }

  function openPost(id) {
    const found = sortedPosts().find(function (entry) { return String(entry.post.id) === String(id); });
    if (!found) return;
    setDrawerOpen(false);
    lastTriggerEl = document.activeElement;
    const modal = ensureModal();
    const bodyEl = modal.querySelector('.blog-lightbox-body');
    populateModalTopbar(modal, found.post, found.meta);
    bodyEl.innerHTML = modalContent(found.post);
    bodyEl.scrollTop = 0;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    updateModalScrollState(modal);
    syncBodyLock();
    const closeBtn = modal.querySelector('.blog-lightbox-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    const modal = document.getElementById('blog-lightbox-modal');
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    syncBodyLock();
    if (returnUrl) {
      window.location.href = returnUrl;
      return;
    }
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  function scrollToTopSmooth() {
    window.scrollTo({ top: 0, behavior: U.prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  root.addEventListener('click', function (e) {
    if (e.target.closest('#blog-fab')) {
      const drawer = document.getElementById('blog-drawer');
      setDrawerOpen(!(drawer && drawer.classList.contains('open')));
      return;
    }
    if (e.target.closest('#blog-drawer-apply')) {
      setDrawerOpen(false);
      scrollToTopSmooth();
      return;
    }
    if (e.target.closest('[data-close-blog-drawer]') || e.target.id === 'blog-drawer-backdrop') {
      setDrawerOpen(false);
      return;
    }
    if (e.target.closest('[data-clear-blog-filters]')) {
      selectedCats.clear();
      selectedTags.clear();
      renderResults({ scrollToTitle: window.innerWidth > 980 });
      return;
    }
    const catBtn = e.target.closest('[data-category]');
    if (catBtn) {
      const cat = catBtn.dataset.category || 'all';
      if (cat === 'all') {
        selectedCats.clear();
        selectedTags.clear();
      } else if (selectedCats.has(cat)) {
        selectedCats.delete(cat);
      } else {
        selectedCats.add(cat);
      }
      renderResults({ scrollToTitle: window.innerWidth > 980 });
      return;
    }
    const tagBtn = e.target.closest('[data-subtag]');
    if (tagBtn) {
      const tag = tagBtn.dataset.subtag || '';
      if (selectedTags.has(tag)) selectedTags.delete(tag);
      else if (tag) selectedTags.add(tag);
      renderResults({ scrollToTitle: window.innerWidth > 980 });
      return;
    }
    const openBtn = e.target.closest('[data-open]');
    if (openBtn) {
      openPost(openBtn.dataset.open);
    }
  });

  root.addEventListener('change', function (e) {
    const sel = e.target.closest('#blog-category-select');
    if (!sel) return;
    const val = sel.value || 'all';
    selectedCats.clear();
    selectedTags.clear();
    if (val !== 'all') selectedCats.add(val);
    setDrawerOpen(false);
    renderResults();
    scrollToTopSmooth();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    const lb = document.getElementById('global-lightbox');
    if (lb && lb.classList.contains('open')) return;
    const modal = document.getElementById('blog-lightbox-modal');
    if (modal && modal.classList.contains('open')) {
      closeModal();
      return;
    }
    const drawer = document.getElementById('blog-drawer');
    if (drawer && drawer.classList.contains('open')) {
      setDrawerOpen(false);
      const fab = document.getElementById('blog-fab');
      if (fab && typeof fab.focus === 'function') fab.focus();
    }
  });

  buildShell();
  renderResults();
  const initialId = new URL(location.href).searchParams.get('id');
  if (initialId) setTimeout(function () { openPost(initialId); }, 60);
})();
