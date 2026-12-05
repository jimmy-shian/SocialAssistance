(function () {
  const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return HTML_ESCAPE_MAP[ch];
    });
  }

  function stripTags(value) {
    return String(value == null ? '' : value).replace(/<[^>]+>/g, '');
  }

  function formatMultiline(value) {
    const raw = String(value == null ? '' : value);
    return raw
      .split(/<br\s*\/?>|\r?\n/i)
      .map(function (line) { return escapeHtml(stripTags(line).trim()); })
      .filter(Boolean)
      .join('<br>');
  }

  function hasControlChars(str) {
    return /[\u0000-\u001F\u007F]/.test(str);
  }

  function sanitizeUrl(value, options) {
    const opts = options || {};
    const fallback = opts.fallback !== undefined ? opts.fallback : '';
    const raw = String(value == null ? '' : value).trim();
    if (!raw || hasControlChars(raw)) return fallback;
    if (raw.startsWith('#')) return raw;
    if (raw.startsWith('./') || raw.startsWith('../') || (raw.startsWith('/') && !raw.startsWith('//'))) {
      return raw;
    }
    const allowedProtocols = opts.protocols || ['https:', 'http:', 'mailto:', 'tel:'];
    try {
      const parsed = new URL(raw, window.location.href);
      if (allowedProtocols.includes(parsed.protocol)) {
        return raw;
      }
    } catch (e) {
      return fallback;
    }
    return fallback;
  }

  function sanitizeImageUrl(value) {
    return sanitizeUrl(value, { protocols: ['https:', 'http:'], fallback: '' });
  }

  function sanitizeReturnUrl(raw) {
    if (!raw) return null;
    try {
      const decoded = decodeURIComponent(String(raw)).trim();
      if (!decoded || hasControlChars(decoded)) return null;
      const parsed = new URL(decoded, window.location.href);
      if (parsed.origin !== window.location.origin) return null;
      const file = (parsed.pathname.split('/').pop() || '').toLowerCase();
      const allowedPages = ['index.html', 'about.html', 'services.html', 'explore.html', 'provider.html', 'blog.html', ''];
      if (!allowedPages.includes(file)) return null;
      return parsed.pathname + parsed.search + parsed.hash;
    } catch (e) {
      return null;
    }
  }

  function buildGoogleMapsUrl(provider) {
    if (!provider) return '';
    const direct = sanitizeUrl(provider.gmapUrl, { protocols: ['https:', 'http:'], fallback: '' });
    if (direct) return direct;
    if (provider.coords && Number.isFinite(Number(provider.coords.lat)) && Number.isFinite(Number(provider.coords.lng))) {
      return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(provider.coords.lat + ',' + provider.coords.lng);
    }
    const query = [provider.address || provider.location || '', provider.name || ''].filter(Boolean).join(' ').trim();
    if (!query) return '';
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
  }

  function parseDateScore(value) {
    const text = String(value || '').trim();
    const m = text.match(/(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
    if (m) {
      return Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
    }
    return 0;
  }

  function parseRocTimelineScore(value) {
    const text = String(value || '');
    const yearMatch = text.match(/(\d{2,4})\s*年/);
    const monthMatch = text.match(/年\s*(\d{1,2})\s*月/);
    const year = yearMatch ? Number(yearMatch[1]) : 0;
    const month = monthMatch ? Number(monthMatch[1]) : 0;
    const fullYear = year > 1911 ? year : (year > 0 ? year + 1911 : 0);
    return fullYear * 100 + month;
  }

  function isPlaceholderCover(src) {
    const s = String(src || '').trim().toLowerCase();
    return !s || s.endsWith('soundcore3co-title.webp');
  }

  function normalizeImgKey(src) {
    return String(src || '').replace(/\\/g, '/').replace(/^\.\//, '');
  }

  function getImageEntry(src) {
    const manifest = window.imageManifest;
    if (!manifest || !src) return null;
    const key = normalizeImgKey(src);
    return manifest[key] || manifest['./' + key] || null;
  }

  function getDerivedSrc(src, maxWidth) {
    const safe = sanitizeImageUrl(src);
    if (!safe) return '';
    const entry = getImageEntry(safe);
    if (!entry || !Array.isArray(entry.variants) || !entry.variants.length) return safe;
    const sorted = entry.variants.slice().sort(function (a, b) { return a.w - b.w; });
    const picked = sorted.find(function (v) { return v.w >= maxWidth; }) || sorted[sorted.length - 1];
    return picked ? picked.src : safe;
  }

  function buildImgTag(src, alt, options) {
    const opts = options || {};
    const safe = sanitizeImageUrl(src);
    if (!safe) return '';
    const entry = getImageEntry(safe);
    const attrs = [];
    if (opts.className) attrs.push('class="' + escapeHtml(opts.className) + '"');
    let finalSrc = safe;
    if (entry && Array.isArray(entry.variants) && entry.variants.length) {
      const sorted = entry.variants.slice().sort(function (a, b) { return a.w - b.w; });
      const targetW = opts.preferredWidth || 960;
      const picked = sorted.find(function (v) { return v.w >= targetW; }) || sorted[sorted.length - 1];
      finalSrc = picked ? picked.src : safe;
      const srcset = sorted.map(function (v) { return escapeHtml(v.src) + ' ' + v.w + 'w'; }).join(', ');
      attrs.push('srcset="' + srcset + '"');
      attrs.push('sizes="' + escapeHtml(opts.sizes || '(max-width: 768px) 100vw, 50vw') + '"');
      if (entry.w && entry.h) {
        attrs.push('width="' + entry.w + '"');
        attrs.push('height="' + entry.h + '"');
      }
    }
    attrs.push('src="' + escapeHtml(finalSrc) + '"');
    attrs.push('alt="' + escapeHtml(alt || '') + '"');
    attrs.push('decoding="async"');
    if (opts.priority) {
      attrs.push('fetchpriority="high"');
    } else {
      attrs.push('loading="lazy"');
    }
    return '<img ' + attrs.join(' ') + '>';
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function smoothScrollTo(targetOrId, offset) {
    const target = typeof targetOrId === 'string' ? document.getElementById(targetOrId) : targetOrId;
    if (!target) return;
    const headerOffset = typeof offset === 'number' ? offset : 88;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerOffset);
    window.scrollTo({
      top: top,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth'
    });
  }

  function socialSvg(type) {
    const key = String(type || '').toLowerCase();
    const icons = {
      facebook: '<path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103.448.054.84.121 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.673 3.667h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>',
      instagram: '<path d="M7.03.084c-1.277.06-2.149.264-2.911.563-.789.308-1.458.72-2.123 1.388C1.331 2.703.921 3.372.616 4.162.321 4.926.121 5.799.064 7.076.008 8.354-.004 8.764.002 12.023c.006 3.259.02 3.667.083 4.947.061 1.277.264 2.148.563 2.911.308.789.72 1.457 1.388 2.123.668.665 1.337 1.074 2.129 1.38.763.295 1.636.496 2.913.552 1.277.056 1.688.069 4.946.063 3.258-.006 3.668-.021 4.948-.081 1.28-.061 2.147-.265 2.91-.563.789-.309 1.458-.72 2.123-1.388.665-.668 1.074-1.338 1.379-2.128.296-.763.497-1.636.552-2.912.056-1.281.069-1.69.063-4.948-.006-3.258-.021-3.667-.082-4.947-.061-1.28-.264-2.149-.563-2.912-.308-.789-.72-1.457-1.388-2.123C21.298 1.33 20.628.921 19.838.617 19.074.321 18.202.12 16.924.065 15.647.009 15.236-.005 11.977.001 8.718.008 8.31.022 7.03.084Zm.14 21.693c-1.17-.051-1.805-.245-2.229-.408-.56-.216-.96-.477-1.382-.895-.422-.418-.681-.819-.9-1.378-.164-.423-.362-1.058-.417-2.228-.059-1.265-.072-1.644-.079-4.848-.007-3.204.005-3.583.061-4.848.05-1.169.245-1.805.408-2.228.216-.561.476-.96.895-1.382.419-.421.818-.681 1.378-.9.423-.165 1.058-.361 2.227-.417 1.266-.06 1.645-.072 4.848-.079 3.203-.007 3.584.005 4.85.061 1.168.05 1.805.244 2.228.408.561.216.96.475 1.382.895.421.419.681.818.9 1.379.165.421.362 1.056.417 2.226.06 1.266.074 1.645.08 4.848.006 3.203-.006 3.583-.061 4.848-.051 1.17-.245 1.805-.408 2.229-.216.56-.476.96-.895 1.381-.419.422-.818.681-1.378.9-.423.165-1.058.362-2.227.417-1.266.06-1.645.072-4.849.079-3.205.007-3.583-.006-4.848-.061ZM16.953 5.586A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.442ZM5.839 12.012a6.163 6.163 0 1 0 12.323-.024 6.163 6.163 0 0 0-12.323.024ZM8 12.008a4 4 0 1 1 4.008 3.992A4 4 0 0 1 8 12.008Z"/>',
      line: '<path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755Zm-3.855 3.016c0 .27-.174.51-.432.596a.634.634 0 0 1-.709-.219l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595a.61.61 0 0 1 .689.221l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771Zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771Zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629ZM24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314Z"/>',
      threads: '<path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221Z"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">' + (icons[key] || '') + '</svg>';
  }

  function uiIconSvg(type) {
    const icons = {
      copy: '<svg class="inline-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
      check: '<svg class="inline-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
      external: '<svg class="inline-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>'
    };
    return icons[type] || '';
  }

  window.SiteUtils = {
    escapeHtml: escapeHtml,
    stripTags: stripTags,
    formatMultiline: formatMultiline,
    sanitizeUrl: sanitizeUrl,
    sanitizeImageUrl: sanitizeImageUrl,
    sanitizeReturnUrl: sanitizeReturnUrl,
    buildGoogleMapsUrl: buildGoogleMapsUrl,
    parseDateScore: parseDateScore,
    parseRocTimelineScore: parseRocTimelineScore,
    isPlaceholderCover: isPlaceholderCover,
    getDerivedSrc: getDerivedSrc,
    buildImgTag: buildImgTag,
    prefersReducedMotion: prefersReducedMotion,
    smoothScrollTo: smoothScrollTo,
    socialSvg: socialSvg,
    uiIconSvg: uiIconSvg
  };
})();
