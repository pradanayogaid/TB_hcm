import { useEffect, useRef, useState } from 'react';

let leafletPromise = null;

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);
  if (!leafletPromise) {
    leafletPromise = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(css);

      const js = document.createElement('script');
      js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      js.onload = () => resolve(window.L);
      js.onerror = () => {
        leafletPromise = null;
        reject(new Error('Peta gagal dimuat.'));
      };
      document.head.appendChild(js);
    });
  }
  return leafletPromise;
}

export default function SerlokMap({
  latitude,
  longitude,
  accuracy,
  draggable = true,
  onChange,
}) {
  const mapElRef = useRef(null);
  const [coords, setCoords] = useState({
    latitude: latitude != null ? Number(latitude) : null,
    longitude: longitude != null ? Number(longitude) : null,
    accuracy: accuracy != null ? Number(accuracy) : null,
  });

  useEffect(() => {
    let active = true;
    let mapInstance = null;

    const emit = (next) => {
      if (!active) return;
      setCoords(next);
      if (onChange) onChange(next);
    };

    const gpsPromise =
      draggable && window.isSecureContext && navigator.geolocation
        ? new Promise((resolve) => {
            navigator.geolocation.getCurrentPosition(
              (p) =>
                resolve({
                  latitude: p.coords.latitude,
                  longitude: p.coords.longitude,
                  accuracy: p.coords.accuracy,
                }),
              () => resolve(null),
              { enableHighAccuracy: true, timeout: 15000 }
            );
          })
        : Promise.resolve(null);

    (async () => {
      let L;
      try {
        L = await loadLeaflet();
      } catch {
        const pos = await gpsPromise;
        if (pos) emit(pos);
        return;
      }

      if (!active || !mapElRef.current) return;

      const start =
        latitude != null && longitude != null
          ? [Number(latitude), Number(longitude)]
          : [-7.2575, 112.7521];

      mapInstance = L.map(mapElRef.current).setView(start, 16);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap contributors',
      }).addTo(mapInstance);

      const marker = L.marker(start, { draggable }).addTo(mapInstance);
      let currentAcc = accuracy != null ? Number(accuracy) : null;

      const moveTo = (lat, lng, acc = currentAcc) => {
        currentAcc = acc;
        emit({ latitude: lat, longitude: lng, accuracy: acc });
      };

      marker.on('dragend', () => {
        const ll = marker.getLatLng();
        moveTo(ll.lat, ll.lng);
      });

      setTimeout(() => {
        if (mapInstance) mapInstance.invalidateSize();
      }, 60);

      if (!draggable) {
        moveTo(start[0], start[1], currentAcc);
        return;
      }

      mapInstance.on('click', (e) => {
        marker.setLatLng(e.latlng);
        moveTo(e.latlng.lat, e.latlng.lng);
      });

      const pos = await gpsPromise;
      if (pos && active && mapInstance) {
        marker.setLatLng([pos.latitude, pos.longitude]);
        mapInstance.setView([pos.latitude, pos.longitude], 17);
        moveTo(pos.latitude, pos.longitude, pos.accuracy);
      }
    })();

    return () => {
      active = false;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
  }, [draggable]);

  return (
    <div className="serlok-wrap">
      <div ref={mapElRef} id="serlokMap" className="serlok-map" />
      <div className="muted" id="serlokReadout">
        {coords.latitude != null && coords.longitude != null
          ? `${Number(coords.latitude).toFixed(7)}, ${Number(coords.longitude).toFixed(7)}${
              coords.accuracy ? ` · akurasi ±${Math.round(coords.accuracy)} m` : ''
            }`
          : 'Titik belum dipilih — klik peta atau geser marker.'}
      </div>
    </div>
  );
}
