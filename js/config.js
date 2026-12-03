// =====================================================================
// KONFIGURASI SUPABASE & BOBOT MODEL DSS (Kelompok IK-11)
// Isi SUPABASE_URL dan SUPABASE_ANON_KEY dari Project Settings > API di Supabase
// =====================================================================
window.APP_CONFIG = {
  SUPABASE_URL: "https://wizchzfpgvyaajseyzgt.supabase.co",       // Contoh: "https://xxxxxxxxxxxx.supabase.co"
  SUPABASE_ANON_KEY: "sb_publishable_jVW8pFbWwhNvdmatNy2SeQ_EeldZHUp",  // Contoh: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

  // Bobot 5 parameter skor prioritas (total = 1.00)
  WEIGHTS: {
    papar: 0.30,      // Luas permukiman terpapar buffer 500 m habitat
    ir: 0.25,         // Incidence Rate gabungan Malaria + DBD per 10.000 penduduk
    hujan: 0.20,      // Curah hujan tahunan CHIRPS (dinamis per periode)
    kepadatan: 0.15,  // Kepadatan penduduk (jiwa/km2)
    phbs: 0.10        // Invers CTPS / PHBS (%)
  },

  // Ambang klasifikasi Manual 3 kelas (Peta P4)
  THRESHOLDS: {
    tinggi: 60,
    sedang: 35
  },

  HABITAT_COLORS: {
    "Tambak": "#38a8ff",
    "Empang": "#14b8a6",
    "Rawa": "#65a30d",
    "Sungai": "#1d4ed8",
    "Tambak Terlantar": "#dc2626"
  }
};
