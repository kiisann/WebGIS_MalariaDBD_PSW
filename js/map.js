// =====================================================================
// MODUL PETA LEAFLET, LAYER P1-P5, LEGENDA DINAMIS & INTERAKSI
// =====================================================================
window.AppState = {
  kecList: [],
  habitatList: [],
  periodeList: [],
  laporanList: [],
  years: [],
  activeYear: 2025,
  mapMode: "P4",
  selectedKec: "Negeri Katon",
  radiusMode: false,
  coordPickMode: false,
  playTimer: null
};

let map, kecLayer, habitatLayer, telantarLayer, laporanLayer, radiusLayer;

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3200);
}

function openTab(name) {
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === "tab-" + name));
  if (name === "grafik") {
    window.Charts.renderKecamatanCharts(
      window.AppState.selectedKec, window.AppState.kecList,
      window.AppState.periodeList, window.AppState.years, window.AppState.activeYear
    );
  }
}

function openModal(id) { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }

function initMap() {
  map = L.map("map", { zoomControl: true }).setView([-5.48, 105.14], 10);

  const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap | RBI BIG, BPS Pesawaran 2026, CHIRPS v3.0"
  });
  const sat = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
    attribution: "&copy; Esri World Imagery"
  });
  const light = L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
    attribution: "&copy; CartoDB Positron"
  });
  const esriStreet = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
  attribution: "&copy; Esri | RBI BIG, BPS Pesawaran 2026, CHIRPS v3.0"
});

  esriStreet.addTo(map);
  L.control.layers({ "Peta Jalan (Esri)": esriStreet, "Citra Satelit (Esri)": sat, "OpenStreetMap": osm }, null, { position: "topright" }).addTo(map);
  L.control.scale({ metric: true, imperial: false, position: "bottomleft" }).addTo(map);


  habitatLayer = L.layerGroup();
  telantarLayer = L.layerGroup().addTo(map);
  laporanLayer = L.layerGroup().addTo(map);
  radiusLayer = L.layerGroup().addTo(map);

  map.on("click", handleMapClick);
}

function getColorP4(skor) {
  if (skor >= 60) return "#dc2626";
  if (skor >= 35) return "#f59e0b";
  return "#22c55e";
}

function getColorP5(ch) {
  if (ch >= 3100) return "#084594";
  if (ch >= 2800) return "#2171b5";
  if (ch >= 2500) return "#4292c6";
  if (ch >= 2200) return "#6baed6";
  return "#bdd7e7";
}

function getColorP3(kep) {
  if (kep >= 520) return "#b10026";
  if (kep >= 440) return "#e31a1c";
  if (kep >= 340) return "#fc4e2a";
  if (kep >= 200) return "#feb24c";
  return "#ffeda0";
}

function renderLegend() {
  const box = document.getElementById("legendBox");
  const mode = window.AppState.mapMode;
  const yr = window.AppState.activeYear;

  if (mode === "P4") {
    box.innerHTML = `
      <div class="legend-title">P4: Zona Prioritas Vektor (${yr})</div>
      <div class="legend-sub">Klasifikasi: Manual (3 Kelas) &middot; Skor 0–100</div>
      <div class="legend-item"><span class="swatch" style="background:#dc2626"></span>Tinggi (&ge; 60) — Fokus Fogging</div>
      <div class="legend-item"><span class="swatch" style="background:#f59e0b"></span>Sedang (35 – 59,9) — PSN 3M Plus</div>
      <div class="legend-item"><span class="swatch" style="background:#22c55e"></span>Rendah (&lt; 35) — Surveilans Rutin</div>
    `;
  } else if (mode === "P5") {
    box.innerHTML = `
      <div class="legend-title">P5: Curah Hujan Tahunan (${yr})</div>
      <div class="legend-sub">Equal Interval (5 Kelas) &middot; Satuan: mm/tahun</div>
      <div class="legend-item"><span class="swatch" style="background:#084594"></span>&ge; 3.100 mm/thn (Sangat Tinggi)</div>
      <div class="legend-item"><span class="swatch" style="background:#2171b5"></span>2.800 – 3.099 mm/thn</div>
      <div class="legend-item"><span class="swatch" style="background:#4292c6"></span>2.500 – 2.799 mm/thn</div>
      <div class="legend-item"><span class="swatch" style="background:#6baed6"></span>2.200 – 2.499 mm/thn</div>
      <div class="legend-item"><span class="swatch" style="background:#bdd7e7"></span>&lt; 2.200 mm/thn</div>
    `;
  } else if (mode === "P3") {
    box.innerHTML = `
      <div class="legend-title">P3: Kepadatan Penduduk (2025)</div>
      <div class="legend-sub">Quantile (5 Kelas) &middot; Satuan: jiwa/km&sup2;</div>
      <div class="legend-item"><span class="swatch" style="background:#b10026"></span>&ge; 520 jiwa/km&sup2;</div>
      <div class="legend-item"><span class="swatch" style="background:#e31a1c"></span>440 – 519 jiwa/km&sup2;</div>
      <div class="legend-item"><span class="swatch" style="background:#fc4e2a"></span>340 – 439 jiwa/km&sup2;</div>
      <div class="legend-item"><span class="swatch" style="background:#feb24c"></span>200 – 339 jiwa/km&sup2;</div>
      <div class="legend-item"><span class="swatch" style="background:#ffeda0"></span>&lt; 200 jiwa/km&sup2;</div>
    `;
  } else if (mode === "P2") {
    const hc = window.APP_CONFIG.HABITAT_COLORS;
    box.innerHTML = `
      <div class="legend-title">P2: Jenis Habitat Fisik Vektor</div>
      <div class="legend-sub">Categorized (5 Kategori) &middot; RBI + Digitasi IK-11</div>
      ${Object.entries(hc).map(([k, col]) => `<div class="legend-item"><span class="swatch" style="background:${col}"></span>${k}</div>`).join("")}
    `;
  } else {
    box.innerHTML = `
      <div class="legend-title">P1: Administrasi Pesawaran</div>
      <div class="legend-sub">Single Symbol &middot; 11 Kecamatan (EPSG:4326)</div>
      <div class="legend-item"><span class="swatch" style="background:#e2e8f0;border:2px solid #334155"></span>Batas Kecamatan Pesawaran</div>
      <div class="legend-item"><span class="swatch" style="background:#dc2626"></span>26 Tambak Telantar (Digitasi Mandiri)</div>
    `;
  }
}

function renderKecamatanLayer() {
  const S = window.AppState;
  const metrics = window.Analysis.computeYearMetrics(S.kecList, S.periodeList, S.activeYear);

  if (kecLayer) map.removeLayer(kecLayer);

  const fc = {
    type: "FeatureCollection",
    features: metrics.map(m => ({ type: "Feature", geometry: m.geojson, properties: m }))
  };

  kecLayer = L.geoJSON(fc, {
    style: feat => {
      const p = feat.properties;
      let fill = "#e2e8f0", opacity = 0.72;
      if (S.mapMode === "P4") fill = getColorP4(p.skor_prioritas);
      else if (S.mapMode === "P5") fill = getColorP5(p.curah_hujan_mm);
      else if (S.mapMode === "P3") fill = getColorP3(p.kepadatan_2025);
      else if (S.mapMode === "P2") { fill = "#f8fafc"; opacity = 0.25; }
      return { color: "#1e293b", weight: 1.4, fillColor: fill, fillOpacity: opacity };
    },
    onEachFeature: (feat, layer) => {
      const p = feat.properties;
      layer.bindTooltip(`<b>${p.wadmkc}</b><br/>Skor ${p.tahun}: ${p.skor_prioritas} (${p.kelas_prioritas})`, { sticky: true });
      layer.bindPopup(`
        <div style="font-size:12.5px;min-width:220px;line-height:1.5;">
          <div style="font-weight:800;font-size:14px;margin-bottom:4px;">Kec. ${p.wadmkc} (${p.tahun})</div>
          <div>Prioritas: <span class="pill ${p.kelas_prioritas}">${p.kelas_prioritas} (${p.skor_prioritas})</span></div>
          <hr style="margin:6px 0;border:none;border-top:1px solid #e2e8f0;"/>
          <div>Curah Hujan: <b>${p.curah_hujan_mm.toLocaleString('id-ID')} mm/thn</b></div>
          <div>Permukiman Terpapar 500 m: <b>${p.luas_papar_ha} ha</b></div>
          <div>Kasus DBD / Malaria: <b>${p.kasus_dbd} / ${p.kasus_malaria}</b></div>
          <div>Kepadatan: <b>${p.kepadatan_2025} jiwa/km&sup2;</b> &middot; PHBS: <b>${p.ctps_phbs_pct}%</b></div>
          <button class="btn btn-primary full-w" style="margin-top:8px;" onclick="selectKecForChart('${p.wadmkc}')">📈 Lihat Grafik Tren &amp; DSS</button>
        </div>
      `);
      layer.on("click", (e) => {
        if (S.radiusMode || S.coordPickMode) {
          L.DomEvent.stopPropagation(e);
          layer.closePopup();
          handleMapClick(e);
          return;
        }
        S.selectedKec = p.wadmkc;
        document.getElementById("chartKecSelect").value = p.wadmkc;
      });
    }
  }).addTo(map);

  // Otomatis tampilkan habitat saat mode P2
  if (S.mapMode === "P2") {
    document.getElementById("toggleHabitat").checked = true;
    if (!map.hasLayer(habitatLayer)) habitatLayer.addTo(map);
  }

  // Update KPI & Ranking Table
  const sorted = [...metrics].sort((a, b) => b.skor_prioritas - a.skor_prioritas);
  document.getElementById("kpiTinggi").textContent = sorted.filter(x => x.kelas_prioritas === "Tinggi").length + " Kec";
  const avgHujan = sorted.reduce((a, b) => a + b.curah_hujan_mm, 0) / (sorted.length || 1);
  document.getElementById("kpiHujan").textContent = Math.round(avgHujan).toLocaleString("id-ID");
  const totKasus = sorted.reduce((a, b) => a + b.total_kasus, 0);
  document.getElementById("kpiKasus").textContent = totKasus.toLocaleString("id-ID");
  document.getElementById("kpiTopKec").textContent = sorted[0] ? `${sorted[0].wadmkc} (${sorted[0].skor_prioritas})` : "-";
  document.getElementById("rankYearLbl").textContent = S.activeYear;

  const tbody = document.getElementById("rankTableBody");
  tbody.innerHTML = sorted.map(m => `
    <tr onclick="focusKecamatan('${m.wadmkc}')">
      <td><b>${m.wadmkc}</b></td>
      <td>${Math.round(m.curah_hujan_mm)}</td>
      <td><b>${m.skor_prioritas}</b></td>
      <td><span class="pill ${m.kelas_prioritas}">${m.kelas_prioritas}</span></td>
    </tr>
  `).join("");

  renderLegend();
}

function renderHabitatLayers() {
  habitatLayer.clearLayers();
  telantarLayer.clearLayers();
  const hc = window.APP_CONFIG.HABITAT_COLORS;

  for (const h of window.AppState.habitatList) {
    const col = hc[h.jenis_habitat] || "#64748b";
    const layer = L.geoJSON(h.geojson, {
      style: { color: col, weight: 1, fillColor: col, fillOpacity: 0.65 }
    }).bindPopup(`<b>${h.jenis_habitat}</b><br/>Luas: ${h.luas_ha} ha<br/>Sumber: ${h.sumber}`);
    habitatLayer.addLayer(layer);

    if ((h.jenis_habitat || "").toLowerCase().includes("terlantar") || (h.jenis_habitat || "").toLowerCase().includes("telantar")) {
      const tLayer = L.geoJSON(h.geojson, {
        style: { color: "#991b1b", weight: 1.5, fillColor: "#ef4444", fillOpacity: 0.85 }
      }).bindPopup(`<b>Tambak Telantar (Digitasi Mandiri IK-11)</b><br/>Luas: ${h.luas_ha} ha`);
      telantarLayer.addLayer(tLayer);
    }
  }
}

function renderLaporanMarkers() {
  laporanLayer.clearLayers();
  for (const l of window.AppState.laporanList) {
    const color = l.status_risiko === "Tinggi" ? "#dc2626" : (l.status_risiko === "Sedang" ? "#f59e0b" : "#16a34a");
    const marker = L.circleMarker([l.latitude, l.longitude], {
      radius: 7, fillColor: color, color: "#ffffff", weight: 2, fillOpacity: 0.95
    }).bindPopup(`
      <b>${l.nama_lokasi}</b><br/>
      Jenis: ${l.jenis_habitat} &middot; Risiko: <b>${l.status_risiko}</b><br/>
      Kecamatan: ${l.wadmkc || "-"}<br/>
      <small>${l.catatan || ""}</small>
    `);
    laporanLayer.addLayer(marker);
  }
}

function focusKecamatan(wadmkc) {
  window.AppState.selectedKec = wadmkc;
  document.getElementById("chartKecSelect").value = wadmkc;
  if (kecLayer) {
    kecLayer.eachLayer(l => {
      if (l.feature.properties.wadmkc === wadmkc) {
        map.fitBounds(l.getBounds(), { padding: [30, 30] });
        l.openPopup();
      }
    });
  }
}

function selectKecForChart(wadmkc) {
  window.AppState.selectedKec = wadmkc;
  document.getElementById("chartKecSelect").value = wadmkc;
  openTab("grafik");
}

function syncYearSlider(keepYear) {
  const S = window.AppState;
  S.years = [...new Set(S.periodeList.map(p => Number(p.tahun)))].sort((a, b) => a - b);
  const slider = document.getElementById("yearSlider");
  slider.min = 0;
  slider.max = Math.max(0, S.years.length - 1);

  if (keepYear && S.years.includes(Number(keepYear))) {
    S.activeYear = Number(keepYear);
  } else {
    S.activeYear = S.years[S.years.length - 1] || 2025;
  }
  slider.value = S.years.indexOf(S.activeYear);
  document.getElementById("activeYearBadge").textContent = S.activeYear;
  document.getElementById("yearTicks").innerHTML = S.years.map(y => `<span>${y}</span>`).join("");
}

function toggleRadiusMode() {
  window.AppState.radiusMode = !window.AppState.radiusMode;
  window.AppState.coordPickMode = false;
  const btn = document.getElementById("btnPickRadius");
  btn.textContent = window.AppState.radiusMode ? "❌ Batal Mode Klik Peta" : "🎯 Klik Lokasi di Peta";
  if (window.AppState.radiusMode) showToast("Klik titik mana saja di peta Pesawaran untuk analisis radius!");
}

function toggleCoordPickMode() {
  window.AppState.coordPickMode = !window.AppState.coordPickMode;
  window.AppState.radiusMode = false;
  const btn = document.getElementById("btnPickCoord");
  btn.textContent = window.AppState.coordPickMode ? "❌ Batal Ambil Koordinat" : "📍 Ambil Koordinat dari Klik Peta";
  if (window.AppState.coordPickMode) showToast("Klik lokasi temuan di peta untuk mengisi Latitude & Longitude!");
}

function clearRadiusAnalysis() {
  radiusLayer.clearLayers();
  document.getElementById("radiusResult").innerHTML = "Analisis dibersihkan. Klik <b>Klik Lokasi di Peta</b> untuk mulai lagi.";
}

async function handleMapClick(e) {
  const { lat, lng } = e.latlng;
  if (window.AppState.coordPickMode) {
    document.getElementById("lapLat").value = lat.toFixed(6);
    document.getElementById("lapLon").value = lng.toFixed(6);
    toggleCoordPickMode();
    showToast("Koordinat berhasil diambil dari peta!");
    return;
  }

  if (window.AppState.radiusMode) {
    const radiusM = Number(document.getElementById("radiusSelect").value);
    radiusLayer.clearLayers();
    L.circle([lat, lng], { radius: radiusM, color: "#0284c7", fillColor: "#38bdf8", fillOpacity: 0.22, weight: 2 }).addTo(radiusLayer);
    L.circleMarker([lat, lng], { radius: 6, color: "#0f172a", fillColor: "#0284c7", fillOpacity: 1 }).addTo(radiusLayer);

    let res = await window.DB.rpcRadiusQuery(lng, lat, radiusM);
    if (!res) {
      res = window.Analysis.turfRadiusQuery(lng, lat, radiusM, window.AppState.kecList, window.AppState.habitatList);
    }

    const level = res.jumlah_tambak_telantar > 0 || res.jumlah_habitat_terdeteksi >= 3 ? "Tinggi" : (res.jumlah_habitat_terdeteksi > 0 ? "Sedang" : "Rendah");
    document.getElementById("radiusResult").innerHTML = `
      <div><b>Lokasi Titik:</b> ${lat.toFixed(5)}, ${lng.toFixed(5)}</div>
      <div><b>Wilayah (Point-in-Polygon):</b> Kec. ${res.kecamatan}</div>
      <div><b>Radius Buffer:</b> ${res.radius_m} m</div>
      <div><b>Habitat Terdeteksi:</b> ${res.jumlah_habitat_terdeteksi} poligon (${res.total_luas_habitat_ha} ha)</div>
      <div><b>Tambak Telantar di Radius:</b> ${res.jumlah_tambak_telantar} objek</div>
      <div style="margin-top:5px;"><b>Risiko Lokal:</b> <span class="pill ${level}">${level}</span></div>
      <div style="font-size:10.5px;color:#64748b;margin-top:5px;">Engine: ${res.engine}</div>
    `;
    toggleRadiusMode();
  }
}

async function bootApp() {
  window.DB.init();
  initMap();

  try {
    window.AppState.kecList = await window.DB.fetchKecamatan();
    window.AppState.habitatList = await window.DB.fetchHabitat();
    window.AppState.periodeList = await window.DB.fetchPeriode();
    window.AppState.laporanList = await window.DB.fetchLaporan();
  } catch (err) {
    console.error(err);
    showToast("Gagal memuat dari Supabase, menggunakan data fallback.");
    window.AppState.kecList = window.SEED_KECAMATAN;
    window.AppState.habitatList = window.SEED_HABITAT;
    window.AppState.periodeList = window.SEED_PERIODE;
    window.AppState.laporanList = window.SEED_LAPORAN;
  }

  // Isi dropdown kecamatan
  const sortedNames = window.AppState.kecList.map(k => k.wadmkc).sort();
  ["chartKecSelect", "crudKec"].forEach(id => {
    document.getElementById(id).innerHTML = sortedNames.map(n => `<option value="${n}">${n}</option>`).join("");
  });

  syncYearSlider(2025);
  renderHabitatLayers();
  renderKecamatanLayer();
  renderLaporanMarkers();
  window.CrudUI.renderLaporanList();

  // Event listeners
  document.getElementById("mapModeSelect").addEventListener("change", e => {
    window.AppState.mapMode = e.target.value;
    renderKecamatanLayer();
  });

  document.getElementById("yearSlider").addEventListener("input", e => {
    window.AppState.activeYear = window.AppState.years[Number(e.target.value)];
    document.getElementById("activeYearBadge").textContent = window.AppState.activeYear;
    renderKecamatanLayer();
  });

  document.getElementById("playBtn").addEventListener("click", () => {
    const S = window.AppState;
    const btn = document.getElementById("playBtn");
    if (S.playTimer) {
      clearInterval(S.playTimer);
      S.playTimer = null;
      btn.textContent = "▶";
      return;
    }
    btn.textContent = "⏸";
    S.playTimer = setInterval(() => {
      const idx = (S.years.indexOf(S.activeYear) + 1) % S.years.length;
      S.activeYear = S.years[idx];
      document.getElementById("yearSlider").value = idx;
      document.getElementById("activeYearBadge").textContent = S.activeYear;
      renderKecamatanLayer();
    }, 1300);
  });

  document.getElementById("toggleHabitat").addEventListener("change", e => {
    e.target.checked ? habitatLayer.addTo(map) : map.removeLayer(habitatLayer);
  });
  document.getElementById("toggleTelantar").addEventListener("change", e => {
    e.target.checked ? telantarLayer.addTo(map) : map.removeLayer(telantarLayer);
  });
  document.getElementById("toggleLaporan").addEventListener("change", e => {
    e.target.checked ? laporanLayer.addTo(map) : map.removeLayer(laporanLayer);
  });
  document.getElementById("chartKecSelect").addEventListener("change", e => {
    window.AppState.selectedKec = e.target.value;
    window.Charts.renderKecamatanCharts(e.target.value, window.AppState.kecList, window.AppState.periodeList, window.AppState.years, window.AppState.activeYear);
  });
}

window.addEventListener("DOMContentLoaded", bootApp);
