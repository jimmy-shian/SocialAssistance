(function () {
  const root = document.getElementById('about-root');
  if (!root) return;

  const U = window.SiteUtils;
  const data = window.aboutContent || {};
  const site = window.siteContent || {};
  const team = Array.isArray(data.team) ? data.team : [];
  const model = Array.isArray(data.model) ? data.model : [];
  const achievements = Array.isArray(data.achievements) ? data.achievements : [];
  const sdgs = Array.isArray(site.sdgs) ? site.sdgs : [];
  const sdgOrder = [4, 10, 11, 17];
  const orderedSdgs = sdgs.slice().sort(function (a, b) {
    const ai = sdgOrder.indexOf(Number(a && a.id));
    const bi = sdgOrder.indexOf(Number(b && b.id));
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });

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

  const gloryTimeline = (function () {
    const posts = (window.blogContent && Array.isArray(window.blogContent.posts)) ? window.blogContent.posts : [];
    const gloryPost = posts.find(function (p) { return p && p.category === 'glory'; });
    if (!gloryPost || !Array.isArray(gloryPost.timeline)) return [];
    return gloryPost.timeline.slice().sort(function (a, b) {
      return U.parseRocTimelineScore(b.time) - U.parseRocTimelineScore(a.time);
    });
  })();

  root.innerHTML =
    '<section class="page-masthead">' +
      '<div class="container-wide page-masthead__grid">' +
        '<div>' +
          '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">ABOUT</span><span>SOUND CORE STUDIO</span></div>' +
          '<h1>' + U.escapeHtml(data.heroTitle || '關於我們') + '</h1>' +
          '<p class="page-masthead__lead">' + U.escapeHtml(data.lead || '') + '</p>' +
        '</div>' +
        '<div class="page-masthead__meta">' +
          '<div class="anchor-list" style="margin-bottom:0">' +
            '<a href="#team">工作室團隊</a>' +
            '<a href="#about-model">四階段陪伴模型</a>' +
            '<a href="#sdgs">SDGs 實踐目標</a>' +
            '<a href="#glory">榮耀時刻</a>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="editorial-section editorial-section--art" id="team">' +
      '<img class="editorial-art editorial-art--sprout-right" src="./img/art/decor-sprout-forest.webp" alt="" aria-hidden="true" loading="lazy" decoding="async">' +
      '<div class="container-wide">' +
        '<div class="editorial-head">' +
          '<div>' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">01</span><span>TEAM</span></div>' +
            '<h2>陪伴孩子走一段路的人</h2>' +
          '</div>' +
        '</div>' +
        '<div class="team-list">' +
          team.map(function (t) {
            const photoUrl = U.sanitizeImageUrl(t.photo);
            const socials = Array.isArray(t.socials) ? t.socials.filter(function (s) {
              return s && U.sanitizeUrl(s.href, { protocols: ['https:', 'http:'], fallback: '' });
            }) : [];
            return '<article class="team-entry">' +
              '<div class="team-entry__photo">' +
                '<div class="team-entry__photo-box">' +
                  (photoUrl ? '<img src="' + U.escapeHtml(photoUrl) + '" alt="' + U.escapeHtml(t.name) + '" loading="lazy" decoding="async">' : '') +
                '</div>' +
              '</div>' +
              '<div>' +
                '<div class="meta-line">' +
                  (t.roles || []).map(function (r) { return '<span class="meta-tag">' + U.escapeHtml(r) + '</span>'; }).join('') +
                '</div>' +
                '<h3 style="font-size:26px">' + U.escapeHtml(t.name) + '</h3>' +
                (t.motto ? '<blockquote class="team-entry__motto">' + U.escapeHtml(t.motto) + '</blockquote>' : '') +
                '<div class="team-entry__columns">' +
                  ((t.education || []).length
                    ? '<div><span class="team-entry__label">EDUCATION / 學歷</span><ul>' + t.education.map(function (x) { return '<li>' + U.escapeHtml(x) + '</li>'; }).join('') + '</ul></div>'
                    : '') +
                  ((t.experience || []).length
                    ? '<div><span class="team-entry__label">EXPERIENCE / 經歷與資格</span><ul>' + t.experience.map(function (x) { return '<li>' + U.escapeHtml(x) + '</li>'; }).join('') + '</ul></div>'
                    : '') +
                '</div>' +
                (socials.length
                  ? '<div class="footer-socials team-socials" style="margin-top:18px">' +
                      socials.map(function (s) {
                        const href = U.sanitizeUrl(s.href, { protocols: ['https:', 'http:'], fallback: '' });
                        const type = String(s.name || '').toLowerCase();
                        const svg = U.socialSvg ? U.socialSvg(type) : U.escapeHtml(s.name);
                        return '<a class="footer-social footer-social--' + U.escapeHtml(type) + '" href="' + U.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" aria-label="' + U.escapeHtml(t.name + ' ' + s.name) + '" title="' + U.escapeHtml(s.name) + '">' + svg + '</a>';
                      }).join('') +
                    '</div>'
                  : '') +
              '</div>' +
            '</article>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="editorial-section editorial-section--band" id="about-model">' +
      '<div class="container-wide">' +
        '<div class="editorial-head">' +
          '<div>' +
            '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">02</span><span>METHODOLOGY</span></div>' +
            '<h2>四階段動機引導模型</h2>' +
          '</div>' +
        '</div>' +
        '<div class="model-ledger">' +
          model.map(function (m, i) {
            return '<article class="model-row">' +
              '<div class="model-row__num tabular-nums">' + String(i + 1).padStart(2, '0') + '</div>' +
              '<div><h3>' + U.escapeHtml(cleanStageTitle(m.title)) + '</h3><p>' + U.escapeHtml(m.desc || '') + '</p></div>' +
            '</article>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>' +

    (orderedSdgs.length
      ? '<section class="editorial-section" id="sdgs">' +
          '<div class="container-wide">' +
            '<div class="editorial-head">' +
              '<div>' +
                '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">03</span><span>SUSTAINABLE GOALS</span></div>' +
                '<h2>對齊聯合國永續發展目標（SDGs）</h2>' +
              '</div>' +
            '</div>' +
            '<div class="sdg-editorial-grid">' +
              orderedSdgs.map(function (item) {
                const safeLink = U.sanitizeUrl(item.link, { protocols: ['https:', 'http:'], fallback: '' });
                const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(String(item.color || '')) ? item.color : '#243B31';
                const inner =
                  '<span class="sdg-cell__bar"></span>' +
                  '<span class="sdg-cell__num tabular-nums">SDG ' + U.escapeHtml(item.id) + '</span>' +
                  '<h3>' + U.escapeHtml(item.title) + '</h3>' +
                  '<p>' + U.escapeHtml(item.desc || '') + '</p>';
                return safeLink
                  ? '<a class="sdg-cell" href="' + U.escapeHtml(safeLink) + '" target="_blank" rel="noopener noreferrer" style="--sdg-color:' + safeColor + '">' + inner + '</a>'
                  : '<div class="sdg-cell" style="--sdg-color:' + safeColor + '">' + inner + '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>'
      : '') +

    (gloryTimeline.length
      ? '<section class="editorial-section editorial-section--band" id="glory">' +
          '<div class="container-wide">' +
            '<div class="editorial-head">' +
              '<div>' +
                '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">04</span><span>CHRONICLE</span></div>' +
                '<h2>榮耀時刻</h2>' +
              '</div>' +
            '</div>' +
            '<div class="chronicle-list">' +
              gloryTimeline.map(function (item) {
                return '<article class="chronicle-item">' +
                  '<div class="chronicle-item__time tabular-nums">' + U.escapeHtml(item.time) + '</div>' +
                  '<div><h3>' + U.escapeHtml(item.title) + '</h3><p>' + U.escapeHtml(item.detail) + '</p></div>' +
                '</article>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>'
      : '') +

    (achievements.length
      ? '<section class="editorial-section" id="achievements">' +
          '<div class="container-wide">' +
            '<div class="editorial-head">' +
              '<div>' +
                '<div class="editorial-eyebrow"><span class="editorial-eyebrow__num">05</span><span>RECORDS</span></div>' +
                '<h2>' + U.escapeHtml(data.achievementsTitle || '歷年服務') + '</h2>' +
              '</div>' +
            '</div>' +
            '<div class="achievement-grid achievement-grid--light">' +
              achievements.map(function (item) {
                const row = rowText(item);
                const stat = extractHeadlineStat(row.text);
                const inner =
                  '<span class="achievement-cell__figure">' + U.escapeHtml(stat.figure) + '</span>' +
                  '<p class="achievement-cell__desc">' + U.escapeHtml(stat.desc) + '</p>';
                const href = U.sanitizeUrl(row.href, { fallback: '' });
                return href
                  ? '<a class="achievement-cell achievement-cell--light" href="' + U.escapeHtml(href) + '">' + inner + '</a>'
                  : '<div class="achievement-cell achievement-cell--light">' + inner + '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>'
      : '');

  if (window.SiteMotion) window.SiteMotion.observe(root);
})();
