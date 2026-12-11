// Nirapod Parking - Leaflet + OpenStreetMap + MarkerCluster Controller

(function () {
  let map = null;
  let clusterGroup = null;
  let userLocationMarker = null;
  const markersBySpotId = new Map();
  let onSelectSpotCb = null;
  let onBookSpotCb = null;

  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  function formatDurationPrice(hourlyRate, durationMode) {
    if (durationMode === 'Full Day') {
      return `৳${Math.round(hourlyRate * 7)}/day`;
    }
    if (durationMode === 'Overnight') {
      return `৳${Math.round(hourlyRate * 5)}/night`;
    }
    if (durationMode === 'Monthly') {
      return `৳${(Math.round(hourlyRate * 90)).toLocaleString('en-US')}/mo`;
    }
    return `৳${hourlyRate}/hr`;
  }

  function createPriceMarkerIcon(spot, durationMode, isSelected) {
    const priceLabel = formatDurationPrice(spot.hourlyRate, durationMode);
    const typeClass = spot.vehicleType === 'BIKE' ? 'bike' : '';
    const activeClass = isSelected ? 'active' : '';
    const iconTag = spot.vehicleType === 'BIKE' ? '🏍️' : '🚗';

    return L.divIcon({
      className: 'np-marker-wrapper',
      html: `<div class="np-price-marker ${typeClass} ${activeClass}"><span>${iconTag}</span><span>${priceLabel}</span></div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
      popupAnchor: [0, -18]
    });
  }

  function buildPopupHtml(spot, durationMode) {
    const priceLabel = formatDurationPrice(spot.hourlyRate, durationMode);
    const typeLabel = spot.vehicleType === 'BIKE' ? 'Motorcycle' : 'Car';
    const badges = [
      spot.verifiedHost ? '✓ Verified' : '',
      spot.hasCctv ? 'CCTV' : '',
      spot.hasGuard ? 'Guard' : ''
    ]
      .filter(Boolean)
      .join(' • ');

    return `
      <div class="text-slate-900 text-xs">
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${
            spot.vehicleType === 'BIKE' ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'
          }">${typeLabel}</span>
          <span class="text-xs font-extrabold text-emerald-700">${priceLabel}</span>
        </div>
        <div class="font-extrabold text-sm leading-snug text-slate-900">${spot.title}</div>
        <div class="text-[11px] text-emerald-700 font-semibold mt-0.5">${spot.flatBay}</div>
        <div class="text-[11px] text-slate-500 mt-0.5 leading-snug">${spot.fullAddress}</div>
        <div class="text-[10px] text-slate-600 font-semibold mt-1">${badges}</div>
        <button
          type="button"
          data-map-book-id="${spot.id}"
          class="mt-2 w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
        >
          Book Now
        </button>
      </div>
    `;
  }

  function init(containerId, onSelectSpot, onBookSpot) {
    if (map) return;
    onSelectSpotCb = onSelectSpot;
    onBookSpotCb = onBookSpot;

    map = L.map(containerId, {
      center: [23.758, 90.386],
      zoom: 13,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    clusterGroup = L.markerClusterGroup({
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      maxClusterRadius: 42,
      spiderfyDistanceMultiplier: 1.9,
      iconCreateFunction: function (cluster) {
        const count = cluster.getChildCount();
        return L.divIcon({
          className: 'np-cluster-wrapper',
          html: `<div class="np-cluster-icon"><span>${count}</span><span class="np-cluster-sub">SPOTS</span></div>`,
          iconSize: L.point(44, 44)
        });
      }
    });

    map.addLayer(clusterGroup);

    map.on('popupopen', function (e) {
      const popupEl = e.popup.getElement();
      if (!popupEl) return;
      const btn = popupEl.querySelector('[data-map-book-id]');
      if (btn) {
        btn.addEventListener('click', function () {
          const spotId = btn.getAttribute('data-map-book-id');
          if (onBookSpotCb) onBookSpotCb(spotId);
        });
      }
    });

    invalidate();
    window.addEventListener('resize', invalidate);
  }

  function renderMarkers(spots, durationMode, selectedSpotId) {
    if (!map || !clusterGroup) return;

    clusterGroup.clearLayers();
    markersBySpotId.clear();

    spots.forEach((spot) => {
      const marker = L.marker([spot.lat, spot.lng], {
        icon: createPriceMarkerIcon(spot, durationMode, spot.id === selectedSpotId)
      });

      marker.bindPopup(buildPopupHtml(spot, durationMode), {
        maxWidth: 230,
        autoPanPadding: [24, 24]
      });
      marker.on('click', function () {
        if (onSelectSpotCb) onSelectSpotCb(spot.id, false);
      });

      markersBySpotId.set(spot.id, marker);
      clusterGroup.addLayer(marker);
    });
  }

  function setSelectedSpot(spotId) {
    markersBySpotId.forEach((marker, id) => {
      const el = marker.getElement();
      if (!el) return;
      const pill = el.querySelector('.np-price-marker');
      if (pill) {
        pill.classList.toggle('active', id === spotId);
      }
    });
  }

  function focusSpot(spot) {
    if (!map || !clusterGroup || !spot) return;
    const marker = markersBySpotId.get(spot.id);
    if (!marker) {
      map.flyTo([spot.lat, spot.lng], 17, { duration: 0.65 });
      return;
    }

    clusterGroup.zoomToShowLayer(marker, function () {
      map.panTo(marker.getLatLng(), { animate: true });
      setSelectedSpot(spot.id);
      marker.openPopup();
    });
  }

  function setUserLocation(lat, lng) {
    if (!map) return;
    if (userLocationMarker) {
      map.removeLayer(userLocationMarker);
    }
    const pulseIcon = L.divIcon({
      className: 'np-marker-wrapper',
      html: '<div class="np-user-pulse" title="Your Current GPS Location"></div>',
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
    userLocationMarker = L.marker([lat, lng], { icon: pulseIcon })
      .addTo(map)
      .bindPopup('<div class="text-xs font-bold text-slate-800">📍 Your Location (GPS Active)</div>');
    map.flyTo([lat, lng], 14, { duration: 0.7 });
  }

  function clearUserLocation() {
    if (map && userLocationMarker) {
      map.removeLayer(userLocationMarker);
      userLocationMarker = null;
    }
  }

  function fitDhakaOverview() {
    if (!map) return;
    map.flyTo([23.758, 90.386], 13, { duration: 0.6 });
  }

  function invalidate() {
    if (!map) return;
    setTimeout(() => {
      map.invalidateSize();
    }, 80);
    setTimeout(() => {
      map.invalidateSize();
    }, 260);
  }

  window.NirapodMap = {
    init,
    haversineKm,
    formatDurationPrice,
    renderMarkers,
    setSelectedSpot,
    focusSpot,
    setUserLocation,
    clearUserLocation,
    fitDhakaOverview,
    invalidate
  };
})();
