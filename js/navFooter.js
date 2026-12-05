(function () {
  const FALLBACK_CONTACT = {
    name: '聽見核心工作室',
    tagline: '孩子成長路上的陪跑者。聽見、看見、感受每個孩子的需要。',
    phone: '0988-368-450',
    phoneRaw: '0988368450',
    email: 'soundcore.3co@gmail.com',
    address: '嘉義市西區車店里蘭州五街66號',
    taxId: '94369582',
    line: 'https://lin.ee/1C3roAfA',
    facebook: 'https://www.facebook.com/profile.php?id=61571413520720&locale=zh_TW',
    instagram: 'https://instagram.com/soundcore_2025/',
    threads: 'https://www.threads.net/@soundcore_2025?hl=zh-tw',
    gmap: 'https://maps.google.com/?q=嘉義市西區車店里蘭州五街66號'
  };

  const FALLBACK_NAV_ITEMS = [
    ['index.html', '首頁'],
    ['about.html', '關於我們'],
    ['services.html', '服務項目'],
    ['explore.html', '探索資源'],
    ['blog.html', '最新消息']
  ];

  function esc(v) {
    return window.SiteUtils ? window.SiteUtils.escapeHtml(v) : String(v == null ? '' : v);
  }

  function safeUrl(v, fallback) {
    return window.SiteUtils ? window.SiteUtils.sanitizeUrl(v, { fallback: fallback || '#' }) : (v || '#');
  }

  function socialSvg(type) {
    return window.SiteUtils && window.SiteUtils.socialSvg ? window.SiteUtils.socialSvg(type) : '';
  }

  function uiIconSvg(type) {
    return window.SiteUtils && window.SiteUtils.uiIconSvg ? window.SiteUtils.uiIconSvg(type) : '';
  }

  function getContact() {
    return (window.siteContent && window.siteContent.contact) || FALLBACK_CONTACT;
  }

  function getNavItems() {
    const items = (window.siteContent && Array.isArray(window.siteContent.navItems))
      ? window.siteContent.navItems
      : FALLBACK_NAV_ITEMS;
    return items.filter(function (pair) {
      return Array.isArray(pair) && pair[0] && pair[0] !== 'admin.html';
    });
  }

  function currentPage() {
    return (location.pathname.split('/').pop() || 'index.html').replace('#', '') || 'index.html';
  }

  function navLinks(withIndex) {
    const cur = currentPage();
    return getNavItems().map(function (pair, idx) {
      const href = String(pair[0]);
      const label = String(pair[1]);
      const active = cur === href || (cur === '' && href === 'index.html');
      const idxSpan = withIndex ? '<span class="text-muted tabular-nums" style="font-family:var(--font-mono);font-size:12px">' + String(idx + 1).padStart(2, '0') + '</span>' : '';
      return '<a class="nav-link" href="./' + esc(href) + '"' + (active ? ' aria-current="page"' : '') + '><span>' + esc(label) + '</span>' + idxSpan + '</a>';
    }).join('');
  }

  function ensureBackdrop() {
    if (!document.body || document.querySelector('.site-backdrop')) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'site-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.innerHTML =
      '<div class="site-backdrop__watercolor"></div>' +
      '<div class="site-backdrop__glow site-backdrop__glow--sun"></div>' +
      '<div class="site-backdrop__glow site-backdrop__glow--terra"></div>' +
      '<div class="site-backdrop__glow site-backdrop__glow--forest"></div>' +
      '<svg class="site-backdrop__grid" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" focusable="false">' +
        '<g stroke="#D6CFC0" fill="none" stroke-width="1">' +
          '<line x1="120" y1="0" x2="120" y2="900" stroke-opacity="0.45"/>' +
          '<line x1="480" y1="0" x2="480" y2="900" stroke-opacity="0.28"/>' +
          '<line x1="960" y1="0" x2="960" y2="900" stroke-opacity="0.28"/>' +
          '<line x1="1320" y1="0" x2="1320" y2="900" stroke-opacity="0.45"/>' +
          '<line x1="0" y1="180" x2="1440" y2="180" stroke-opacity="0.32"/>' +
          '<line x1="0" y1="620" x2="1440" y2="620" stroke-opacity="0.32"/>' +
          '<path d="M-80 740 C 320 560, 680 780, 1140 500 C 1280 415, 1380 390, 1520 420" stroke-opacity="0.45"/>' +
          '<circle cx="1180" cy="210" r="180" stroke-opacity="0.32" stroke-dasharray="4 6"/>' +
          '<circle cx="240" cy="690" r="140" stroke-opacity="0.28"/>' +
          '<path d="M112 180 h16 M120 172 v16 M1312 620 h16 M1320 612 v16" stroke-opacity="0.7"/>' +
        '</g>' +
      '</svg>';
    document.body.insertBefore(backdrop, document.body.firstChild);
  }

  function render() {
    ensureBackdrop();
    const CONTACT = getContact();
    const navItems = getNavItems();
    window.contactData = CONTACT;

    document.documentElement.classList.remove('dark');
    try { localStorage.removeItem('color-theme'); } catch (e) {}

    const navPlaceholder = document.getElementById('nav-placeholder');
    const footerPlaceholder = document.getElementById('footer-placeholder');

    if (navPlaceholder) {
      navPlaceholder.innerHTML =
        '<a class="skip-link" href="#main-content">跳至主要內容</a>' +
        '<div class="mobile-menu-backdrop" id="mobile-menu-backdrop"></div>' +
        '<header class="site-header">' +
          '<div class="site-header__inner">' +
            '<a class="site-brand" href="./index.html" aria-label="' + esc(CONTACT.name) + '首頁">' +
              '<img decoding="async" src="./img/soundcore3co-title.webp" alt="' + esc(CONTACT.name) + '品牌標誌">' +
              '<span class="site-brand__text">' +
                '<span class="site-brand__name">' + esc(CONTACT.name) + '</span>' +
                '<span class="site-brand__sub">SOUND CORE STUDIO</span>' +
              '</span>' +
            '</a>' +
            '<nav class="site-nav" aria-label="主選單">' +
              navLinks(false) +
              '<a class="nav-cta" href="#contact">聯絡我們</a>' +
            '</nav>' +
            '<button class="nav-menu-button" id="nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="開啟選單">' +
              '<span class="hamburger-line"></span>' +
              '<span class="hamburger-line"></span>' +
              '<span class="hamburger-line"></span>' +
            '</button>' +
          '</div>' +
          '<div class="mobile-menu" id="mobile-menu" aria-hidden="true">' +
            '<div class="mobile-menu__inner">' +
              navLinks(true) +
              '<a class="nav-cta" href="#contact">聯絡我們</a>' +
            '</div>' +
          '</div>' +
        '</header>';
    }

    const mainEl = document.querySelector('main');
    if (mainEl && !mainEl.id) mainEl.id = 'main-content';
    else if (mainEl) {
      const skip = document.querySelector('.skip-link');
      if (skip) skip.setAttribute('href', '#' + mainEl.id);
    }

    if (footerPlaceholder) {
      const phoneHref = safeUrl('tel:' + (CONTACT.phoneRaw || ''), '#contact');
      const emailHref = safeUrl('mailto:' + (CONTACT.email || ''), '#contact');
      const lineHref = safeUrl(CONTACT.line, '#contact');
      const gmapHref = safeUrl(CONTACT.gmap, '#contact');
      const fbHref = safeUrl(CONTACT.facebook, '');
      const igHref = safeUrl(CONTACT.instagram, '');
      const thHref = safeUrl(CONTACT.threads, '');

      footerPlaceholder.innerHTML =
        '<footer class="site-footer" id="contact">' +
          '<div class="site-footer__invite">' +
            '<div class="container-wide site-footer__contact">' +
              '<div class="site-footer__invite-copy stack-sm">' +
                '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">CONTACT</span><span>合作與諮詢</span></div>' +
                '<h2>需要討論課程、合作場域或青少年支持方案嗎？</h2>' +
                '<p>直接來電、加入 LINE 或寄信，我們會與機構及夥伴一起整理需求，規劃合適的探索與陪伴方式。</p>' +
                '<div class="action-row" style="margin-top:8px">' +
                  '<a class="button-primary" href="' + esc(phoneHref) + '">電話聯絡</a>' +
                  '<a class="button-secondary" href="' + esc(lineHref) + '" target="_blank" rel="noopener noreferrer">加入 LINE</a>' +
                '</div>' +
              '</div>' +
              '<div class="site-footer__artwork">' +
                '<img src="./img/art/footer-meadow.webp" alt="嘉義山野與青春同行水彩插畫" loading="lazy" decoding="async">' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="site-footer__colophon">' +
            '<div class="container-wide site-footer__grid">' +
              '<div class="footer-col footer-col--brand">' +
                '<a class="footer-brand-lockup" href="./index.html">' +
                  '<span class="footer-brand-badge"><img decoding="async" loading="lazy" src="./img/soundcore3co-min.webp" alt="' + esc(CONTACT.name) + '品牌標誌"></span>' +
                  '<span class="footer-brand-meta">' +
                    '<span class="footer-brand-name">' + esc(CONTACT.name) + '</span>' +
                    '<span class="footer-brand-sub">SOUND CORE STUDIO</span>' +
                  '</span>' +
                '</a>' +
                '<p class="footer-tagline">' + esc(CONTACT.tagline) + '</p>' +
              '</div>' +
              '<div class="footer-col footer-col--contact">' +
                '<div class="site-footer__title">聯絡資訊</div>' +
                '<div class="footer-links">' +
                  '<a class="footer-contact-line" href="' + esc(gmapHref) + '" target="_blank" rel="noopener noreferrer"><span>' + esc(CONTACT.address) + '</span>' + uiIconSvg('external') + '</a>' +
                  '<button type="button" id="copy-phone-btn" class="footer-contact-line tabular-nums" aria-label="複製聯絡電話 ' + esc(CONTACT.phone) + '" title="複製電話"><span>' + esc(CONTACT.phone) + '</span><span class="copy-icon-slot">' + uiIconSvg('copy') + '</span></button>' +
                  '<a class="footer-contact-line" href="' + esc(emailHref) + '">' + esc(CONTACT.email) + '</a>' +
                  '<span class="footer-contact-line footer-contact-line--static tabular-nums">統編：' + esc(CONTACT.taxId) + '</span>' +
                '</div>' +
              '</div>' +
              '<div class="footer-col footer-col--nav">' +
                '<div class="site-footer__title">網站索引</div>' +
                '<div class="footer-links footer-links--nav">' +
                  navItems.map(function (pair) {
                    return '<a class="footer-link" href="./' + esc(pair[0]) + '">' + esc(pair[1]) + '</a>';
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="footer-col footer-col--social">' +
                '<div class="site-footer__title">社群頻道</div>' +
                '<div class="footer-socials">' +
                  (fbHref ? '<a class="footer-social footer-social--facebook" href="' + esc(fbHref) + '" target="_blank" rel="noopener noreferrer" aria-label="Facebook">' + socialSvg('facebook') + '</a>' : '') +
                  (igHref ? '<a class="footer-social footer-social--instagram" href="' + esc(igHref) + '" target="_blank" rel="noopener noreferrer" aria-label="Instagram">' + socialSvg('instagram') + '</a>' : '') +
                  '<a class="footer-social footer-social--line" href="' + esc(lineHref) + '" target="_blank" rel="noopener noreferrer" aria-label="Line">' + socialSvg('line') + '</a>' +
                  (thHref ? '<a class="footer-social footer-social--threads" href="' + esc(thHref) + '" target="_blank" rel="noopener noreferrer" aria-label="Threads">' + socialSvg('threads') + '</a>' : '') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="container-wide footer-bottom">' +
              '<span>&copy; 2026 Sound Core ' + esc(CONTACT.name) + '</span>' +
              '<span>CHIAYI, TAIWAN</span>' +
            '</div>' +
          '</div>' +
        '</footer>';
    }

    const toggle = document.getElementById('nav-toggle');
    const menu = document.getElementById('mobile-menu');
    const backdrop = document.getElementById('mobile-menu-backdrop');

    function setMenuOpen(open) {
      if (!menu || !toggle) return;
      menu.classList.toggle('open', open);
      if (backdrop) backdrop.classList.toggle('open', open);
      menu.setAttribute('aria-hidden', String(!open));
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
    }

    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        setMenuOpen(!menu.classList.contains('open'));
      });
      if (backdrop) {
        backdrop.addEventListener('click', function () { setMenuOpen(false); });
      }
      menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () { setMenuOpen(false); });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('open')) {
          setMenuOpen(false);
          toggle.focus();
        }
      });
    }

    document.addEventListener('click', function (e) {
      const link = e.target.closest('a[href="#contact"], a[href$="#contact"]');
      if (!link) return;
      const target = document.getElementById('contact');
      if (!target) return;
      e.preventDefault();
      if (window.SiteUtils) window.SiteUtils.smoothScrollTo(target, 84);
      else target.scrollIntoView();
      setMenuOpen(false);
    });

    if (window.location.hash === '#contact') {
      window.addEventListener('load', function () {
        const target = document.getElementById('contact');
        if (target && window.SiteUtils) window.SiteUtils.smoothScrollTo(target, 84);
      });
    }

    const copyBtn = document.getElementById('copy-phone-btn');
    if (copyBtn) {
      let copyResetTimer = null;
      copyBtn.addEventListener('click', async function () {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(CONTACT.phoneRaw);
          }
        } catch (e) {}
        const slot = copyBtn.querySelector('.copy-icon-slot');
        if (slot) {
          slot.innerHTML = uiIconSvg('check');
          clearTimeout(copyResetTimer);
          copyResetTimer = setTimeout(function () {
            slot.innerHTML = uiIconSvg('copy');
          }, 1600);
        }
        if (window.Toast) window.Toast.show('已複製電話', 'success', 1800);
      });
    }

    document.dispatchEvent(new CustomEvent('nav-footer-rendered'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();
})();
