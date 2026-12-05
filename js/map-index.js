(function () {
  let initialized = false;
  let map = null;
  let taiwanBounds = null;
  let regions = [];
  let currentRegionIndex = 0;

  function regionNameFromLocation(loc) {
    if (!loc) return '';
    return String(loc).trim().split(/\s+/)[0];
  }

  function installWheelGuard(mapInst, container) {
    if (!container) return;
    const hint = document.createElement('div');
    hint.className = 'map-zoom-hint';
    hint.textContent = '點擊地圖啟用滾輪縮放';
    container.appendChild(hint);

    let enabled = false;
    function enable() {
      if (enabled) return;
      mapInst.scrollWheelZoom.enable();
      enabled = true;
      hint.textContent = '滾輪縮放中（按 ESC 或移出關閉）';
    }
    function disable() {
      if (!enabled) return;
      mapInst.scrollWheelZoom.disable();
      enabled = false;
      hint.textContent = '點擊地圖啟用滾輪縮放';
    }

    container.addEventListener('click', enable);
    container.addEventListener('mouseleave', disable);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') disable();
    });
    disable();
  }

  function createPopupElement(provider) {
    const U = window.SiteUtils;
    const href = './provider.html?id=' + encodeURIComponent(provider.id);
    const gmapUrl = U ? U.buildGoogleMapsUrl(provider) : '';

    const wrap = document.createElement('div');
    wrap.className = 'map-popup';

    const title = document.createElement('strong');
    title.className = 'map-popup__title';
    title.textContent = provider.name || '';
    wrap.appendChild(title);

    const meta = document.createElement('span');
    meta.className = 'map-popup__meta';
    meta.textContent = [provider.category, provider.location].filter(Boolean).join(' · ');
    wrap.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'map-popup__actions';

    const detailLink = document.createElement('a');
    detailLink.href = href;
    detailLink.textContent = '進入場域 →';
    actions.appendChild(detailLink);

    if (gmapUrl) {
      const mapLink = document.createElement('a');
      mapLink.href = gmapUrl;
      mapLink.target = '_blank';
      mapLink.rel = 'noopener noreferrer';
      mapLink.textContent = 'Google 地圖 ↗';
      actions.appendChild(mapLink);
    }

    wrap.appendChild(actions);
    return wrap;
  }

  function initRegions(items) {
    const groups = new Map();
    items.forEach(function (p) {
      const name = regionNameFromLocation(p.location);
      if (!name || !p.coords) return;
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(p);
    });

    regions = Array.from(groups.entries()).map(function (entry) {
      const name = entry[0];
      const arr = entry[1];
      let minLat = 90;
      let maxLat = -90;
      let minLng = 180;
      let maxLng = -180;
      arr.forEach(function (p) {
        minLat = Math.min(minLat, p.coords.lat);
        maxLat = Math.max(maxLat, p.coords.lat);
        minLng = Math.min(minLng, p.coords.lng);
        maxLng = Math.max(maxLng, p.coords.lng);
      });
      const pad = 0.04;
      const bounds = L.latLngBounds([minLat - pad, minLng - pad], [maxLat + pad, maxLng + pad]);
      return {
        name: name,
        count: arr.length,
        bounds: bounds,
        center: [(minLat + maxLat) / 2, (minLng + maxLng) / 2]
      };
    });

    if (!regions.length) {
      regions = [{ name: '台灣', count: 0, bounds: taiwanBounds, center: [23.48, 120.44] }];
    }
  }

  function renderRegionTabs() {
    const tabsEl = document.getElementById('region-tabs');
    if (!tabsEl) return;
    tabsEl.innerHTML = '';
    regions.forEach(function (region, idx) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'region-tab' + (idx === currentRegionIndex ? ' active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(idx === currentRegionIndex));
      btn.textContent = region.name + '（' + region.count + '）';
      btn.addEventListener('click', function () {
        currentRegionIndex = idx;
        updateRegionUI(true);
      });
      tabsEl.appendChild(btn);
    });
  }

  function updateRegionUI(fitMap) {
    if (!regions.length) return;
    const region = regions[currentRegionIndex % regions.length];
    const ticker = document.getElementById('region-ticker');
    if (ticker) ticker.textContent = region.name + ' · ' + region.count + ' 個場域';
    const tabBtns = document.querySelectorAll('#region-tabs .region-tab');
    tabBtns.forEach(function (btn, idx) {
      const active = idx === (currentRegionIndex % regions.length);
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (map && fitMap) {
      if (region.bounds) map.fitBounds(region.bounds, { padding: [24, 24], maxZoom: 13 });
      else map.setView(region.center, 11);
    }
  }

  function initMap() {
    if (initialized) return;
    const mapEl = document.getElementById('chiayi-map');
    if (!mapEl) return;
    if (typeof window.L === 'undefined') {
      mapEl.innerHTML = '<div style="padding:28px"><p class="text-muted">互動地圖暫時無法載入，請前往<a class="button-text" href="./explore.html">探索資源頁</a>查詢場域與 Google 地圖。</p></div>';
      return;
    }
    initialized = true;

    taiwanBounds = L.latLngBounds([21.75, 119.3], [25.38, 122.1]);
    map = L.map('chiayi-map', {
      center: [23.48, 120.44],
      zoom: 11,
      maxBounds: taiwanBounds,
      maxBoundsViscosity: 0.25,
      scrollWheelZoom: false,
      updateWhenIdle: true,
      preferCanvas: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      updateWhenIdle: true,
      keepBuffer: 0,
      crossOrigin: true
    }).addTo(map);

    const data = window.providersData || {};
    const items = Object.entries(data)
      .map(function (entry) {
        const key = entry[0];
        const p = entry[1];
        return p ? Object.assign({}, p, { id: p.id || key }) : null;
      })
      .filter(function (p) { return p && p.coords && Number.isFinite(Number(p.coords.lat)) && Number.isFinite(Number(p.coords.lng)); });

    initRegions(items);

    items.forEach(function (p) {
      const marker = L.marker([p.coords.lat, p.coords.lng]).addTo(map);
      const href = './provider.html?id=' + encodeURIComponent(p.id);
      marker.bindPopup(createPopupElement(p));
      marker.on('click', function () {
        if (!marker.isPopupOpen()) {
          marker.openPopup();
          marker.__armed = true;
          clearTimeout(marker.__armTimer);
          marker.__armTimer = setTimeout(function () { marker.__armed = false; }, 3000);
        } else if (marker.__armed) {
          window.location.href = href;
        } else {
          marker.openPopup();
          marker.__armed = true;
          clearTimeout(marker.__armTimer);
          marker.__armTimer = setTimeout(function () { marker.__armed = false; }, 3000);
        }
      });
    });

    installWheelGuard(map, mapEl);
    renderRegionTabs();

    const prev = document.getElementById('region-prev');
    const next = document.getElementById('region-next');
    if (prev) {
      prev.addEventListener('click', function () {
        currentRegionIndex = (currentRegionIndex - 1 + regions.length) % regions.length;
        updateRegionUI(true);
      });
    }
    if (next) {
      next.addEventListener('click', function () {
        currentRegionIndex = (currentRegionIndex + 1) % regions.length;
        updateRegionUI(true);
      });
    }

    updateRegionUI(true);
  }

  function setupObserver() {
    const mapEl = document.getElementById('chiayi-map');
    if (!mapEl) return;
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            initMap();
            io.disconnect();
          }
        });
      }, { threshold: 0.05, rootMargin: '400px 0px' });
      io.observe(mapEl);
    } else {
      initMap();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupObserver);
  else setupObserver();
})();
