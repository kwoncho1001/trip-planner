/* 현재 위치 표시(도시 지도·전체 여행 지도 공용). 위치는 메모리에만 두고 저장·전송하지 않는다. */
(function () {
  const FAR_CITY_KM = 60;

  function haversineKm(a, b) {
    if (!a || !b) return Infinity;
    const lat1 = Number(a.lat), lng1 = Number(a.lng), lat2 = Number(b.lat), lng2 = Number(b.lng);
    if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return Infinity;
    const rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad;
    const dLng = (lng2 - lng1) * rad;
    const s1 = Math.sin(dLat / 2), s2 = Math.sin(dLng / 2);
    const h = s1 * s1 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * s2 * s2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function isFarFromCity(pos, cityCenter, limitKm = FAR_CITY_KM) {
    if (!pos || !cityCenter) return { far: false, km: 0 };
    const d = haversineKm(pos, cityCenter);
    return { far: Number.isFinite(d) && d > limitKm, km: d };
  }

  function farCityMessage(cityName, distKm) {
    const n = Math.max(1, Math.round(Number(distKm) || 0));
    return `지금 위치는 ${cityName || '이 도시'}에서 약 ${n.toLocaleString()} km 떨어져 있습니다`;
  }

  function sortPlacesByPos(list, pos) {
    if (!Array.isArray(list)) return [];
    if (!pos || !Number.isFinite(Number(pos.lat)) || !Number.isFinite(Number(pos.lng))) return [...list];
    return [...list].sort((a, b) => haversineKm(pos, a) - haversineKm(pos, b));
  }

  function geoErrorMessage(err) {
    if (!err) return '이 브라우저에서는 위치 기능을 쓸 수 없습니다.';
    const code = err.code;
    if (code === 1) return '위치 권한이 꺼져 있습니다. 브라우저 설정에서 허용해 주세요.';
    if (code === 2) return '지금 위치를 찾을 수 없습니다.';
    if (code === 3) return '위치 신호가 잡히지 않습니다. 잠시 뒤 다시 눌러 주세요.';
    return '위치를 불러오지 못했습니다.';
  }

  function nextLocateAction(state, hasFix = true) {
    if (state !== 'off' && !hasFix) return 'stop';
    if (state === 'following') return 'stop';
    if (state === 'watching') return 'recenter';
    return 'start';
  }

  function isInMiddleHalf(pos, bounds) {
    if (!pos || !bounds) return false;
    const { south, north, west, east } = bounds;
    if (![south, north, west, east, pos.lat, pos.lng].every(Number.isFinite)) return false;
    const latPad = (north - south) * 0.25;
    const lngPad = (east - west) * 0.25;
    return pos.lat >= south + latPad && pos.lat <= north - latPad
      && pos.lng >= west + lngPad && pos.lng <= east - lngPad;
  }

  const LocateLogic = {
    FAR_CITY_KM,
    haversineKm,
    isFarFromCity,
    farCityMessage,
    sortPlacesByPos,
    geoErrorMessage,
    nextLocateAction,
    isInMiddleHalf
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = LocateLogic;

  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const LOC_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  function attach(map, container, opts = {}) {
    const minZoom = opts.minZoom || 14;
    const cityName = opts.cityName || '';
    const cityCenter = opts.cityCenter || null;
    const onPosition = typeof opts.onPosition === 'function' ? opts.onPosition : null;
    const notify = typeof opts.toast === 'function' ? opts.toast : (typeof window.toast === 'function' ? window.toast : () => {});

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'loc-btn';
    btn.setAttribute('aria-label', '내 위치');
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-busy', 'false');
    btn.title = '내 위치';
    btn.innerHTML = LOC_ICON;
    container.appendChild(btn);

    const layer = L.layerGroup().addTo(map);
    let dotMarker = null;
    let accCircle = null;
    let state = 'off'; // 'off' | 'watching' | 'following'
    let watchId = null;
    let lastPos = null;
    let pausedByHide = false;
    let farToastShown = false;
    let allowFar = false;
    let needsZoom = false;
    let errorToastShown = false;

    const syncBtn = () => {
      const waiting = state !== 'off' && !lastPos;
      btn.classList.toggle('on', state === 'following');
      btn.classList.toggle('watch', state === 'watching');
      btn.classList.toggle('wait', waiting);
      btn.setAttribute('aria-pressed', String(state !== 'off'));
      btn.setAttribute('aria-busy', String(waiting));
    };

    const drawDot = pos => {
      const ll = [pos.lat, pos.lng];
      const rad = Math.max(10, Math.min(2000, Number(pos.accuracy) || 30));
      if (!accCircle) {
        accCircle = L.circle(ll, {
          radius: rad,
          interactive: false,
          color: '#2456a6',
          fillColor: '#2456a6',
          fillOpacity: 0.14,
          weight: 1.5
        }).addTo(layer);
      } else {
        accCircle.setLatLng(ll).setRadius(rad);
      }
      if (!dotMarker) {
        dotMarker = L.marker(ll, {
          interactive: false,
          zIndexOffset: 3500,
          icon: L.divIcon({ className: 'loc-dot-wrap', iconSize: [18, 18], html: '<div class="loc-dot"></div>' })
        }).addTo(layer);
      } else {
        dotMarker.setLatLng(ll);
      }
    };

    const jumpTo = pos => {
      if (!pos) return;
      map.setView([pos.lat, pos.lng], Math.max(minZoom, map.getZoom()), { animate: true });
    };

    const panIfOutsideMiddle = pos => {
      if (!pos) return;
      const b = map.getBounds?.();
      if (!b) {
        map.panTo([pos.lat, pos.lng], { animate: true });
        return;
      }
      const bounds = {
        south: b.getSouth(),
        north: b.getNorth(),
        west: b.getWest(),
        east: b.getEast()
      };
      if (!isInMiddleHalf(pos, bounds)) {
        map.panTo([pos.lat, pos.lng], { animate: true });
      }
    };

    const clearWatchOnly = () => {
      if (watchId !== null && navigator.geolocation) {
        try { navigator.geolocation.clearWatch(watchId); } catch {}
      }
      watchId = null;
    };

    const stopAll = () => {
      clearWatchOnly();
      pausedByHide = false;
      farToastShown = false;
      allowFar = false;
      needsZoom = false;
      errorToastShown = false;
      state = 'off';
      lastPos = null;
      layer.clearLayers();
      dotMarker = null;
      accCircle = null;
      syncBtn();
      onPosition?.(null);
    };

    const onFix = geo => {
      const pos = {
        lat: geo.coords.latitude,
        lng: geo.coords.longitude,
        accuracy: geo.coords.accuracy
      };
      const firstFix = !lastPos;
      lastPos = pos;
      errorToastShown = false;
      drawDot(pos);
      syncBtn();
      onPosition?.(pos);

      if (state === 'following') {
        const farCheck = isFarFromCity(pos, cityCenter, FAR_CITY_KM);
        if (farCheck.far && !allowFar) {
          state = 'watching';
          needsZoom = false;
          syncBtn();
          if (firstFix || !farToastShown) {
            farToastShown = true;
            notify(farCityMessage(cityName, farCheck.km), {
              actionLabel: '그래도 보기',
              ms: 6000,
              onAction: () => {
                allowFar = true;
                state = 'following';
                needsZoom = false;
                syncBtn();
                jumpTo(lastPos);
              }
            });
          }
        } else if (firstFix || needsZoom) {
          needsZoom = false;
          jumpTo(pos);
        } else {
          panIfOutsideMiddle(pos);
        }
      }
    };

    const onErr = err => {
      if (err && err.code === 1) {
        notify(geoErrorMessage(err), { ms: 4000 });
        stopAll();
        return;
      }
      if (!errorToastShown) {
        errorToastShown = true;
        notify(geoErrorMessage(err), { ms: 4000 });
      }
    };

    const startWatch = () => {
      if (!navigator.geolocation) {
        notify(geoErrorMessage(null), { ms: 4000 });
        return;
      }
      clearWatchOnly();
      watchId = navigator.geolocation.watchPosition(onFix, onErr, {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 10000
      });
    };

    map.on('dragstart', () => {
      if (state === 'following') {
        state = 'watching';
        needsZoom = false;
        syncBtn();
      }
    });

    const onVis = () => {
      if (document.hidden) {
        if (state !== 'off' && watchId !== null) {
          clearWatchOnly();
          pausedByHide = true;
        }
      } else if (pausedByHide && state !== 'off') {
        pausedByHide = false;
        startWatch();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    btn.addEventListener('click', e => {
      e.stopPropagation();
      const action = nextLocateAction(state, Boolean(lastPos));
      if (action === 'stop') {
        stopAll();
        return;
      }
      if (action === 'recenter') {
        state = 'following';
        needsZoom = false;
        syncBtn();
        if (lastPos) jumpTo(lastPos);
        else {
          needsZoom = true;
          startWatch();
        }
        return;
      }
      if (!navigator.geolocation) {
        notify(geoErrorMessage(null), { ms: 4000 });
        return;
      }
      state = 'following';
      farToastShown = false;
      allowFar = false;
      needsZoom = true;
      errorToastShown = false;
      syncBtn();
      startWatch();
    });

    return {
      getPos: () => lastPos,
      stop: stopAll,
      destroy: () => {
        stopAll();
        document.removeEventListener('visibilitychange', onVis);
        btn.remove();
      }
    };
  }

  window.TripLocate = { ...LocateLogic, attach };
})();
