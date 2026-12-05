(function () {
  const root = document.getElementById('explore-root');
  if (!root) return;

  const U = window.SiteUtils;
  const TAGS = ['自立', '職業', '親子', '冒險', '農業', '美感', '口語', '科技'];
  let state = { keyword: '', category: '', location: '', tag: '' };
  let searchTimer = null;

  function allProviders() {
    return Object.entries(window.providersData || {}).map(function (entry) {
      const id = entry[0];
      const p = entry[1] || {};
      return Object.assign({ id: id }, p, { id: p.id || id });
    });
  }

  function uniqueValues(extractor) {
    return Array.from(new Set(allProviders().map(extractor).filter(Boolean)));
  }

  function matches(p) {
    const text = [
      p.name, p.category, p.location, p.address, p.description,
      ...(p.know || []), ...(p.learn || []), ...(p.gain || [])
    ].join(' ').toLowerCase();
    const kw = state.keyword.trim().toLowerCase();
    const locPrefix = String(p.location || '').split(/\s+/)[0];
    return (!kw || text.includes(kw)) &&
      (!state.category || p.category === state.category) &&
      (!state.location || locPrefix === state.location || p.location === state.location) &&
      (!state.tag || text.includes(state.tag.toLowerCase()));
  }

  function providerCard(p) {
    const image = (p.images && p.images[0]) || '';
    const detailHref = './provider.html?id=' + encodeURIComponent(p.id);
    const gmapUrl = U.buildGoogleMapsUrl(p);
    return '<article class="resource-item" data-id="' + U.escapeHtml(p.id) + '">' +
      '<a class="resource-item__image" href="' + detailHref + '">' +
        U.buildImgTag(image, p.name, { preferredWidth: 640, sizes: '(max-width: 980px) 100vw, 35vw' }) +
      '</a>' +
      '<div class="meta-line">' +
        '<span class="meta-tag">' + U.escapeHtml(p.category || '探索資源') + '</span>' +
        '<span>' + U.escapeHtml(p.location || '') + '</span>' +
      '</div>' +
      '<h3><a href="' + detailHref + '">' + U.escapeHtml(p.name) + '</a></h3>' +
      '<p class="line-clamp-3">' + U.escapeHtml(p.description || '') + '</p>' +
      '<div class="resource-item__actions">' +
        '<a class="button-text" href="' + detailHref + '">進入場域 →</a>' +
        (gmapUrl ? '<a class="button-text" href="' + U.escapeHtml(gmapUrl) + '" target="_blank" rel="noopener noreferrer">Google 地圖 ↗</a>' : '') +
      '</div>' +
    '</article>';
  }

  function activeFiltersList() {
    const items = [];
    const kw = state.keyword.trim();
    if (kw) items.push({ key: 'keyword', label: '關鍵字：' + kw });
    if (state.category) items.push({ key: 'category', label: '類別：' + state.category });
    if (state.location) items.push({ key: 'location', label: '地區：' + state.location });
    if (state.tag) items.push({ key: 'tag', label: '標籤：' + state.tag });
    return items;
  }

  function buildShell() {
    const cats = uniqueValues(function (p) { return p.category; });
    const locs = uniqueValues(function (p) { return String(p.location || '').split(/\s+/)[0]; });

    root.innerHTML =
      '<div class="explore-mobile-bar">' +
        '<button type="button" class="explore-mobile-toggle" id="explore-filter-toggle" aria-expanded="false" aria-controls="explore-drawer">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="10" y1="18" x2="14" y2="18"/></svg>' +
          '<span>篩選條件</span>' +
          '<span class="explore-mobile-badge hidden" id="explore-filter-badge">0</span>' +
          '<svg class="explore-mobile-toggle__arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>' +
        '</button>' +
        '<div class="explore-mobile-bar__meta">' +
          '<span class="explore-mobile-count tabular-nums" id="explore-mobile-count"></span>' +
          '<button type="button" class="explore-quick-reset hidden" id="explore-quick-reset">重設</button>' +
        '</div>' +
      '</div>' +
      '<div class="resource-layout">' +
        '<aside class="side-panel resource-filters explore-filter-panel" id="explore-drawer" aria-label="探索場域篩選條件">' +
          '<div class="explore-filter-panel__inner">' +
            '<div class="explore-filter-panel__surface">' +
              '<h2>篩選條件</h2>' +
              '<div id="resource-filter-body">' +
                '<div class="field-stack">' +
                  '<div class="filter-group filter-group--keyword">' +
                    '<label for="resource-keyword">關鍵字</label>' +
                    '<input id="resource-keyword" type="search" placeholder="輸入場域、產業或能力">' +
                  '</div>' +
                  '<div class="filter-group filter-group--category">' +
                    '<label for="resource-category">產業類別</label>' +
                    '<select id="resource-category">' +
                      '<option value="">全部類別</option>' +
                      cats.map(function (c) { return '<option value="' + U.escapeHtml(c) + '">' + U.escapeHtml(c) + '</option>'; }).join('') +
                    '</select>' +
                  '</div>' +
                  '<div class="filter-group filter-group--location">' +
                    '<label for="resource-location">地區</label>' +
                    '<select id="resource-location">' +
                      '<option value="">全部地區</option>' +
                      locs.map(function (l) { return '<option value="' + U.escapeHtml(l) + '">' + U.escapeHtml(l) + '</option>'; }).join('') +
                    '</select>' +
                  '</div>' +
                  '<div class="filter-group filter-group--tags">' +
                    '<label>服務與主題標籤</label>' +
                    '<div class="chip-list" id="resource-tags">' +
                      TAGS.map(function (t) {
                        return '<button class="chip" type="button" data-tag="' + U.escapeHtml(t) + '" aria-pressed="false">' + U.escapeHtml(t) + '</button>';
                      }).join('') +
                    '</div>' +
                  '</div>' +
                  '<div class="explore-filter-actions">' +
                    '<button type="button" class="button-primary explore-filter-apply" id="explore-drawer-apply">套用並收合</button>' +
                    '<button class="button-secondary" type="button" id="resource-reset">清除全部條件</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</aside>' +
        '<section id="resource-results-section">' +
          '<div id="explore-active-filters" class="active-filters-bar hidden" aria-label="已套用篩選條件"></div>' +
          '<div class="blog-list-heading">' +
            '<h2 id="resource-count" class="tabular-nums" style="margin:0"></h2>' +
            '<span class="text-muted" style="font-size:14px">附場域介紹與 Google 地圖連結</span>' +
          '</div>' +
          '<div class="resource-grid" id="resource-grid" aria-live="polite"></div>' +
        '</section>' +
      '</div>' +
      '<div class="explore-floating-bar" id="explore-floating-bar">' +
        '<button type="button" class="floating-fab" id="explore-floating-fab" aria-controls="explore-drawer" aria-expanded="false">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="7" y1="12" x2="17" y2="12"/><line x1="10" y1="18" x2="14" y2="18"/></svg>' +
          '<span>篩選條件</span>' +
          '<span class="floating-fab__badge hidden" id="explore-floating-badge">0</span>' +
        '</button>' +
      '</div>';

    window.UiSelect?.init(root);
    bindOnce();
    renderResults();
  }

  function renderResults() {
    const list = allProviders().filter(matches);
    const countEl = document.getElementById('resource-count');
    const mobileCountEl = document.getElementById('explore-mobile-count');
    const gridEl = document.getElementById('resource-grid');
    const badgeEl = document.getElementById('explore-filter-badge');
    const floatingBadgeEl = document.getElementById('explore-floating-badge');
    const quickResetBtn = document.getElementById('explore-quick-reset');
    const activeFiltersEl = document.getElementById('explore-active-filters');
    const activeItems = activeFiltersList();
    const activeCount = activeItems.length;

    if (countEl) countEl.textContent = list.length + ' 個探索場域';
    if (mobileCountEl) mobileCountEl.textContent = list.length + ' 個場域';
    if (badgeEl) {
      badgeEl.textContent = String(activeCount);
      badgeEl.classList.toggle('hidden', activeCount === 0);
    }
    if (floatingBadgeEl) {
      floatingBadgeEl.textContent = String(activeCount);
      floatingBadgeEl.classList.toggle('hidden', activeCount === 0);
    }
    if (quickResetBtn) {
      quickResetBtn.classList.toggle('hidden', activeCount === 0);
    }
    if (activeFiltersEl) {
      activeFiltersEl.classList.toggle('hidden', activeCount === 0);
      activeFiltersEl.innerHTML = activeItems.map(function (item) {
        return '<button type="button" class="active-filter-chip" data-clear-filter="' + U.escapeHtml(item.key) + '" aria-label="移除條件 ' + U.escapeHtml(item.label) + '">' +
          '<span>' + U.escapeHtml(item.label) + '</span>' +
          '<span class="active-filter-chip__remove" aria-hidden="true">×</span>' +
        '</button>';
      }).join('');
    }
    if (gridEl) {
      gridEl.innerHTML = list.length
        ? list.map(providerCard).join('')
        : '<p class="text-muted" style="padding:24px 0">沒有符合條件的場域，請放寬關鍵字或清除條件後再試。</p>';
      if (window.SiteMotion) window.SiteMotion.observe(gridEl);
    }

    document.querySelectorAll('#resource-tags [data-tag]').forEach(function (btn) {
      const active = state.tag === btn.dataset.tag;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function bindOnce() {
    const kwInput = document.getElementById('resource-keyword');
    const catSelect = document.getElementById('resource-category');
    const locSelect = document.getElementById('resource-location');
    const tagsEl = document.getElementById('resource-tags');
    const resetBtn = document.getElementById('resource-reset');
    const quickResetBtn = document.getElementById('explore-quick-reset');
    const activeFiltersEl = document.getElementById('explore-active-filters');
    const drawer = document.getElementById('explore-drawer');
    const mobileBar = root.querySelector('.explore-mobile-bar');
    const floatingBar = document.getElementById('explore-floating-bar');
    const floatingFab = document.getElementById('explore-floating-fab');
    const toggleBtn = document.getElementById('explore-filter-toggle');
    const applyBtn = document.getElementById('explore-drawer-apply');
    let settleTimer = null;
    let onDrawerTransitionEnd = null;
    let fabTicking = false;

    function updateFloatingFilterBar() {
      fabTicking = false;
      if (!floatingBar || !mobileBar) return;
      const isNarrow = window.innerWidth <= 980;
      const drawerOpen = Boolean(drawer && drawer.classList.contains('open'));
      const anchorEl = drawerOpen ? drawer : mobileBar;
      const rect = anchorEl.getBoundingClientRect();
      const show = isNarrow && rect.bottom < 72;
      floatingBar.classList.toggle('is-visible', show);
    }

    function onFilterScroll() {
      if (!fabTicking) {
        fabTicking = true;
        window.requestAnimationFrame(updateFloatingFilterBar);
      }
    }

    function clearSettle() {
      if (settleTimer) {
        clearTimeout(settleTimer);
        settleTimer = null;
      }
      if (onDrawerTransitionEnd && drawer) {
        drawer.removeEventListener('transitionend', onDrawerTransitionEnd);
        onDrawerTransitionEnd = null;
      }
    }

    function markSettled() {
      clearSettle();
      if (drawer && drawer.classList.contains('open')) {
        drawer.classList.add('is-settled');
      }
    }

    function setDrawerOpen(open, options) {
      if (!drawer) return;
      const opts = options || {};
      clearSettle();
      drawer.classList.remove('is-settled');
      drawer.classList.toggle('open', open);
      if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(open));
      if (floatingFab) floatingFab.setAttribute('aria-expanded', String(open));
      updateFloatingFilterBar();
      if (!open) {
        window.UiSelect?.closeAll();
        if (opts.restoreFocus && toggleBtn) toggleBtn.focus();
        return;
      }
      if (U.prefersReducedMotion()) {
        drawer.classList.add('is-settled');
        return;
      }
      onDrawerTransitionEnd = function (e) {
        if (e.target === drawer && e.propertyName === 'grid-template-rows') {
          markSettled();
        }
      };
      drawer.addEventListener('transitionend', onDrawerTransitionEnd);
      settleTimer = setTimeout(markSettled, 320);
    }

    function resetAllFilters() {
      clearTimeout(searchTimer);
      state = { keyword: '', category: '', location: '', tag: '' };
      if (kwInput) kwInput.value = '';
      if (catSelect) catSelect.value = '';
      if (locSelect) locSelect.value = '';
      window.UiSelect?.syncAll(root);
      renderResults();
    }

    if (toggleBtn) toggleBtn.addEventListener('click', function () { setDrawerOpen(!drawer.classList.contains('open')); });
    if (floatingFab) {
      floatingFab.addEventListener('click', function () {
        setDrawerOpen(true);
        if (mobileBar) U.smoothScrollTo(mobileBar, 76);
      });
    }
    if (applyBtn) {
      applyBtn.addEventListener('click', function () {
        setDrawerOpen(false, { restoreFocus: true });
        const resultsSection = document.getElementById('resource-results-section');
        if (resultsSection) U.smoothScrollTo(resultsSection, 84);
      });
    }
    window.addEventListener('scroll', onFilterScroll, { passive: true });
    window.addEventListener('resize', onFilterScroll, { passive: true });
    updateFloatingFilterBar();
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer && drawer.classList.contains('open')) {
        setDrawerOpen(false, { restoreFocus: true });
      }
    });

    if (kwInput) {
      kwInput.addEventListener('input', function () {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          state.keyword = kwInput.value;
          renderResults();
        }, 120);
      });
    }

    if (catSelect) {
      catSelect.addEventListener('change', function () {
        state.category = catSelect.value;
        renderResults();
      });
    }

    if (locSelect) {
      locSelect.addEventListener('change', function () {
        state.location = locSelect.value;
        renderResults();
      });
    }

    if (tagsEl) {
      tagsEl.addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-tag]');
        if (!btn) return;
        state.tag = state.tag === btn.dataset.tag ? '' : btn.dataset.tag;
        renderResults();
      });
    }

    if (activeFiltersEl) {
      activeFiltersEl.addEventListener('click', function (e) {
        const chip = e.target.closest('[data-clear-filter]');
        if (!chip) return;
        const key = chip.dataset.clearFilter;
        if (key === 'keyword') {
          clearTimeout(searchTimer);
          state.keyword = '';
          if (kwInput) kwInput.value = '';
        } else if (key === 'category') {
          state.category = '';
          if (catSelect) {
            catSelect.value = '';
            window.UiSelect?.sync(catSelect);
          }
        } else if (key === 'location') {
          state.location = '';
          if (locSelect) {
            locSelect.value = '';
            window.UiSelect?.sync(locSelect);
          }
        } else if (key === 'tag') {
          state.tag = '';
        }
        renderResults();
      });
    }

    if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);
    if (quickResetBtn) quickResetBtn.addEventListener('click', resetAllFilters);
  }

  buildShell();
})();
