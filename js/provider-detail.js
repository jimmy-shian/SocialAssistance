(function () {
  const root = document.getElementById('provider-root');
  if (!root) return;

  const U = window.SiteUtils;
  const id = new URL(location.href).searchParams.get('id');
  const provider = (window.providersData || {})[id];
  const blogPosts = (window.blogContent && Array.isArray(window.blogContent.posts)) ? window.blogContent.posts : [];

  if (!provider) {
    root.innerHTML =
      '<section class="page-masthead">' +
        '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">NOTICE</span><span>NOT FOUND</span></div>' +
        '<h1>找不到此探索場域</h1>' +
        '<p class="page-masthead__lead">連結可能已失效或場域名稱有誤，請回到探索資源頁重新選擇。</p>' +
        '<div style="margin-top:24px"><a class="button-primary" href="./explore.html">回探索資源</a></div>' +
      '</section>';
    return;
  }

  document.title = provider.name + ' | 聽見核心工作室';

  const heroImage = (provider.images && provider.images[0]) || '';
  const timeline = Array.isArray(provider.timeline) ? provider.timeline : [];
  const cases = Array.isArray(provider.cases) ? provider.cases : [];
  const allCaseFolio = [];
  cases.forEach(function (c) {
    (Array.isArray(c.images) ? c.images : []).forEach(function (src) {
      const clean = U.sanitizeImageUrl(src);
      if (clean && allCaseFolio.length < 12) {
        allCaseFolio.push({
          src: clean,
          title: provider.name + '｜' + (c.title || '精選案例'),
          caption: c.summary || '現場探索活動紀錄'
        });
      }
    });
  });

  const returnUrlWithHash = encodeURIComponent(location.href.split('#')[0] + '#interview');
  const gmapUrl = U.buildGoogleMapsUrl(provider);

  function normalize(text) {
    return String(text || '').replace(/[\s。．・,，、]/g, '').replace(/專訪/g, '').toLowerCase();
  }

  function findInterview(item) {
    if (item && item.relatedBlogPostId) {
      return blogPosts.find(function (p) { return String(p.id) === String(item.relatedBlogPostId); });
    }
    const providerKey = normalize(provider.name);
    return blogPosts.find(function (p) {
      return p.category === 'interview' && normalize(p.title).includes(providerKey);
    }) || null;
  }

  function listBlock(title, items) {
    return '<div class="plain-list-block">' +
      '<h3>' + U.escapeHtml(title) + '</h3>' +
      '<ul>' + (items || []).map(function (x) { return '<li>' + U.escapeHtml(x) + '</li>'; }).join('') + '</ul>' +
    '</div>';
  }

  const relatedInterview = timeline.map(findInterview).find(Boolean) || findInterview(null);
  const timelineFolioByStep = timeline.map(function (item, idx) {
    const imgs = Array.isArray(item.images) ? item.images.map(function (s) { return U.sanitizeImageUrl(s); }).filter(Boolean) : [];
    return imgs.map(function (src) {
      return {
        src: src,
        title: provider.name + '｜' + String(idx + 1).padStart(2, '0') + ' ' + (item.title || '課程步驟'),
        caption: item.detail || ''
      };
    });
  });

  root.innerHTML =
    '<div class="drawer-backdrop" id="provider-drawer-backdrop"></div>' +
    '<div class="provider-layout">' +
      '<aside class="side-panel mobile-drawer-panel" id="provider-drawer" aria-label="場域資訊與章節導覽">' +
        '<div class="drawer-handle" aria-hidden="true"></div>' +
        '<div class="drawer-header">' +
          '<strong>場域導覽與資訊</strong>' +
          '<button type="button" class="drawer-close-btn" id="provider-drawer-close" aria-label="關閉導覽">關閉</button>' +
        '</div>' +
        '<a class="button-text" href="./explore.html">← 回探索資源</a>' +
        '<h2 style="margin-top:16px">' + U.escapeHtml(provider.name) + '</h2>' +
        '<dl class="info-list">' +
          '<div><dt>類別</dt><dd>' + U.escapeHtml(provider.category || '-') + '</dd></div>' +
          '<div><dt>地區</dt><dd>' + U.escapeHtml(provider.location || '-') + '</dd></div>' +
          (provider.address ? '<div><dt>地址</dt><dd>' + U.escapeHtml(provider.address) + '</dd></div>' : '') +
          (provider.schedule ? '<div><dt>時段</dt><dd>' + U.escapeHtml(provider.schedule) + '</dd></div>' : '') +
        '</dl>' +
        '<nav class="anchor-list" aria-label="頁內導覽">' +
          '<a href="#intro" class="smooth-scroll-link">場域介紹</a>' +
          '<a href="#outcomes" class="smooth-scroll-link">學習收穫</a>' +
          '<a href="#timeline" class="smooth-scroll-link">課程安排</a>' +
          (relatedInterview ? '<a href="#interview" class="smooth-scroll-link">人物專訪</a>' : '') +
          '<a href="#cases" class="smooth-scroll-link">精選案例</a>' +
        '</nav>' +
        (gmapUrl ? '<a class="button-primary" style="width:100%" href="' + U.escapeHtml(gmapUrl) + '" target="_blank" rel="noopener noreferrer">開啟 Google 地圖 ↗</a>' : '') +
      '</aside>' +
      '<article>' +
        '<nav class="breadcrumbs" aria-label="麵包屑"><a href="./explore.html">探索資源</a> / ' + U.escapeHtml(provider.name) + '</nav>' +
        '<header class="provider-hero" id="intro">' +
          '<div>' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">FIELD</span><span>' + U.escapeHtml(provider.category || 'PARTNER') + '</span></div>' +
            '<h1>' + U.escapeHtml(provider.name) + '</h1>' +
            '<p class="editorial-lead">' + U.escapeHtml(provider.description || '') + '</p>' +
          '</div>' +
          '<div class="provider-hero__frame">' +
            '<button type="button" class="photo-zoom-trigger provider-hero__image" id="provider-hero-image" aria-label="開啟場域雜誌圖版">' +
              U.buildImgTag(heroImage, provider.name, { priority: true, preferredWidth: 960, sizes: '(max-width: 980px) 100vw, 40vw' }) +
              '<span class="photo-zoom-badge">放大檢視 ↗</span>' +
            '</button>' +
          '</div>' +
        '</header>' +

        '<section class="content-band" id="outcomes">' +
          '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">01</span><span>OUTCOMES</span></div>' +
          '<h2>這趟體驗會帶走什麼</h2>' +
          '<div class="three-column-list" style="margin-top:20px">' +
            listBlock('知道', provider.know) +
            listBlock('學會', provider.learn) +
            listBlock('帶走', provider.gain) +
          '</div>' +
        '</section>' +

        '<section class="content-band" id="timeline">' +
          '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">02</span><span>SCHEDULE</span></div>' +
          '<h2>課程安排</h2>' +
          '<div class="flow-list" style="margin-top:20px">' +
            timeline.map(function (item, index) {
              const stepFolio = timelineFolioByStep[index] || [];
              return '<article class="flow-item">' +
                '<div class="flow-step">' +
                  '<strong class="tabular-nums">' + String(index + 1).padStart(2, '0') + '</strong>' +
                '</div>' +
                '<div>' +
                  '<h3>' + U.escapeHtml(item.title || '') + '</h3>' +
                  '<p>' + U.escapeHtml(item.detail || '') + '</p>' +
                  (stepFolio.length
                    ? '<div class="timeline-media-grid">' +
                        stepFolio.slice(0, 3).map(function (entry, i) {
                          return '<button type="button" data-step-idx="' + index + '" data-img-idx="' + i + '" aria-label="查看步驟照片 ' + (i + 1) + '">' +
                            U.buildImgTag(entry.src, item.title || '課程照片', { preferredWidth: 480, sizes: '(max-width: 980px) 50vw, 20vw' }) +
                          '</button>';
                        }).join('') +
                      '</div>'
                    : '') +
                '</div>' +
              '</article>';
            }).join('') +
          '</div>' +
        '</section>' +

        (relatedInterview
          ? '<section class="content-band" id="interview">' +
              '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">03</span><span>INTERVIEW</span></div>' +
              '<h2>人物專訪</h2>' +
              '<article class="article-row">' +
                '<a class="article-row__image" href="./blog.html?id=' + encodeURIComponent(relatedInterview.id) + '&from=' + returnUrlWithHash + '">' +
                  U.buildImgTag(relatedInterview.image, relatedInterview.title, { preferredWidth: 480, sizes: '220px' }) +
                '</a>' +
                '<div>' +
                  '<div class="meta-line"><span class="meta-tag">人物專訪</span><span class="tabular-nums">' + U.escapeHtml(relatedInterview.date || '') + '</span></div>' +
                  '<h3><a class="provider-interview-link" href="./blog.html?id=' + encodeURIComponent(relatedInterview.id) + '&from=' + returnUrlWithHash + '">' + U.escapeHtml(relatedInterview.title) + '</a></h3>' +
                  '<p class="line-clamp-3">' + U.escapeHtml(relatedInterview.excerpt || relatedInterview.content || '') + '</p>' +
                  '<a class="button-text" href="./blog.html?id=' + encodeURIComponent(relatedInterview.id) + '&from=' + returnUrlWithHash + '">閱讀專訪 →</a>' +
                '</div>' +
              '</article>' +
            '</section>'
          : '') +

        '<section class="content-band" id="cases" style="border-bottom:0">' +
          '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">04</span><span>CASES</span></div>' +
          '<h2>精選案例與現場相簿</h2>' +
          cases.map(function (c) {
            return '<div style="margin-top:16px"><h3>' + U.escapeHtml(c.title) + '</h3>' + (c.summary ? '<p>' + U.escapeHtml(c.summary) + '</p>' : '') + '</div>';
          }).join('') +
          (allCaseFolio.length
            ? '<div class="case-gallery">' +
                allCaseFolio.map(function (entry, i) {
                  return '<button type="button" data-case-idx="' + i + '" aria-label="檢視案例照片 ' + (i + 1) + '">' +
                    U.buildImgTag(entry.src, provider.name + ' 案例照片 ' + (i + 1), { preferredWidth: 480, sizes: '(max-width: 980px) 50vw, 20vw' }) +
                  '</button>';
                }).join('') +
              '</div>'
            : '') +
        '</section>' +
      '</article>' +
    '</div>' +
    '<div class="floating-drawer-bar">' +
      (gmapUrl ? '<a class="floating-fab floating-fab--secondary" href="' + U.escapeHtml(gmapUrl) + '" target="_blank" rel="noopener noreferrer">地圖 ↗</a>' : '') +
      '<button type="button" class="floating-fab" id="provider-fab" aria-expanded="false" aria-controls="provider-drawer">導覽</button>' +
    '</div>';

  const drawer = document.getElementById('provider-drawer');
  const backdrop = document.getElementById('provider-drawer-backdrop');
  const fab = document.getElementById('provider-fab');
  const closeBtn = document.getElementById('provider-drawer-close');

  function setDrawerOpen(open) {
    if (!drawer) return;
    drawer.classList.toggle('open', open);
    if (backdrop) backdrop.classList.toggle('open', open);
    if (fab) fab.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('modal-open', open);
  }

  if (fab) fab.addEventListener('click', function () { setDrawerOpen(!drawer.classList.contains('open')); });
  if (closeBtn) closeBtn.addEventListener('click', function () { setDrawerOpen(false); });
  if (backdrop) backdrop.addEventListener('click', function () { setDrawerOpen(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer && drawer.classList.contains('open')) {
      setDrawerOpen(false);
    }
  });

  root.addEventListener('click', function (e) {
    const stepBtn = e.target.closest('[data-step-idx]');
    if (stepBtn && window.Lightbox) {
      const stepIdx = Number(stepBtn.dataset.stepIdx || 0);
      const imgIdx = Number(stepBtn.dataset.imgIdx || 0);
      window.Lightbox.ensureLightbox().open(imgIdx, timelineFolioByStep[stepIdx] || []);
      return;
    }
    const caseBtn = e.target.closest('[data-case-idx]');
    if (caseBtn && window.Lightbox) {
      window.Lightbox.ensureLightbox().open(Number(caseBtn.dataset.caseIdx || 0), allCaseFolio);
      return;
    }
    const anchor = e.target.closest('.smooth-scroll-link');
    if (anchor) {
      e.preventDefault();
      setDrawerOpen(false);
      U.smoothScrollTo(anchor.getAttribute('href').slice(1), 88);
    }
  });

  const heroBtn = document.getElementById('provider-hero-image');
  if (heroBtn && heroImage && window.Lightbox) {
    const heroFolio = (provider.images || [heroImage]).map(function (src) {
      return {
        src: src,
        title: provider.name,
        caption: provider.description || ''
      };
    });
    heroBtn.addEventListener('click', function () {
      window.Lightbox.ensureLightbox().open(0, heroFolio);
    });
  }

  if (location.hash) {
    setTimeout(function () {
      U.smoothScrollTo(location.hash.slice(1), 88);
    }, 100);
  }

  if (window.SiteMotion) window.SiteMotion.observe(root);
})();
