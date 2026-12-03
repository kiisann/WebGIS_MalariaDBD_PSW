// =====================================================================
// MODUL GRAFIK TREN MULTI-PERIODE & BREAKDOWN SKOR (Chart.js)
// =====================================================================
window.Charts = (() => {
  let trendChart = null;
  let paramChart = null;

  function renderKecamatanCharts(wadmkc, kecList, periodeList, years, activeYear) {
    const dssBox = document.getElementById("dssSummaryBox");
    const activeMetrics = window.Analysis.computeYearMetrics(kecList, periodeList, activeYear);
    const cur = activeMetrics.find(x => x.wadmkc === wadmkc) || activeMetrics[0];
    if (!cur) return;

    dssBox.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <b style="font-size:14px;">Kec. ${cur.wadmkc} (${activeYear})</b>
        <span class="pill ${cur.kelas_prioritas}">${cur.kelas_prioritas} (${cur.skor_prioritas})</span>
      </div>
      <div>Curah Hujan: <b>${cur.curah_hujan_mm.toLocaleString('id-ID')} mm/thn</b> &middot; Kasus: <b>${cur.total_kasus.toLocaleString('id-ID')}</b> (DBD ${cur.kasus_dbd}, Malaria ${cur.kasus_malaria})</div>
      <div>Permukiman Terpapar 500 m: <b>${cur.luas_papar_ha} ha</b> &middot; Kepadatan: <b>${cur.kepadatan_2025} jiwa/km&sup2;</b> &middot; PHBS: <b>${cur.ctps_phbs_pct}%</b></div>
      <div style="margin-top:6px;padding:7px;background:#f0fdfa;border-left:3px solid #0f766e;border-radius:4px;font-size:11.5px;">
        <b>Rekomendasi DSS:</b> ${window.Analysis.getRecommendation(cur.kelas_prioritas)}
      </div>
    `;

    // Hitung tren curah hujan & skor lintas semua tahun tersedia (2021-2025 + 2026+)
    const chSeries = [];
    const skorSeries = [];
    for (const yr of years) {
      const m = window.Analysis.computeYearMetrics(kecList, periodeList, yr).find(x => x.wadmkc === cur.wadmkc);
      chSeries.push(m ? m.curah_hujan_mm : null);
      skorSeries.push(m ? m.skor_prioritas : null);
    }

    const ctx1 = document.getElementById("trendChart").getContext("2d");
    if (trendChart) trendChart.destroy();
    trendChart = new Chart(ctx1, {
      type: "line",
      data: {
        labels: years.map(String),
        datasets: [
          {
            label: "Skor Prioritas (0-100)",
            data: skorSeries,
            borderColor: "#dc2626",
            backgroundColor: "rgba(220,38,38,0.12)",
            yAxisID: "y",
            tension: 0.3,
            fill: true,
            pointRadius: 4
          },
          {
            label: "Curah Hujan (mm/thn)",
            data: chSeries,
            borderColor: "#0284c7",
            backgroundColor: "rgba(2,132,199,0.08)",
            yAxisID: "y1",
            tension: 0.3,
            borderDash: [4, 3],
            pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { boxWidth: 12, font: { size: 11 } } } },
        scales: {
          y: { position: "left", min: 0, max: 100, title: { display: true, text: "Skor", font: { size: 10 } } },
          y1: { position: "right", grid: { drawOnChartArea: false }, title: { display: true, text: "mm", font: { size: 10 } } }
        }
      }
    });

    const ctx2 = document.getElementById("paramChart").getContext("2d");
    if (paramChart) paramChart.destroy();
    paramChart = new Chart(ctx2, {
      type: "bar",
      data: {
        labels: ["Terpapar 500m (30%)", "IR Kasus (25%)", "Curah Hujan (20%)", "Kepadatan (15%)", "Inv. PHBS (10%)"],
        datasets: [{
          label: "Kontribusi Poin",
          data: [cur.breakdown.papar, cur.breakdown.ir, cur.breakdown.hujan, cur.breakdown.kepadatan, cur.breakdown.phbs],
          backgroundColor: ["#0f766e", "#dc2626", "#0284c7", "#d97706", "#7c3aed"],
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, max: 35 } }
      }
    });
  }

  return { renderKecamatanCharts };
})();
