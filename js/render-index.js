(function () {
  const root = document.getElementById('home-root');
  if (!root) return;

  const U = window.SiteUtils;
  const site = window.siteContent || {};
  const services = window.servicesContent || {};
  const about = window.aboutContent || {};
  const blog = window.blogContent || {};
  const providers = window.providersData || {};

  function rowText(item) {
    if (typeof item === 'string') return { text: item, href: '' };
    return {
      text: (item && (item.text || item.title)) || '',
      href: (item && item.href) || ''
    };
  }

  function extractHeadlineStat(text) {
    const raw = String(text || '');
    const m = raw.match(/(\d+\+?)/);
    if (!m) return { figure: raw, desc: '' };
    const hasOver = raw.includes('超過') && !m[1].endsWith('+');
    return {
      figure: m[1] + (hasOver ? '+' : ''),
      desc: raw
    };
  }

  function cleanStageTitle(title) {
    return String(title || '').replace(/^\s*\d+\.\s*/, '');
  }

  const hero = site.hero || {};
  const rawSlides = Array.isArray(hero.slides) && hero.slides.length
    ? hero.slides
    : [{ img: './img/主頁/主頁大照片/DJI_20250327_091156_736.webp', alt: '現場活動紀錄' }];

  const slides = rawSlides.map(function (s) {
    return {
      img: s.img,
      alt: s.alt || '現場活動紀錄'
    };
  });

  const heroFolioItems = slides.map(function (s) {
    return {
      src: s.img,
      title: s.alt,
      caption: '聽見核心工作室真實場域體驗紀錄'
    };
  });

  const heroInfoLines = String(hero.info || '')
    .split(/<br\s*\/?>|\r?\n/i)
    .map(function (s) { return U.stripTags(s).trim(); })
    .filter(Boolean);

  const heroButtons = Array.isArray(hero.buttons) && hero.buttons.length
    ? hero.buttons
    : [
        { text: '開始探索', link: './explore.html', style: 'primary' },
        { text: '了解理念', link: '#about', style: 'outline' }
      ];

  const buttonsHtml = heroButtons.map(function (btn) {
    const label = U.escapeHtml((btn && btn.text) || '');
    if (!label) return '';
    const href = U.sanitizeUrl(btn && btn.link, { fallback: './explore.html' });
    const cls = btn && btn.style === 'primary' ? 'button-primary' : 'button-secondary';
    return '<a class="' + cls + '" href="' + U.escapeHtml(href) + '">' + label + '</a>';
  }).filter(Boolean).join('');

  const serviceItems = Array.isArray(services.items) ? services.items : [];
  const model = Array.isArray(about.model) ? about.model : [];
  const achievements = Array.isArray(about.achievements) ? about.achievements : [];

  const featuredProviders = Object.entries(providers)
    .map(function (entry) {
      const key = entry[0];
      const val = entry[1];
      return val ? Object.assign({ id: key }, val, { id: val.id || key }) : null;
    })
    .filter(function (p) { return p && p.featuredOnIndex === true; })
    .slice(0, 4);

  const leadProvider = featuredProviders[0] || null;
  const sideProviders = featuredProviders.slice(1, 4);

  const categoryLabels = { daily: '聽見日常', news: '重要通知', interview: '人物專訪', glory: '榮耀時刻' };
  const recentPosts = (Array.isArray(blog.posts) ? blog.posts : [])
    .filter(function (p) { return p && p.category !== 'glory'; })
    .map(function (p, idx) { return { post: p, idx: idx, score: U.parseDateScore(p.date) }; })
    .sort(function (a, b) { return (b.score - a.score) || (a.idx - b.idx); })
    .slice(0, 2)
    .map(function (x) { return x.post; });

  const leadProviderHtml = leadProvider
    ? '<a class="featured-lead featured-card-link" href="./provider.html?id=' + encodeURIComponent(leadProvider.id) + '">' +
        '<div class="featured-lead__media">' +
          U.buildImgTag((leadProvider.images && leadProvider.images[0]) || '', leadProvider.name, { preferredWidth: 960, sizes: '(max-width: 980px) 100vw, 55vw' }) +
        '</div>' +
        '<div>' +
          '<div class="meta-line"><span class="meta-tag">' + U.escapeHtml(leadProvider.category || '探索場域') + '</span><span>' + U.escapeHtml(leadProvider.location || '') + '</span></div>' +
          '<h3>' + U.escapeHtml(leadProvider.name) + '</h3>' +
          '<p class="line-clamp-3">' + U.escapeHtml(leadProvider.description || '') + '</p>' +
          '<span class="button-text">走進場域紀錄 →</span>' +
        '</div>' +
      '</a>'
    : '';

  const sideProvidersHtml = sideProviders.length
    ? '<div class="featured-list">' +
        sideProviders.map(function (p) {
          const thumb = (p.images && p.images[0]) || '';
          const href = './provider.html?id=' + encodeURIComponent(p.id);
          return '<a class="featured-list__item featured-card-link" href="' + href + '">' +
            '<span class="featured-list__thumb">' +
              U.buildImgTag(thumb, p.name, { preferredWidth: 480, sizes: '120px' }) +
            '</span>' +
            '<div>' +
              '<div class="meta-line"><span class="meta-tag">' + U.escapeHtml(p.category || '場域') + '</span><span>' + U.escapeHtml(p.location || '') + '</span></div>' +
              '<h3>' + U.escapeHtml(p.name) + '</h3>' +
              '<p class="line-clamp-2">' + U.escapeHtml(p.description || '') + '</p>' +
            '</div>' +
          '</a>';
        }).join('') +
      '</div>'
    : '';

  const totalStr = String(slides.length).padStart(2, '0');

  root.innerHTML =
    '<section class="home-hero">' +
      '<img class="editorial-art editorial-art--hero-canopy" src="./img/art/decor-tree-climb.webp" alt="" aria-hidden="true" loading="lazy" decoding="async">' +
      '<div class="container-wide home-hero__grid">' +
        '<div class="home-hero__copy">' +
          '<div class="home-hero__kicker">' +
            '<span>' + U.escapeHtml(hero.label || 'SOUND CORE STUDIO') + '</span>' +
            '<strong>CHIAYI · FIELD JOURNAL</strong>' +
          '</div>' +
          '<div>' +
            '<h1 class="home-hero__title">' + U.formatMultiline(hero.title || '孩子成長路上的\n陪跑者') + '</h1>' +
            '<p class="home-hero__subtitle">' + U.escapeHtml(hero.subtitle || '聽見、看見、感受每個孩子的需求，提供環境探索嘗試機會') + '</p>' +
            '<div class="action-row">' + buttonsHtml + '</div>' +
          '</div>' +
          '<div class="home-hero__facts">' +
            '<div class="home-hero__fact"><span>CONTACT</span>' + U.escapeHtml(heroInfoLines[0] || '0988-368-450') + '</div>' +
            '<div class="home-hero__fact"><span>FOCUS</span>' + U.escapeHtml(heroInfoLines[1] || '專業探索課程設計') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="home-hero__media">' +
          '<figure class="home-hero__figure" id="hero-carousel">' +
            '<div class="home-hero__frame hero-carousel__stage">' +
              '<button type="button" class="photo-zoom-trigger hero-carousel__open" id="home-hero-folio-trigger" aria-label="開啟雜誌圖版檢視器">' +
                slides.map(function (s, i) {
                  return '<div class="hero-carousel__slide' + (i === 0 ? ' is-active' : '') + '" data-hero-slide="' + i + '">' +
                    U.buildImgTag(s.img, s.alt, { priority: i === 0, preferredWidth: 1440, sizes: '(max-width: 980px) 100vw, 58vw' }) +
                  '</div>';
                }).join('') +
                '<span class="photo-zoom-badge">點擊放大檢視 ↗</span>' +
              '</button>' +
            '</div>' +
            '<div class="hero-progress-track" aria-hidden="true"><div class="hero-progress-fill" id="hero-progress-fill"></div></div>' +
            '<figcaption class="home-hero__caption">' +
              '<div class="hero-carousel__meta">' +
                '<span class="hero-carousel__title" id="hero-slide-title">' + U.escapeHtml(slides[0].alt) + '</span>' +
              '</div>' +
              '<div class="hero-carousel__controls">' +
                '<span class="hero-carousel__count tabular-nums" id="hero-slide-count">01 / ' + totalStr + '</span>' +
                '<button type="button" class="hero-carousel__nav" id="hero-prev" aria-label="上一張照片">&#8249;</button>' +
                '<button type="button" class="hero-carousel__nav" id="hero-next" aria-label="下一張照片">&#8250;</button>' +
              '</div>' +
            '</figcaption>' +
          '</figure>' +
          '<div class="editorial-vertical-tag" aria-hidden="true">在真實場域裡練習站穩</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="editorial-section editorial-section--art" id="about">' +
      '<img class="editorial-art editorial-art--sprout-left" src="./img/art/decor-sprout-forest.webp" alt="" aria-hidden="true" loading="lazy" decoding="async">' +
      '<div class="container-wide">' +
        '<div class="editorial-head">' +
          '<div>' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">01</span><span>PHILOSOPHY &amp; MODEL</span></div>' +
            '<h2>陪伴理念與四階段路徑</h2>' +
          '</div>' +
          '<a class="button-text" href="./about.html">認識團隊與 SDGs →</a>' +
        '</div>' +
        '<div class="manifesto-grid">' +
          '<div class="manifesto-copy">' +
            '<h3>' + U.formatMultiline((site.philosophy && site.philosophy.title) || '在真實場域裡\n練習把自己站穩') + '</h3>' +
            '<p class="editorial-lead">' + U.escapeHtml((site.philosophy && site.philosophy.content) || about.lead || '') + '</p>' +
            '<blockquote class="manifesto-quote">每個孩子都有無限可能，在成年自立之前，需要長期且有系統的探索陪伴。</blockquote>' +
            '<a class="button-secondary" href="./about.html#team">認識工作室團隊</a>' +
          '</div>' +
          '<div class="model-ledger" id="about-model">' +
            model.map(function (item, idx) {
              return '<article class="model-row">' +
                '<div class="model-row__num tabular-nums">' + String(idx + 1).padStart(2, '0') + '</div>' +
                '<div>' +
                  '<h3>' + U.escapeHtml(cleanStageTitle(item.title)) + '</h3>' +
                  '<p>' + U.escapeHtml(item.desc || '') + '</p>' +
                '</div>' +
              '</article>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="editorial-section editorial-section--band">' +
      '<div class="container-wide">' +
        '<div class="editorial-head">' +
          '<div>' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">02</span><span>SERVICES</span></div>' +
            '<h2>五項核心體驗與陪伴服務</h2>' +
          '</div>' +
          '<a class="button-text" href="./services.html">完整服務介紹 →</a>' +
        '</div>' +
        '<div class="service-directory">' +
          serviceItems.map(function (item, i) {
            return '<a class="service-directory__row" href="./services.html#service-' + (i + 1) + '">' +
              '<span class="service-directory__num tabular-nums">' + String(i + 1).padStart(2, '0') + '</span>' +
              '<span class="service-directory__title">' + U.escapeHtml(item.title) + '</span>' +
              '<p class="service-directory__desc line-clamp-2">' + U.escapeHtml(item.desc || '') + '</p>' +
              '<span class="service-directory__thumb">' + U.buildImgTag(item.image, item.title, { preferredWidth: 480, sizes: '160px' }) + '</span>' +
              '<span class="service-directory__arrow" aria-hidden="true">→</span>' +
            '</a>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="editorial-section editorial-section--art" id="featured-providers">' +
      '<img class="editorial-art editorial-art--canopy-right" src="./img/art/decor-tree-climb.webp" alt="" aria-hidden="true" loading="lazy" decoding="async">' +
      '<div class="container-wide">' +
        '<div class="editorial-head">' +
          '<div>' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">03</span><span>FIELD PARTNERS</span></div>' +
            '<h2>走進在地職人與真實場域</h2>' +
          '</div>' +
          '<a class="button-text" href="./explore.html">探索全部場域 →</a>' +
        '</div>' +
        (featuredProviders.length
          ? '<div class="featured-grid">' + leadProviderHtml + sideProvidersHtml + '</div>'
          : '<p class="text-muted">目前尚無精選場域，請前往探索資源頁瀏覽全部合作夥伴。</p>') +
      '</div>' +
    '</section>' +

    (achievements.length
      ? '<section class="editorial-section editorial-section--dark" id="achievements">' +
          '<div class="container-wide">' +
            '<div class="editorial-head">' +
              '<div>' +
                '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">04</span><span>RECORDS</span></div>' +
                '<h2>' + U.escapeHtml(about.achievementsTitle || '歷年服務累積') + '</h2>' +
              '</div>' +
              '<a class="button-text" style="color:var(--on-dark);border-bottom-color:rgba(245,242,235,0.4)" href="./about.html#glory">查看榮耀時刻 →</a>' +
            '</div>' +
            '<div class="achievement-grid">' +
              achievements.map(function (item) {
                const row = rowText(item);
                const stat = extractHeadlineStat(row.text);
                const inner =
                  '<span class="achievement-cell__figure">' + U.escapeHtml(stat.figure) + '</span>' +
                  '<p class="achievement-cell__desc">' + U.escapeHtml(stat.desc) + '</p>';
                const href = U.sanitizeUrl(row.href, { fallback: '' });
                return href
                  ? '<a class="achievement-cell" href="' + U.escapeHtml(href) + '">' + inner + '</a>'
                  : '<div class="achievement-cell">' + inner + '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>'
      : '') +

    '<section class="editorial-section">' +
      '<div class="container-wide">' +
        '<div class="editorial-head">' +
          '<div>' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">05</span><span>FIELD NOTES</span></div>' +
            '<h2>最新消息與活動紀錄</h2>' +
          '</div>' +
          '<a class="button-text" href="./blog.html">閱讀全部文章 →</a>' +
        '</div>' +
        '<div class="news-columns">' +
          recentPosts.map(function (post) {
            const href = './blog.html?id=' + encodeURIComponent(post.id);
            const showMedia = !U.isPlaceholderCover(post.image);
            return '<article class="news-column">' +
              (showMedia
                ? '<a class="news-column__media" href="' + href + '">' + U.buildImgTag(post.image, post.title, { preferredWidth: 640, sizes: '(max-width: 980px) 100vw, 45vw' }) + '</a>'
                : '') +
              '<div class="meta-line">' +
                '<span class="meta-tag meta-tag--' + U.escapeHtml(post.category || 'daily') + '">' + U.escapeHtml(categoryLabels[post.category] || post.category || '') + '</span>' +
                '<span class="tabular-nums">' + U.escapeHtml(post.date || '') + '</span>' +
              '</div>' +
              '<h3><a href="' + href + '">' + U.escapeHtml(post.title) + '</a></h3>' +
              '<p class="line-clamp-3">' + U.escapeHtml(post.excerpt || post.content || '') + '</p>' +
              '<a class="button-text" href="' + href + '">閱讀內容 →</a>' +
            '</article>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="editorial-section editorial-section--band editorial-section--art" id="resource-map">' +
      '<img class="editorial-art editorial-art--sprout-right" src="./img/art/decor-sprout-forest.webp" alt="" aria-hidden="true" loading="lazy" decoding="async">' +
      '<div class="container-wide">' +
        '<div class="editorial-head">' +
          '<div>' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">06</span><span>INTERACTIVE MAP</span></div>' +
            '<h2>' + U.escapeHtml((site.map && site.map.title) || '地區資源互動地圖') + '</h2>' +
          '</div>' +
          '<a class="button-text" href="./explore.html">以清單篩選場域 →</a>' +
        '</div>' +
        '<div class="map-section__toolbar">' +
          '<div class="region-tabs" id="region-tabs" role="tablist" aria-label="地區篩選"></div>' +
          '<div class="map-controls">' +
            '<button id="region-prev" class="button-secondary" type="button" aria-label="上一個地區">上一區</button>' +
            '<span id="region-ticker" class="meta-tag tabular-nums">載入地區</span>' +
            '<button id="region-next" class="button-secondary" type="button" aria-label="下一個地區">下一區</button>' +
          '</div>' +
        '</div>' +
        '<div id="chiayi-map" class="map-frame" aria-label="合作場域互動地圖"></div>' +
      '</div>' +
    '</section>';

  const SLIDE_DURATION = 3000;
  let currentSlide = 0;
  let slideTimer = null;
  let remainingMs = SLIDE_DURATION;
  let slideStartedAt = 0;
  let paused = false;

  const carouselEl = document.getElementById('hero-carousel');
  const slideNodes = Array.from(root.querySelectorAll('[data-hero-slide]'));
  const titleNode = document.getElementById('hero-slide-title');
  const countNode = document.getElementById('hero-slide-count');
  const progressNode = document.getElementById('hero-progress-fill');
  const prevBtn = document.getElementById('hero-prev');
  const nextBtn = document.getElementById('hero-next');

  function clearSlideTimer() {
    if (slideTimer) {
      clearTimeout(slideTimer);
      slideTimer = null;
    }
  }

  function scheduleNext(delayMs) {
    clearSlideTimer();
    if (slides.length <= 1 || U.prefersReducedMotion() || paused) return;
    remainingMs = Math.max(80, delayMs);
    slideStartedAt = Date.now();
    slideTimer = setTimeout(function () {
      slideStartedAt = 0;
      showSlide(currentSlide + 1);
    }, remainingMs);
  }

  function resetProgressAnimation() {
    if (!progressNode) return;
    progressNode.classList.remove('is-running');
    progressNode.style.animationPlayState = '';
    if (U.prefersReducedMotion() || slides.length <= 1) {
      progressNode.style.width = (((currentSlide + 1) / slides.length) * 100) + '%';
      return;
    }
    progressNode.style.width = '0%';
    void progressNode.offsetWidth;
    progressNode.style.setProperty('--slide-duration', SLIDE_DURATION + 'ms');
    progressNode.classList.add('is-running');
    progressNode.style.animationPlayState = paused ? 'paused' : 'running';
  }

  function showSlide(nextIdx) {
    if (!slides.length) return;
    currentSlide = ((nextIdx % slides.length) + slides.length) % slides.length;
    slideNodes.forEach(function (node, i) {
      node.classList.toggle('is-active', i === currentSlide);
    });
    if (titleNode) titleNode.textContent = slides[currentSlide].alt;
    if (countNode) countNode.textContent = String(currentSlide + 1).padStart(2, '0') + ' / ' + totalStr;
    remainingMs = SLIDE_DURATION;
    slideStartedAt = 0;
    clearSlideTimer();
    resetProgressAnimation();
    if (!paused) {
      scheduleNext(SLIDE_DURATION);
    }
  }

  function pauseAuto() {
    if (paused) return;
    paused = true;
    clearSlideTimer();
    if (slideStartedAt > 0) {
      const elapsed = Date.now() - slideStartedAt;
      remainingMs = Math.max(80, remainingMs - elapsed);
      slideStartedAt = 0;
    }
    if (progressNode) {
      progressNode.style.animationPlayState = 'paused';
    }
  }

  function resumeAuto() {
    if (!paused) return;
    paused = false;
    if (slides.length <= 1 || U.prefersReducedMotion()) return;
    if (progressNode) {
      if (!progressNode.classList.contains('is-running')) {
        resetProgressAnimation();
      } else {
        progressNode.style.animationPlayState = 'running';
      }
    }
    scheduleNext(remainingMs);
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', function () {
      showSlide(currentSlide - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', function () {
      showSlide(currentSlide + 1);
    });
  }

  if (carouselEl && slides.length > 1) {
    carouselEl.addEventListener('mouseenter', pauseAuto);
    carouselEl.addEventListener('mouseleave', resumeAuto);
    carouselEl.addEventListener('focusin', function (e) {
      if (e.target && e.target.matches && e.target.matches(':focus-visible')) {
        pauseAuto();
      }
    });
    carouselEl.addEventListener('focusout', function () {
      if (!carouselEl.matches(':hover')) {
        resumeAuto();
      }
    });
    resetProgressAnimation();
    scheduleNext(SLIDE_DURATION);
  } else {
    resetProgressAnimation();
  }

  const heroTrigger = document.getElementById('home-hero-folio-trigger');
  if (heroTrigger) {
    heroTrigger.addEventListener('click', function () {
      if (window.Lightbox && heroFolioItems.length) {
        window.Lightbox.ensureLightbox().open(currentSlide, heroFolioItems);
      }
    });
  }

  if (window.SiteMotion) window.SiteMotion.observe(root);
})();
