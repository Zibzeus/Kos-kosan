(function (root) {
  'use strict';

  const START_CASH = 15_000_000;
  const START_DIAMONDS = 15;
  const DAYS_PER_MONTH = 30;
  const DAY_MS_1X = 10_000;
  const MAX_OFFLINE_DAYS = 5;
  const BANKRUPT_LIMIT = -5_000_000;
  const RENOV_COST = 2_800_000;
  const RENOV_DAYS = 2;
  const CHECK_COST = 200_000;
  const BASE_RENT_F1 = 1_200_000;
  const BASE_BILL_OCCUPIED = 130_000;
  const BASE_BILL_EMPTY = 35_000;

  const FLOOR_SPECS = [
    null,
    { floor: 1, cost: 0, minLevel: 1, days: 0, baseRent: 1_200_000 },
    { floor: 2, cost: 18_000_000, minLevel: 2, days: 3, baseRent: 1_450_000 },
    { floor: 3, cost: 32_000_000, minLevel: 4, days: 4, baseRent: 1_750_000 },
    { floor: 4, cost: 48_000_000, minLevel: 6, days: 5, baseRent: 2_100_000 },
    { floor: 5, cost: 70_000_000, minLevel: 8, days: 5, baseRent: 2_500_000 },
    { floor: 6, cost: 95_000_000, minLevel: 10, days: 6, baseRent: 2_950_000 },
    { floor: 7, cost: 130_000_000, minLevel: 12, days: 6, baseRent: 3_450_000 },
    { floor: 8, cost: 175_000_000, minLevel: 14, days: 7, baseRent: 4_000_000 }
  ];

  const FURNITURE_SLOTS = {
    kasur: {
      id: 'kasur', label: 'Kasur', icon: '🛏️',
      levels: [
        { name: 'Belum Ada', cost: 0, rent: 0, bill: 0 },
        { name: 'Kasur Busa', cost: 700_000, rent: 120_000, bill: 0 },
        { name: 'Springbed Nyaman', cost: 1_400_000, rent: 260_000, bill: 0 },
        { name: 'King Size Hotel', cost: 2_400_000, rent: 440_000, bill: 0 }
      ]
    },
    lemari: {
      id: 'lemari', label: 'Lemari', icon: '🚪',
      levels: [
        { name: 'Belum Ada', cost: 0, rent: 0, bill: 0 },
        { name: 'Lemari Plastik', cost: 500_000, rent: 90_000, bill: 0 },
        { name: 'Lemari Kayu 2 Pintu', cost: 1_100_000, rent: 200_000, bill: 0 },
        { name: 'Walk-in Wardrobe', cost: 1_900_000, rent: 340_000, bill: 0 }
      ]
    },
    meja: {
      id: 'meja', label: 'Meja WFH', icon: '🪑',
      levels: [
        { name: 'Belum Ada', cost: 0, rent: 0, bill: 0 },
        { name: 'Meja Belajar', cost: 400_000, rent: 80_000, bill: 0 },
        { name: 'Meja WFH + Kursi', cost: 950_000, rent: 180_000, bill: 0 },
        { name: 'Setup Studio Pro', cost: 1_700_000, rent: 320_000, bill: 0 }
      ]
    },
    ac: {
      id: 'ac', label: 'Pendingin / AC', icon: '❄️',
      levels: [
        { name: 'Belum Ada', cost: 0, rent: 0, bill: 0 },
        { name: 'Kipas Angin', cost: 350_000, rent: 70_000, bill: 25_000 },
        { name: 'AC Split 1/2 PK', cost: 1_400_000, rent: 320_000, bill: 75_000 },
        { name: 'AC Inverter Senyap', cost: 2_600_000, rent: 560_000, bill: 65_000 }
      ]
    },
    wifi: {
      id: 'wifi', label: 'WiFi & Router', icon: '📶',
      levels: [
        { name: 'Belum Ada', cost: 0, rent: 0, bill: 0 },
        { name: 'WiFi Standar', cost: 350_000, rent: 90_000, bill: 25_000 },
        { name: 'Fiber 100 Mbps', cost: 850_000, rent: 210_000, bill: 45_000 },
        { name: 'Mesh Gaming 1 Gbps', cost: 1_600_000, rent: 370_000, bill: 60_000 }
      ]
    },
    km_dalam: {
      id: 'km_dalam', label: 'KM Dalam', icon: '🚿',
      levels: [
        { name: 'KM Luar', cost: 0, rent: 0, bill: 0 },
        { name: 'KM Dalam Standar', cost: 1_800_000, rent: 380_000, bill: 40_000 },
        { name: 'Shower + Water Heater', cost: 3_200_000, rent: 680_000, bill: 60_000 },
        { name: 'Kamar Mandi VIP', cost: 5_000_000, rent: 1_050_000, bill: 80_000 }
      ]
    },
    elektronik: {
      id: 'elektronik', label: 'TV & Kulkas', icon: '📺',
      levels: [
        { name: 'Belum Ada', cost: 0, rent: 0, bill: 0 },
        { name: 'Mini Kulkas', cost: 900_000, rent: 180_000, bill: 30_000 },
        { name: 'Smart TV + Kulkas', cost: 2_000_000, rent: 410_000, bill: 55_000 },
        { name: 'Home Theater Suite', cost: 3_500_000, rent: 700_000, bill: 75_000 }
      ]
    }
  };

  const SLOT_KEYS = Object.keys(FURNITURE_SLOTS);

  const SHARED_FACILITIES = {
    parkir: { id: 'parkir', label: 'Lahan Parkir Motor', cost: 3_500_000, rentPct: 0.10, bill: 80_000, desc: 'Parkiran rapi berpaving (+10% sewa)' },
    dapur: { id: 'dapur', label: 'Dapur Bersama', cost: 4_200_000, rentPct: 0.10, bill: 120_000, desc: 'Kompor & kulkas bersama (+10% sewa)' },
    laundry_kos: { id: 'laundry_kos', label: 'Mesin Cuci Bersama', cost: 5_500_000, rentPct: 0.12, bill: 160_000, desc: 'Cuci mandiri anak kos (+12% sewa)' },
    taman: { id: 'taman', label: 'Taman & Gazebo', cost: 4_800_000, rentPct: 0.10, bill: 70_000, desc: 'Area santai asri (+10% sewa, +5 Rep)' },
    cctv: { id: 'cctv', label: 'CCTV & Gerbang', cost: 6_000_000, rentPct: 0.08, bill: 110_000, desc: 'Keamanan 24 jam & cegah pungli (+8% sewa)' },
    lift: { id: 'lift', label: 'Lift Gedung', cost: 18_000_000, rentPct: 0.18, bill: 450_000, minFloors: 2, desc: 'Akses cepat lantai atas (+18% sewa, butuh Lt.2+)' }
  };

  const STAFF_ROLES = {
    kebersihan: { id: 'kebersihan', label: 'Ibu Kebersihan', salary: 1_200_000, desc: 'Jaga kebersihan kos & kondisi kamar otomatis.' },
    satpam: { id: 'satpam', label: 'Pak Satpam', salary: 1_500_000, desc: 'Naikkan keamanan harian & halau pungli/maling.' },
    kasir: { id: 'kasir', label: 'Kasir Warung', salary: 1_100_000, desc: 'Auto-restock stok Warung & +15% penjualan.' },
    admin: { id: 'admin', label: 'Admin Kos', salary: 1_800_000, desc: 'Kurangi risiko nunggak 50% & tagih tunggakan otomatis.' }
  };

  const WARUNG_LEVELS = [
    { level: 0, label: 'Lahan Warung', upgradeCost: 4_500_000, minLevel: 1, dailyTraffic: 0, monthlyBill: 0 },
    { level: 1, label: 'Warung Kos', upgradeCost: 16_000_000, minLevel: 1, dailyTraffic: 1.0, monthlyBill: 350_000 },
    { level: 2, label: 'Kos Minimart', upgradeCost: 45_000_000, minLevel: 3, dailyTraffic: 1.65, monthlyBill: 850_000 },
    { level: 3, label: 'Hypermart Kos', upgradeCost: 0, minLevel: 6, dailyTraffic: 2.5, monthlyBill: 1_600_000 }
  ];

  const WARUNG_ITEMS = {
    mie: { id: 'mie', label: 'Mie Instan (Dus)', buyPrice: 45_000, sellPrice: 72_000, maxStock: 30 },
    kopi: { id: 'kopi', label: 'Kopi & Es Teh', buyPrice: 24_000, sellPrice: 45_000, maxStock: 40 },
    galon: { id: 'galon', label: 'Air Galon Isi', buyPrice: 12_000, sellPrice: 22_000, maxStock: 35 },
    telur: { id: 'telur', label: 'Telur Segar (Tray)', buyPrice: 36_000, sellPrice: 54_000, maxStock: 25 },
    sabun: { id: 'sabun', label: 'Paket Sabun & Cuci', buyPrice: 28_000, sellPrice: 48_000, maxStock: 30 }
  };

  const BIZ_TYPES = {
    warmindo: { id: 'warmindo', label: 'Warmindo 24 Jam', cost: 8_000_000, dailyBase: 260_000, bill: 600_000, color: '#ef4444' },
    laundry: { id: 'laundry', label: 'Laundry Kiloan', cost: 11_000_000, dailyBase: 340_000, bill: 750_000, color: '#0ea5e9' },
    kafe: { id: 'kafe', label: 'Kafe Kopi Susu', cost: 16_000_000, dailyBase: 480_000, bill: 1_100_000, color: '#92400e' },
    spbu: { id: 'spbu', label: 'SPBU Mini', cost: 24_000_000, dailyBase: 690_000, bill: 1_400_000, color: '#dc2626' },
    cabang_kos: { id: 'cabang_kos', label: 'Cabang Kos Baru', cost: 30_000_000, dailyBase: 860_000, bill: 1_650_000, color: '#10b981' },
    apartemen: { id: 'apartemen', label: 'Apartemen Mini', cost: 48_000_000, dailyBase: 1_350_000, bill: 2_600_000, color: '#6366f1' }
  };

  const DISTRICT_PLOTS = [
    { id: 'plot_samping', name: 'Tanah Samping', price: 12_000_000, minLevel: 1, landmark: false, gx0: -3.65, gy0: -0.35, gx1: -2.45, gy1: 0.65 },
    { id: 'plot_pojok', name: 'Tanah Pojok', price: 18_000_000, minLevel: 2, landmark: false, gx0: 4.35, gy0: 1.35, gx1: 5.55, gy1: 2.35 },
    { id: 'plot_utara', name: 'Kavling Utara 4', price: 30_000_000, minLevel: 3, landmark: false, gx0: -3.15, gy0: -2.25, gx1: -1.85, gy1: -1.15 },
    { id: 'plot_blokc', name: 'Ruko Blok C', price: 50_000_000, minLevel: 4, landmark: false, gx0: 4.35, gy0: -1.85, gx1: 5.55, gy1: -0.75 },
    { id: 'plot_jembatan', name: 'Jembatan Pulau Wisata', price: 85_000_000, minLevel: 5, landmark: true, desc: '+25% omzet Warung & seluruh bisnis kawasan!', gx0: 6.25, gy0: 0.15, gx1: 7.45, gy1: 1.35 },
    { id: 'plot_menara', name: 'Menara Raya', price: 140_000_000, minLevel: 6, landmark: true, desc: 'Gedung perkantoran elit (+Rp 18jt/bln pasif)!', gx0: 1.95, gy0: -2.95, gx1: 3.45, gy1: -1.65 }
  ];

  const STOCK_DEFS = {
    ENER: { sym: 'ENER', name: 'Energi Nusantara', base: 14_500, div: 0.022, vol: 0.09 },
    PROP: { sym: 'PROP', name: 'Properti Jaya', base: 26_000, div: 0.018, vol: 0.07 },
    BANK: { sym: 'BANK', name: 'Bank Rakyat Kos', base: 34_000, div: 0.025, vol: 0.05 },
    MART: { sym: 'MART', name: 'Minimart Kita', base: 19_000, div: 0.020, vol: 0.08 }
  };

  const LOAN_TIERS = {
    mikro: { id: 'mikro', label: 'Pinjaman Mikro', principal: 5_000_000, total: 5_600_000, monthly: 700_000, minLevel: 1 },
    ekspansi: { id: 'ekspansi', label: 'Kredit Ekspansi', principal: 15_000_000, total: 17_400_000, monthly: 1_450_000, minLevel: 2 },
    juragan: { id: 'juragan', label: 'Modal Juragan', principal: 35_000_000, total: 40_800_000, monthly: 2_550_000, minLevel: 4 }
  };

  const AD_CAMPAIGNS = {
    brosur: { id: 'brosur', label: 'Sebar Brosur Gang', cost: 50_000, count: 3, minTier: 0, desc: 'Calon hemat & mahasiswa sekitar kampus.' },
    sosmed: { id: 'sosmed', label: 'Iklan Sosmed Lokal', cost: 180_000, count: 4, minTier: 2, desc: 'Pekerja kantoran & olshop siap sewa menengah.' },
    aplikasi: { id: 'aplikasi', label: 'Promosi Aplikasi Kos', cost: 450_000, count: 4, minTier: 4, desc: 'Freelancer & eksekutif dengan anggaran besar!' }
  };

  const EVENTS = {
    ngopi: { id: 'ngopi', label: 'Ngopi & Rapat Kos', cost: 250_000, days: 3, rep: 4, sat: 8, desc: 'Hangatkan suasana antar penghuni.' },
    bbq: { id: 'bbq', label: 'Malam BBQ Taman', cost: 650_000, days: 3, rep: 8, sat: 14, desc: 'Pesta bakar-bakaran bersama anak kos.' },
    nobar: { id: 'nobar', label: 'Nobar Layar Tancap', cost: 450_000, days: 3, rep: 6, sat: 10, desc: 'Nonton bareng di halaman kos.' },
    kerja_bakti: { id: 'kerja_bakti', label: 'Kerja Bakti RT', cost: 150_000, days: 3, rep: 5, clean: 25, desc: 'Lingkungan bersih & disukai warga.' },
    wisuda: { id: 'wisuda', label: 'Musim Wisuda & Promo', cost: 900_000, days: 4, rep: 7, rentBoost: 0.15, desc: '+15% peluang pelamar & reputasi naik!' }
  };

  const THEMES = {
    mint: { id: 'mint', label: 'Melati Mint (Klasik)', wall: '#fffdf7', trim: '#4ade80', trimDark: '#22c55e', accent: '#f97316', cost: 0 },
    terracotta: { id: 'terracotta', label: 'Bata Hangat', wall: '#fff7ed', trim: '#fb923c', trimDark: '#ea580c', accent: '#b45309', cost: 500_000 },
    ocean: { id: 'ocean', label: 'Biru Tropis', wall: '#f8fafc', trim: '#38bdf8', trimDark: '#0284c7', accent: '#0f766e', cost: 750_000 },
    sultan: { id: 'sultan', label: 'Emas Eksklusif', wall: '#fefce8', trim: '#fbbf24', trimDark: '#d97706', accent: '#1e293b', cost: 1_500_000 }
  };

  const ARCHETYPES = {
    mahasiswa: { id: 'mahasiswa', job: 'Mahasiswa', minBudget: 1_200_000, maxBudget: 1_750_000, needs: ['kasur'], lateChance: 0.12, trait: 'Hemat', hidden: 'Kadang telat 2 hari' },
    kantoran: { id: 'kantoran', job: 'Karyawan Kantoran', minBudget: 1_800_000, maxBudget: 2_650_000, needs: ['kasur', 'lemari', 'ac'], lateChance: 0.03, trait: 'Rapi', hidden: 'Bayar selalu tepat waktu' },
    musisi: { id: 'musisi', job: 'Musisi Indie', minBudget: 1_450_000, maxBudget: 2_250_000, needs: ['kasur', 'wifi'], lateChance: 0.08, trait: 'Kreatif', hidden: 'Suka latihan gitar malam' },
    olshop: { id: 'olshop', job: 'Seller Online Shop', minBudget: 1_750_000, maxBudget: 2_500_000, needs: ['kasur', 'meja', 'wifi'], lateChance: 0.05, trait: 'Sibuk', hidden: 'Banyak kiriman paket' },
    freelancer: { id: 'freelancer', job: 'Freelancer Tech', minBudget: 2_100_000, maxBudget: 3_200_000, needs: ['kasur', 'meja', 'ac', 'wifi'], lateChance: 0.03, trait: 'Butuh WiFi', hidden: 'Komplain cepat jika WiFi lemot' },
    eksekutif: { id: 'eksekutif', job: 'Eksekutif Muda', minBudget: 2_800_000, maxBudget: 4_500_000, needs: ['kasur', 'lemari', 'ac', 'wifi', 'km_dalam'], lateChance: 0.02, trait: 'Sultan', hidden: 'Beri tip ekstra jika puas' }
  };

  const QUESTS = [
    { id: 'q_first_tenant', title: 'Penghuni Pertama', desc: 'Isi minimal 1 kamar dengan anak kos.', rewardCash: 1_000_000, rewardDia: 3, check: (s) => s.rooms.some((r) => r.status === 'occupied') },
    { id: 'q_full_3', title: 'Lantai Awal Ramai', desc: 'Isi 3 kamar secara bersamaan.', rewardCash: 2_000_000, rewardDia: 5, check: (s) => s.rooms.filter((r) => r.status === 'occupied').length >= 3 },
    { id: 'q_renov_1', title: 'Bebaskan Gudang', desc: 'Renovasi minimal 1 kamar gudang (104–106).', rewardCash: 1_500_000, rewardDia: 4, check: (s) => s.rooms.some((r) => ['104', '105', '106'].includes(r.id) && r.status !== 'gudang' && r.status !== 'renovating') },
    { id: 'q_warung', title: 'Juragan Warung', desc: 'Bangun Warung Kos di halaman.', rewardCash: 1_800_000, rewardDia: 4, check: (s) => s.warungLevel >= 1 },
    { id: 'q_gear_7', title: 'Kamar Lengkap 7 Slot', desc: 'Lengkapi 1 kamar dengan semua 7 slot perabot.', rewardCash: 2_500_000, rewardDia: 6, check: (s) => s.rooms.some((r) => SLOT_KEYS.every((k) => (r.slots[k] || 0) >= 1)) },
    { id: 'q_floor2', title: 'Naik Tingkat!', desc: 'Bangun Lantai 2 gedung kos.', rewardCash: 5_000_000, rewardDia: 10, check: (s) => s.builtFloors >= 2 },
    { id: 'q_plot1', title: 'Ekspansi Kawasan', desc: 'Beli 1 kavling/properti di sekitar kos.', rewardCash: 4_000_000, rewardDia: 8, check: (s) => s.plots.some((p) => p.owned) },
    { id: 'q_stock1', title: 'Investor Kos', desc: 'Miliki minimal 10 lot saham di Bursa.', rewardCash: 2_000_000, rewardDia: 5, check: (s) => Object.values(s.stocks).reduce((a, b) => a + b.shares, 0) >= 10 },
    { id: 'q_rep85', title: 'Kos Idaman', desc: 'Capai Reputasi 85 atau lebih.', rewardCash: 3_500_000, rewardDia: 8, check: (s) => s.reputation >= 85 },
    { id: 'q_floor4', title: 'Bos Properti 4 Lantai', desc: 'Bangun gedung hingga Lantai 4.', rewardCash: 12_000_000, rewardDia: 20, check: (s) => s.builtFloors >= 4 }
  ];

  const RIVALS = [
    { name: 'Kos Pak RT', baseAssets: 22_000_000, growth: 650_000 },
    { name: 'Wisma Cendana', baseAssets: 55_000_000, growth: 1_400_000 },
    { name: 'Paviliun Anggrek', baseAssets: 115_000_000, growth: 2_600_000 },
    { name: 'Apartemen Menteng', baseAssets: 240_000_000, growth: 4_800_000 }
  ];

  const FIRST_NAMES = ['Rizky', 'Siti', 'Andi', 'Putri', 'Dimas', 'Nadia', 'Bima', 'Laras', 'Fajar', 'Tania', 'Yoga', 'Dina', 'Kevin', 'Ayu', 'Gilang', 'Mega'];
  const LAST_NAMES = ['Pratama', 'Wulandari', 'Saputra', 'Lestari', 'Nugroho', 'Kusuma', 'Hidayat', 'Santoso', 'Permata', 'Wijaya'];
  const AVATAR_COLORS = ['#ef4444', '#10b981', '#f59e0b', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const safeInt = (v, fallback = 0) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : fallback);
  const randInt = (min, max, rng = Math.random) => Math.floor(rng() * (max - min + 1)) + min;
  const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];

  function formatRp(n) {
    const val = safeInt(n, 0);
    const sign = val < 0 ? '-' : '';
    return sign + 'Rp ' + Math.abs(val).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function formatShortRp(n) {
    const val = safeInt(n, 0);
    const sign = val < 0 ? '-' : '';
    const abs = Math.abs(val);
    if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
    if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')}jt`;
    if (abs >= 1_000) return `${sign}Rp ${Math.round(abs / 1_000)}rb`;
    return `${sign}Rp ${abs}`;
  }

  function xpNeeded(level) {
    return 100 + (level - 1) * 75;
  }

  function gainXp(state, amount) {
    state.xp += Math.max(0, safeInt(amount, 0));
    let leveled = false;
    while (state.xp >= xpNeeded(state.level)) {
      state.xp -= xpNeeded(state.level);
      state.level += 1;
      const bonus = 1_500_000 * state.level;
      state.cash += bonus;
      state.diamonds += 5;
      leveled = true;
      addLedger(state, 'income', `Bonus Naik Level ${state.level}`, bonus);
      addMessage(state, {
        kind: 'praise',
        title: `Naik ke Level ${state.level}!`,
        body: `Selamat! Anda mendapat bonus ${formatRp(bonus)} dan +5 Berlian (💎).`,
        resolved: true,
        daysLeft: 0,
        force: true
      });
    }
    return leveled;
  }

  function busyWorkers(state) {
    const renov = state.rooms.filter((r) => r.status === 'renovating').length;
    return renov + (state.buildingFloor ? 1 : 0);
  }

  function sharedBonusPct(state) {
    let pct = 0;
    for (const id of state.sharedFacilities) {
      if (SHARED_FACILITIES[id]) pct += SHARED_FACILITIES[id].rentPct;
    }
    if (state.activeEvent && EVENTS[state.activeEvent.id] && EVENTS[state.activeEvent.id].rentBoost) {
      pct += EVENTS[state.activeEvent.id].rentBoost;
    }
    return pct;
  }

  function roomScore(room) {
    return SLOT_KEYS.reduce((sum, k) => sum + (room.slots[k] || 0), 0);
  }

  function roomTier(room) {
    const pts = roomScore(room);
    if (pts === 0) return 'Kosongan';
    if (pts <= 3) return 'Ekonomi';
    if (pts <= 7) return 'Standar';
    if (pts <= 12) return 'Nyaman';
    if (pts <= 17) return 'Eksklusif';
    return 'VIP Sultan';
  }

  function fairRent(room, state = null) {
    if (!room) return BASE_RENT_F1;
    const spec = FLOOR_SPECS[room.floor] || FLOOR_SPECS[1];
    let total = spec.baseRent;
    for (const k of SLOT_KEYS) {
      const lv = room.slots[k] || 0;
      if (lv > 0 && FURNITURE_SLOTS[k]) total += FURNITURE_SLOTS[k].levels[lv].rent;
    }
    if (state) {
      total = Math.round((total * (1 + sharedBonusPct(state))) / 50_000) * 50_000;
    }
    return total;
  }

  function roomMonthlyBill(room) {
    if (!room || room.status === 'gudang' || room.status === 'renovating') return 0;
    const base = room.status === 'occupied' ? BASE_BILL_OCCUPIED : BASE_BILL_EMPTY;
    let extra = 0;
    if (room.status === 'occupied') {
      for (const k of SLOT_KEYS) {
        const lv = room.slots[k] || 0;
        if (lv > 0 && FURNITURE_SLOTS[k]) extra += FURNITURE_SLOTS[k].levels[lv].bill;
      }
    }
    return base + extra;
  }

  function makeRoom(floor, slot) {
    const id = `${floor}0${slot + 1}`;
    const isGudang = floor === 1 ? slot >= 3 : slot >= 4;
    const spec = FLOOR_SPECS[floor] || FLOOR_SPECS[1];
    return {
      id,
      floor,
      slot,
      status: isGudang ? 'gudang' : 'empty',
      renovDaysLeft: 0,
      cleanDaysLeft: 0,
      slots: { kasur: 0, lemari: 0, meja: 0, ac: 0, wifi: 0, km_dalam: 0, elektronik: 0 },
      rent: spec.baseRent,
      condition: 100,
      brokenFacility: null,
      tenant: null,
      mapCoins: 0
    };
  }

  function generateApplicant(state, minTier = 0, rng = Math.random) {
    const keys = Object.keys(ARCHETYPES);
    const pool = minTier >= 4 ? keys.slice(3) : minTier >= 2 ? keys.slice(1, 5) : state.level < 2 ? keys.slice(0, 4) : keys;
    const arch = ARCHETYPES[pick(pool, rng)];
    const levelScale = 1 + Math.min(0.45, (state.level - 1) * 0.06);
    const minB = Math.round(arch.minBudget * levelScale);
    const maxB = Math.round(arch.maxBudget * levelScale);
    const budget = Math.round(randInt(minB, maxB, rng) / 50_000) * 50_000;
    return {
      id: 'app_' + (state.nextId++),
      name: `${pick(FIRST_NAMES, rng)} ${pick(LAST_NAMES, rng)}`,
      job: arch.job,
      archetype: arch.id,
      budget,
      needs: [...arch.needs],
      trait: arch.trait,
      hiddenTrait: arch.hidden,
      checked: false,
      avatarColor: pick(AVATAR_COLORS, rng)
    };
  }

  function populateApplicants(state, count = 4, minTier = 0, rng = Math.random) {
    state.applicants = [];
    for (let i = 0; i < count; i++) state.applicants.push(generateApplicant(state, minTier, rng));
  }

  function addLedger(state, type, label, amount) {
    const amt = safeInt(amount, 0);
    if (amt === 0) return;
    state.ledger.unshift({
      id: 'tx_' + (state.nextId++),
      day: state.day,
      month: state.month,
      year: state.year,
      type,
      label,
      amount: amt
    });
    if (state.ledger.length > 50) state.ledger.length = 50;
  }

  function addMessage(state, msg) {
    const activeCount = state.messages.filter((m) => !m.resolved).length;
    if (activeCount >= 6 && !msg.force) return null;
    const item = {
      id: 'msg_' + (state.nextId++),
      day: state.day,
      month: state.month,
      roomId: msg.roomId || null,
      kind: msg.kind || 'info',
      title: msg.title,
      body: msg.body,
      daysLeft: msg.daysLeft || 3,
      resolved: Boolean(msg.resolved),
      choices: msg.choices || []
    };
    state.messages.unshift(item);
    if (state.messages.length > 30) state.messages.length = 30;
    return item;
  }

  function createInitialState(rng = Math.random) {
    const rooms = [];
    for (let s = 0; s < 6; s++) rooms.push(makeRoom(1, s));

    const warungStock = {};
    for (const k of Object.keys(WARUNG_ITEMS)) warungStock[k] = 0;

    const stocks = {};
    for (const def of Object.values(STOCK_DEFS)) {
      const hist = [];
      let p = def.base;
      for (let i = 0; i < 12; i++) {
        p = Math.max(3_000, Math.round(p * (0.96 + rng() * 0.08) / 100) * 100);
        hist.push(p);
      }
      stocks[def.sym] = { sym: def.sym, price: p, history: hist, shares: 0, avgCost: 0 };
    }

    const plots = DISTRICT_PLOTS.map((p) => ({
      id: p.id,
      owned: false,
      bizType: null,
      bizLevel: 0,
      mapCoins: 0
    }));

    const state = {
      version: 2,
      setupDone: false,
      title: 'Papi',
      ownerName: 'Budi',
      kosName: 'Kos Melati',
      theme: 'mint',
      unlockedThemes: ['mint'],
      cash: START_CASH,
      diamonds: START_DIAMONDS,
      level: 1,
      xp: 0,
      reputation: 65,
      cleanliness: 92,
      security: 85,
      day: 1,
      month: 1,
      year: 1,
      hour: 8,
      speed: 1,
      builtFloors: 1,
      buildingFloor: null,
      maxWorkers: 2,
      warungLevel: 0,
      warungAutoRestock: false,
      warungStock,
      warungCoins: 0,
      sharedFacilities: [],
      staff: [],
      plots,
      stocks,
      loan: null,
      activeEvent: null,
      eventCooldown: 0,
      claimedQuests: [],
      rooms,
      applicants: [],
      messages: [],
      ledger: [],
      nextId: 1,
      lastSavedMs: Date.now(),
      bankrupt: false,
      muted: false,
      xray: false
    };

    populateApplicants(state, 4, 0, rng);
    addMessage(state, {
      kind: 'info',
      title: 'Selamat Datang di Kos Melati!',
      body: 'Kamar 101–103 siap huni! Lengkapi perabot 7 slot agar sewa naik, renovasi gudang 104–106, dan buka Warung Kos untuk cuan harian.',
      resolved: true,
      daysLeft: 0,
      force: true
    });
    return state;
  }

  function getRoom(state, roomId) {
    return state.rooms.find((r) => r.id === roomId) || null;
  }

  function setSpeed(state, speed) {
    if (state.bankrupt) {
      state.speed = 0;
      return { ok: false, error: 'Kas bangkrut, ambil pinjaman atau pulihkan dulu.' };
    }
    state.speed = [0, 1, 2, 4].includes(speed) ? speed : 1;
    return { ok: true };
  }

  function completeSetup(state, { title, ownerName, kosName }) {
    state.title = title === 'Mami' ? 'Mami' : 'Papi';
    state.ownerName = String(ownerName || '').trim().slice(0, 22) || 'Budi';
    state.kosName = String(kosName || '').trim().slice(0, 26) || 'Kos Melati';
    state.setupDone = true;
    return { ok: true };
  }

  function setRoomRent(state, roomId, amount) {
    const room = getRoom(state, roomId);
    if (!room) return { ok: false, error: 'Kamar tidak ditemukan.' };
    if (room.status === 'gudang' || room.status === 'renovating') {
      return { ok: false, error: 'Kamar masih gudang atau renovasi.' };
    }
    const fair = fairRent(room, state);
    const maxAllowed = Math.round((fair * 1.35) / 50_000) * 50_000;
    const raw = safeInt(amount, room.rent);
    room.rent = clamp(Math.round(raw / 50_000) * 50_000, 400_000, maxAllowed);
    return { ok: true, rent: room.rent };
  }

  function setRoomRentPolicy(state, roomId, pct) {
    const room = getRoom(state, roomId);
    if (!room) return { ok: false, error: 'Kamar tidak ditemukan.' };
    const allowedPct = [85, 100, 115, 130].includes(pct) ? pct : 100;
    const target = Math.round((fairRent(room, state) * (allowedPct / 100)) / 50_000) * 50_000;
    return setRoomRent(state, roomId, target);
  }

  function renovateRoom(state, roomId) {
    const room = getRoom(state, roomId);
    if (!room) return { ok: false, error: 'Kamar tidak ditemukan.' };
    if (room.status !== 'gudang') return { ok: false, error: 'Kamar bukan gudang.' };
    if (busyWorkers(state) >= state.maxWorkers) return { ok: false, error: 'Semua tukang sedang sibuk!' };
    if (state.cash < RENOV_COST) return { ok: false, error: 'Kas tidak cukup untuk renovasi.' };
    state.cash -= RENOV_COST;
    room.status = 'renovating';
    room.renovDaysLeft = RENOV_DAYS;
    addLedger(state, 'expense', `Renovasi Gudang ${room.id}`, -RENOV_COST);
    return { ok: true };
  }

  function upgradeSlot(state, roomId, slotId) {
    const room = getRoom(state, roomId);
    const def = FURNITURE_SLOTS[slotId];
    if (!room || !def) return { ok: false, error: 'Kamar atau slot perabot tidak valid.' };
    if (room.status === 'gudang' || room.status === 'renovating') {
      return { ok: false, error: 'Renovasi kamar dulu sebelum pasang perabot.' };
    }
    const curLv = room.slots[slotId] || 0;
    if (curLv >= 3) return { ok: false, error: `${def.label} sudah level maksimal.` };
    const nextSpec = def.levels[curLv + 1];
    if (state.cash < nextSpec.cost) return { ok: false, error: 'Kas tidak cukup.' };

    state.cash -= nextSpec.cost;
    room.slots[slotId] = curLv + 1;
    room.rent = fairRent(room, state);
    if (room.tenant) room.tenant.satisfaction = clamp(room.tenant.satisfaction + 9, 0, 100);
    gainXp(state, 15);
    addLedger(state, 'expense', `Pasang ${nextSpec.name} (${room.id})`, -nextSpec.cost);
    return { ok: true, level: room.slots[slotId] };
  }

  function equipAllBase(state, roomId) {
    const room = getRoom(state, roomId);
    if (!room) return { ok: false, error: 'Kamar tidak ditemukan.' };
    if (room.status === 'gudang' || room.status === 'renovating') {
      return { ok: false, error: 'Kamar belum siap dipasang perabot.' };
    }
    let totalCost = 0;
    const toInstall = [];
    for (const k of SLOT_KEYS) {
      if ((room.slots[k] || 0) === 0) {
        totalCost += FURNITURE_SLOTS[k].levels[1].cost;
        toInstall.push(k);
      }
    }
    if (toInstall.length === 0) return { ok: false, error: 'Semua 7 slot dasar sudah terpasang.' };
    if (state.cash < totalCost) return { ok: false, error: `Butuh ${formatRp(totalCost)} untuk lengkapi semua.` };

    state.cash -= totalCost;
    for (const k of toInstall) room.slots[k] = 1;
    room.rent = fairRent(room, state);
    if (room.tenant) room.tenant.satisfaction = clamp(room.tenant.satisfaction + 18, 0, 100);
    gainXp(state, 15 * toInstall.length);
    addLedger(state, 'expense', `Paket 7 Perabot Dasar (${room.id})`, -totalCost);
    return { ok: true, count: toInstall.length, totalCost };
  }

  function repairCost(room) {
    if (!room) return 0;
    const dmg = Math.max(0, 100 - room.condition);
    const base = room.brokenFacility ? 220_000 : 0;
    return Math.round((base + dmg * 6_000) / 10_000) * 10_000;
  }

  function repairRoom(state, roomId) {
    const room = getRoom(state, roomId);
    if (!room) return { ok: false, error: 'Kamar tidak ditemukan.' };
    if (room.condition >= 95 && !room.brokenFacility) {
      return { ok: false, error: 'Kondisi kamar masih prima.' };
    }
    const cost = repairCost(room);
    if (state.cash < cost) return { ok: false, error: 'Kas tidak cukup.' };
    state.cash -= cost;
    room.condition = 100;
    room.brokenFacility = null;
    if (room.tenant) room.tenant.satisfaction = clamp(room.tenant.satisfaction + 12, 0, 100);
    gainXp(state, 10);
    addLedger(state, 'expense', `Perbaikan Kamar ${room.id}`, -cost);
    return { ok: true, cost };
  }

  function checkApplicant(state, applicantId) {
    const app = state.applicants.find((a) => a.id === applicantId);
    if (!app) return { ok: false, error: 'Calon tidak ditemukan.' };
    if (app.checked) return { ok: false, error: 'Sudah diperiksa.' };
    if (state.cash < CHECK_COST) return { ok: false, error: 'Kas tidak cukup (Rp 200rb).' };
    state.cash -= CHECK_COST;
    app.checked = true;
    addLedger(state, 'expense', `Cek Latar ${app.name}`, -CHECK_COST);
    return { ok: true };
  }

  function assignTenant(state, applicantId, roomId) {
    const room = getRoom(state, roomId);
    const appIdx = state.applicants.findIndex((a) => a.id === applicantId);
    if (!room) return { ok: false, error: 'Kamar tidak ditemukan.' };
    if (appIdx === -1) return { ok: false, error: 'Calon penghuni tidak tersedia.' };
    if (room.status !== 'empty') return { ok: false, error: 'Kamar tidak kosong.' };
    if (room.cleanDaysLeft > 0) return { ok: false, error: 'Kamar sedang dibersihkan 1 hari.' };

    const app = state.applicants[appIdx];
    if (room.rent > app.budget) {
      return { ok: false, error: `Sewa ${formatRp(room.rent)} melebihi anggaran (${formatRp(app.budget)}).` };
    }

    const daysLeft = clamp(DAYS_PER_MONTH - state.day + 1, 1, DAYS_PER_MONTH);
    const proRata = Math.round((room.rent * daysLeft) / DAYS_PER_MONTH);
    const missingNeeds = app.needs.filter((n) => (room.slots[n] || 0) === 0).length;
    const startSat = clamp(86 - missingNeeds * 14, 35, 96);

    room.status = 'occupied';
    room.tenant = {
      id: app.id,
      name: app.name,
      job: app.job,
      archetype: app.archetype,
      budget: app.budget,
      needs: [...app.needs],
      satisfaction: startSat,
      arrears: 0,
      lateDays: 0,
      prepaidDays: daysLeft,
      initialPrepaidDays: daysLeft,
      prepaidAmount: proRata,
      daysStayed: 0,
      avatarColor: app.avatarColor
    };
    state.applicants.splice(appIdx, 1);
    state.cash += proRata;
    gainXp(state, 20);
    addLedger(state, 'income', `Sewa Awal ${room.id} (${app.name})`, proRata);
    return { ok: true, proRata };
  }

  function evictTenant(state, roomId) {
    const room = getRoom(state, roomId);
    if (!room || room.status !== 'occupied' || !room.tenant) {
      return { ok: false, error: 'Tidak ada penghuni di kamar ini.' };
    }
    const t = room.tenant;
    let refund = 0;
    if (t.arrears === 0 && t.prepaidDays > 0 && t.initialPrepaidDays > 0) {
      refund = Math.round((t.prepaidAmount * t.prepaidDays) / t.initialPrepaidDays);
      state.cash -= refund;
      state.reputation = clamp(state.reputation - 10, 0, 100);
      addLedger(state, 'expense', `Refund Usir ${room.id} (${t.name})`, -refund);
    } else if (t.arrears === 0) {
      state.reputation = clamp(state.reputation - 8, 0, 100);
    }
    room.status = 'empty';
    room.tenant = null;
    room.cleanDaysLeft = 1;
    return { ok: true, refund };
  }

  function collectArrears(state, roomId) {
    const room = getRoom(state, roomId);
    if (!room || !room.tenant || room.tenant.arrears <= 0) {
      return { ok: false, error: 'Tidak ada tunggakan.' };
    }
    const t = room.tenant;
    const paid = t.arrears;
    state.cash += paid;
    t.arrears = 0;
    t.lateDays = 0;
    t.prepaidDays = Math.max(t.prepaidDays, DAYS_PER_MONTH - state.day + 1);
    t.initialPrepaidDays = DAYS_PER_MONTH;
    t.prepaidAmount = room.rent;
    t.satisfaction = clamp(t.satisfaction - 4, 0, 100);
    addLedger(state, 'income', `Pelunasan ${room.id} (${t.name})`, paid);
    return { ok: true, paid };
  }

  function startBuildNextFloor(state) {
    if (state.builtFloors >= 8) return { ok: false, error: 'Bangunan sudah maksimal 8 lantai!' };
    if (state.buildingFloor) return { ok: false, error: 'Sedang membangun lantai lain.' };
    if (busyWorkers(state) >= state.maxWorkers) return { ok: false, error: 'Semua tukang sedang sibuk!' };
    const nextFloor = state.builtFloors + 1;
    const spec = FLOOR_SPECS[nextFloor];
    if (state.level < spec.minLevel) return { ok: false, error: `Butuh Level ${spec.minLevel} untuk Lantai ${nextFloor}.` };
    if (state.cash < spec.cost) return { ok: false, error: 'Kas tidak cukup.' };

    state.cash -= spec.cost;
    state.buildingFloor = { floor: nextFloor, daysLeft: spec.days, totalDays: spec.days };
    addLedger(state, 'expense', `Proyek Lantai ${nextFloor}`, -spec.cost);
    return { ok: true, floor: nextFloor };
  }

  function buySharedFacility(state, facId) {
    const fac = SHARED_FACILITIES[facId];
    if (!fac) return { ok: false, error: 'Fasilitas tidak valid.' };
    if (state.sharedFacilities.includes(facId)) return { ok: false, error: 'Sudah dibangun.' };
    if (fac.minFloors && state.builtFloors < fac.minFloors) return { ok: false, error: `Butuh minimal ${fac.minFloors} lantai.` };
    if (state.cash < fac.cost) return { ok: false, error: 'Kas tidak cukup.' };

    state.cash -= fac.cost;
    state.sharedFacilities.push(facId);
    if (facId === 'taman') state.reputation = clamp(state.reputation + 5, 0, 100);
    if (facId === 'cctv') state.security = clamp(state.security + 15, 0, 100);
    gainXp(state, 35);
    addLedger(state, 'expense', `Bangun ${fac.label}`, -fac.cost);
    return { ok: true };
  }

  function toggleStaff(state, roleId) {
    const role = STAFF_ROLES[roleId];
    if (!role) return { ok: false, error: 'Pegawai tidak valid.' };
    const idx = state.staff.indexOf(roleId);
    if (idx !== -1) {
      state.staff.splice(idx, 1);
      return { ok: true, hired: false };
    }
    state.staff.push(roleId);
    return { ok: true, hired: true };
  }

  function maintainKos(state, kind) {
    if (kind === 'rawat') {
      if (state.cash < 250_000) return { ok: false, error: 'Kas tidak cukup (Rp 250rb).' };
      state.cash -= 250_000;
      state.cleanliness = clamp(state.cleanliness + 25, 0, 100);
      addLedger(state, 'expense', 'Perawatan Kebersihan Kos', -250_000);
      return { ok: true };
    }
    if (kind === 'bakti') {
      if (state.cash < 150_000) return { ok: false, error: 'Kas tidak cukup (Rp 150rb).' };
      state.cash -= 150_000;
      state.cleanliness = clamp(state.cleanliness + 15, 0, 100);
      state.security = clamp(state.security + 15, 0, 100);
      state.reputation = clamp(state.reputation + 2, 0, 100);
      addLedger(state, 'expense', 'Kerja Bakti Keamanan & Kebersihan', -150_000);
      return { ok: true };
    }
    return { ok: false, error: 'Tindakan tidak dikenal.' };
  }

  function upgradeWarung(state) {
    if (state.warungLevel >= 3) return { ok: false, error: 'Warung sudah level Hypermart maksimal.' };
    const cur = WARUNG_LEVELS[state.warungLevel];
    const next = WARUNG_LEVELS[state.warungLevel + 1];
    if (state.level < next.minLevel) return { ok: false, error: `Butuh Level ${next.minLevel} untuk ${next.label}.` };
    if (state.cash < cur.upgradeCost) return { ok: false, error: 'Kas tidak cukup.' };

    state.cash -= cur.upgradeCost;
    state.warungLevel += 1;
    // Starter stock gift on first build
    if (state.warungLevel === 1) {
      for (const k of Object.keys(WARUNG_ITEMS)) state.warungStock[k] = 8;
    }
    gainXp(state, 40);
    addLedger(state, 'expense', `Bangun ${next.label}`, -cur.upgradeCost);
    return { ok: true, level: state.warungLevel };
  }

  function buyWarungStock(state, itemId, qty) {
    if (state.warungLevel <= 0) return { ok: false, error: 'Bangun Warung dulu.' };
    const item = WARUNG_ITEMS[itemId];
    const n = safeInt(qty, 0);
    if (!item || n <= 0) return { ok: false, error: 'Jumlah stok tidak valid.' };
    const cur = state.warungStock[itemId] || 0;
    const cap = item.maxStock * state.warungLevel;
    const addQty = Math.min(n, cap - cur);
    if (addQty <= 0) return { ok: false, error: 'Rak sudah penuh.' };
    const cost = addQty * item.buyPrice;
    if (state.cash < cost) return { ok: false, error: 'Kas tidak cukup.' };

    state.cash -= cost;
    state.warungStock[itemId] = cur + addQty;
    addLedger(state, 'expense', `Kulakan ${item.label} ×${addQty}`, -cost);
    return { ok: true, added: addQty, cost };
  }

  function restockAllWarung(state) {
    if (state.warungLevel <= 0) return { ok: false, error: 'Bangun Warung dulu.' };
    let totalCost = 0;
    const plan = [];
    for (const item of Object.values(WARUNG_ITEMS)) {
      const cap = item.maxStock * state.warungLevel;
      const cur = state.warungStock[item.id] || 0;
      const need = Math.max(0, cap - cur);
      if (need > 0) {
        totalCost += need * item.buyPrice;
        plan.push({ id: item.id, need });
      }
    }
    if (plan.length === 0) return { ok: false, error: 'Semua stok warung sudah penuh.' };
    if (state.cash < totalCost) return { ok: false, error: `Butuh ${formatRp(totalCost)} untuk isi penuh.` };
    state.cash -= totalCost;
    for (const p of plan) state.warungStock[p.id] += p.need;
    addLedger(state, 'expense', 'Kulakan Penuh Warung Kos', -totalCost);
    return { ok: true, totalCost };
  }

  function buyPlot(state, plotId) {
    const def = DISTRICT_PLOTS.find((d) => d.id === plotId);
    const p = state.plots.find((x) => x.id === plotId);
    if (!def || !p) return { ok: false, error: 'Kavling tidak ditemukan.' };
    if (p.owned) return { ok: false, error: 'Kavling sudah Anda miliki.' };
    if (state.level < def.minLevel) return { ok: false, error: `Butuh Level ${def.minLevel} untuk membeli ${def.name}.` };
    if (state.cash < def.price) return { ok: false, error: 'Kas tidak cukup.' };

    state.cash -= def.price;
    p.owned = true;
    if (def.landmark) p.bizLevel = 1;
    gainXp(state, 60);
    addLedger(state, 'expense', `Beli ${def.name}`, -def.price);
    return { ok: true };
  }

  function buildPlotBusiness(state, plotId, bizType) {
    const def = DISTRICT_PLOTS.find((d) => d.id === plotId);
    const p = state.plots.find((x) => x.id === plotId);
    const biz = BIZ_TYPES[bizType];
    if (!def || !p || !biz) return { ok: false, error: 'Properti atau jenis usaha tidak valid.' };
    if (!p.owned) return { ok: false, error: 'Beli kavling terlebih dahulu.' };
    if (def.landmark) return { ok: false, error: 'Landmark tidak bisa diubah jenis usahanya.' };
    if (p.bizType) return { ok: false, error: 'Kavling sudah memiliki bangunan usaha.' };
    if (state.cash < biz.cost) return { ok: false, error: 'Kas tidak cukup.' };

    state.cash -= biz.cost;
    p.bizType = bizType;
    p.bizLevel = 1;
    gainXp(state, 50);
    addLedger(state, 'expense', `Bangun ${biz.label} di ${def.name}`, -biz.cost);
    return { ok: true };
  }

  function upgradePlotBusiness(state, plotId) {
    const p = state.plots.find((x) => x.id === plotId);
    if (!p || !p.owned || !p.bizType) return { ok: false, error: 'Belum ada usaha di kavling ini.' };
    if (p.bizLevel >= 3) return { ok: false, error: 'Sudah level maksimal (Lv 3).' };
    const biz = BIZ_TYPES[p.bizType];
    const cost = Math.round(biz.cost * 0.75 * p.bizLevel);
    if (state.cash < cost) return { ok: false, error: 'Kas tidak cukup.' };

    state.cash -= cost;
    p.bizLevel += 1;
    gainXp(state, 40);
    addLedger(state, 'expense', `Upgrade ${biz.label} Lv.${p.bizLevel}`, -cost);
    return { ok: true, level: p.bizLevel };
  }

  function buyStock(state, sym, qty) {
    const st = state.stocks[sym];
    const n = safeInt(qty, 0);
    if (!st || n <= 0) return { ok: false, error: 'Jumlah lot tidak valid.' };
    const cost = st.price * n;
    if (state.cash < cost) return { ok: false, error: 'Kas tidak cukup.' };
    const prevVal = st.shares * st.avgCost;
    state.cash -= cost;
    st.shares += n;
    st.avgCost = Math.round((prevVal + cost) / st.shares);
    addLedger(state, 'expense', `Beli Saham ${sym} ×${n}`, -cost);
    return { ok: true, cost };
  }

  function sellStock(state, sym, qty) {
    const st = state.stocks[sym];
    const n = safeInt(qty, 0);
    if (!st || n <= 0) return { ok: false, error: 'Jumlah jual tidak valid.' };
    if (st.shares < n) return { ok: false, error: 'Kepemilikan saham tidak cukup.' };
    const revenue = st.price * n;
    state.cash += revenue;
    st.shares -= n;
    if (st.shares === 0) st.avgCost = 0;
    addLedger(state, 'income', `Jual Saham ${sym} ×${n}`, revenue);
    return { ok: true, revenue };
  }

  function runAdCampaign(state, adId, rng = Math.random) {
    const ad = AD_CAMPAIGNS[adId];
    if (!ad) return { ok: false, error: 'Jenis iklan tidak valid.' };
    if (state.cash < ad.cost) return { ok: false, error: 'Kas tidak cukup.' };
    state.cash -= ad.cost;
    populateApplicants(state, ad.count, ad.minTier, rng);
    addLedger(state, 'expense', ad.label, -ad.cost);
    return { ok: true };
  }

  function takeLoan(state, tierId) {
    const tier = LOAN_TIERS[tierId];
    if (!tier) return { ok: false, error: 'Paket pinjaman tidak valid.' };
    if (state.loan) return { ok: false, error: 'Lunasi pinjaman aktif terlebih dahulu.' };
    if (state.level < tier.minLevel) return { ok: false, error: `Butuh Level ${tier.minLevel}.` };
    state.cash += tier.principal;
    state.loan = { tierId: tier.id, label: tier.label, principal: tier.principal, remaining: tier.total, monthlyPay: tier.monthly };
    state.bankrupt = false;
    addLedger(state, 'income', tier.label, tier.principal);
    return { ok: true };
  }

  function payoffLoan(state) {
    if (!state.loan) return { ok: false, error: 'Tidak ada pinjaman aktif.' };
    if (state.cash < state.loan.remaining) return { ok: false, error: 'Kas tidak cukup untuk pelunasan.' };
    const pay = state.loan.remaining;
    state.cash -= pay;
    state.loan = null;
    addLedger(state, 'expense', 'Pelunasan Pinjaman', -pay);
    return { ok: true, pay };
  }

  function claimQuest(state, questId) {
    const q = QUESTS.find((x) => x.id === questId);
    if (!q) return { ok: false, error: 'Misi tidak ditemukan.' };
    if (state.claimedQuests.includes(questId)) return { ok: false, error: 'Hadiah sudah diklaim.' };
    if (!q.check(state)) return { ok: false, error: 'Syarat misi belum terpenuhi.' };
    state.claimedQuests.push(questId);
    state.cash += q.rewardCash;
    state.diamonds += q.rewardDia;
    gainXp(state, 35);
    addLedger(state, 'income', `Misi: ${q.title}`, q.rewardCash);
    return { ok: true };
  }

  function spendDiamonds(state, actionId) {
    const costs = { clean_all: 3, finish_build: 5, add_worker: 15, boost_rep: 10, cash_inject: 4 };
    const cost = costs[actionId];
    if (!cost) return { ok: false, error: 'Item toko berlian tidak valid.' };
    if (state.diamonds < cost) return { ok: false, error: 'Berlian (💎) tidak cukup.' };

    if (actionId === 'add_worker') {
      if (state.maxWorkers >= 4) return { ok: false, error: 'Tukang sudah maksimal (4/4).' };
      state.diamonds -= cost;
      state.maxWorkers += 1;
      return { ok: true, msg: 'Slot Tukang bertambah +1!' };
    }
    if (actionId === 'finish_build') {
      let did = false;
      for (const r of state.rooms) {
        if (r.status === 'renovating') { r.renovDaysLeft = 0; r.status = 'empty'; did = true; }
      }
      if (state.buildingFloor) {
        finishFloorBuild(state);
        did = true;
      }
      if (!did) return { ok: false, error: 'Tidak ada proyek bangunan yang berjalan.' };
      state.diamonds -= cost;
      return { ok: true, msg: 'Semua proyek bangunan langsung selesai!' };
    }
    if (actionId === 'clean_all') {
      state.diamonds -= cost;
      state.cleanliness = 100;
      for (const r of state.rooms) {
        if (r.status !== 'gudang' && r.status !== 'renovating') {
          r.condition = 100;
          r.brokenFacility = null;
          r.cleanDaysLeft = 0;
        }
      }
      return { ok: true, msg: 'Semua kamar bersih & kondisi 100%!' };
    }
    if (actionId === 'boost_rep') {
      state.diamonds -= cost;
      state.reputation = clamp(state.reputation + 10, 0, 100);
      return { ok: true, msg: 'Reputasi kos naik +10!' };
    }
    if (actionId === 'cash_inject') {
      state.diamonds -= cost;
      state.cash += 5_000_000;
      addLedger(state, 'income', 'Tukar Berlian ke Kas', 5_000_000);
      return { ok: true, msg: '+Rp 5.000.000 masuk kas!' };
    }
    return { ok: false, error: 'Gagal.' };
  }

  function startCommunityEvent(state, eventId) {
    const ev = EVENTS[eventId];
    if (!ev) return { ok: false, error: 'Acara tidak ditemukan.' };
    if (state.activeEvent) return { ok: false, error: 'Masih ada acara kawasan yang berlangsung.' };
    if (state.eventCooldown > 0) return { ok: false, error: `Tunggu ${state.eventCooldown} hari lagi sebelum acara baru.` };
    if (state.cash < ev.cost) return { ok: false, error: 'Kas tidak cukup.' };

    state.cash -= ev.cost;
    state.activeEvent = { id: ev.id, label: ev.label, daysLeft: ev.days };
    state.eventCooldown = 8;
    state.reputation = clamp(state.reputation + ev.rep, 0, 100);
    if (ev.clean) state.cleanliness = clamp(state.cleanliness + ev.clean, 0, 100);
    if (ev.sat) {
      for (const r of state.rooms) {
        if (r.tenant) r.tenant.satisfaction = clamp(r.tenant.satisfaction + ev.sat, 0, 100);
      }
    }
    gainXp(state, 25);
    addLedger(state, 'expense', `Acara: ${ev.label}`, -ev.cost);
    return { ok: true };
  }

  function setTheme(state, themeId) {
    const t = THEMES[themeId];
    if (!t) return { ok: false, error: 'Tema tidak ditemukan.' };
    if (state.unlockedThemes.includes(themeId)) {
      state.theme = themeId;
      return { ok: true };
    }
    if (state.cash < t.cost) return { ok: false, error: 'Kas tidak cukup.' };
    state.cash -= t.cost;
    state.unlockedThemes.push(themeId);
    state.theme = themeId;
    addLedger(state, 'expense', `Tema Cat: ${t.label}`, -t.cost);
    return { ok: true };
  }

  function collectMapCoins(state, kind, id) {
    if (kind === 'warung') {
      if (state.warungCoins <= 0) return { ok: false, amount: 0 };
      const amt = state.warungCoins;
      state.warungCoins = 0;
      state.cash += amt;
      addLedger(state, 'income', 'Kutip Laci Warung Kos', amt);
      return { ok: true, amount: amt };
    }
    if (kind === 'room') {
      const r = getRoom(state, id);
      if (!r || r.mapCoins <= 0) return { ok: false, amount: 0 };
      const amt = r.mapCoins;
      r.mapCoins = 0;
      state.cash += amt;
      addLedger(state, 'income', `Tip Penghuni ${r.id}`, amt);
      return { ok: true, amount: amt };
    }
    if (kind === 'plot') {
      const p = state.plots.find((x) => x.id === id);
      if (!p || p.mapCoins <= 0) return { ok: false, amount: 0 };
      const amt = p.mapCoins;
      p.mapCoins = 0;
      state.cash += amt;
      addLedger(state, 'income', 'Setoran Usaha Kawasan', amt);
      return { ok: true, amount: amt };
    }
    return { ok: false, amount: 0 };
  }

  function resolveMessage(state, messageId, choiceId) {
    const msg = state.messages.find((m) => m.id === messageId);
    if (!msg) return { ok: false, error: 'Pesan tidak ditemukan.' };
    if (msg.resolved) return { ok: false, error: 'Pesan sudah diselesaikan.' };
    const choice = msg.choices.find((c) => c.id === choiceId);
    if (!choice) return { ok: false, error: 'Pilihan tidak valid.' };
    if (choice.cost > 0 && state.cash < choice.cost) return { ok: false, error: 'Kas tidak cukup.' };

    msg.resolved = true;
    if (choice.cost > 0) {
      state.cash -= choice.cost;
      addLedger(state, 'expense', choice.ledgerLabel || msg.title, -choice.cost);
    }
    if (msg.roomId) {
      const room = getRoom(state, msg.roomId);
      if (room && room.tenant) {
        room.tenant.satisfaction = clamp(room.tenant.satisfaction + (choice.sat || 0), 0, 100);
        if (choice.repair) {
          room.condition = 100;
          room.brokenFacility = null;
        }
      }
    }
    if (choice.rep) state.reputation = clamp(state.reputation + choice.rep, 0, 100);
    gainXp(state, 10);
    return { ok: true };
  }

  function totalAssets(state) {
    let val = state.cash;
    for (const r of state.rooms) {
      if (r.status !== 'gudang') val += 3_500_000;
      for (const k of SLOT_KEYS) {
        const lv = r.slots[k] || 0;
        for (let i = 1; i <= lv; i++) val += Math.round(FURNITURE_SLOTS[k].levels[i].cost * 0.7);
      }
    }
    for (let f = 2; f <= state.builtFloors; f++) val += Math.round(FLOOR_SPECS[f].cost * 0.85);
    for (const fac of state.sharedFacilities) val += SHARED_FACILITIES[fac] ? SHARED_FACILITIES[fac].cost : 0;
    if (state.warungLevel >= 1) val += WARUNG_LEVELS[0].upgradeCost;
    if (state.warungLevel >= 2) val += WARUNG_LEVELS[1].upgradeCost;
    if (state.warungLevel >= 3) val += WARUNG_LEVELS[2].upgradeCost;
    for (const p of state.plots) {
      if (p.owned) {
        const def = DISTRICT_PLOTS.find((d) => d.id === p.id);
        val += def ? def.price : 0;
        if (p.bizType && BIZ_TYPES[p.bizType]) val += BIZ_TYPES[p.bizType].cost * p.bizLevel;
      }
    }
    for (const st of Object.values(state.stocks)) val += st.shares * st.price;
    return Math.round(val);
  }

  function monthlyProjection(state) {
    let rentIncome = 0;
    let bills = 0;
    for (const r of state.rooms) {
      if (r.status === 'occupied') rentIncome += r.rent;
      bills += roomMonthlyBill(r);
    }
    for (const id of state.sharedFacilities) {
      if (SHARED_FACILITIES[id]) bills += SHARED_FACILITIES[id].bill;
    }
    for (const sId of state.staff) {
      if (STAFF_ROLES[sId]) bills += STAFF_ROLES[sId].salary;
    }
    bills += WARUNG_LEVELS[state.warungLevel].monthlyBill;

    const bridgeMult = state.plots.find((p) => p.id === 'plot_jembatan' && p.owned) ? 1.25 : 1;
    let bizNet = 0;
    for (const p of state.plots) {
      if (!p.owned) continue;
      if (p.id === 'plot_menara') rentIncome += 18_000_000;
      if (p.bizType && BIZ_TYPES[p.bizType]) {
        const b = BIZ_TYPES[p.bizType];
        bizNet += Math.round(b.dailyBase * p.bizLevel * bridgeMult * DAYS_PER_MONTH);
        bills += b.bill * p.bizLevel;
      }
    }
    if (state.loan) bills += Math.min(state.loan.remaining, state.loan.monthlyPay);
    const estWarung = state.warungLevel > 0 ? Math.round(140_000 * state.warungLevel * bridgeMult * DAYS_PER_MONTH) : 0;
    return {
      rentIncome,
      bizIncome: bizNet + estWarung,
      bills,
      netMonthly: rentIncome + bizNet + estWarung - bills
    };
  }

  function finishFloorBuild(state) {
    if (!state.buildingFloor) return;
    const f = state.buildingFloor.floor;
    state.buildingFloor = null;
    state.builtFloors = Math.max(state.builtFloors, f);
    for (let s = 0; s < 6; s++) state.rooms.push(makeRoom(f, s));
    state.reputation = clamp(state.reputation + 8, 0, 100);
    gainXp(state, 80);
    addMessage(state, {
      kind: 'praise',
      title: `Lantai ${f} Resmi Selesai!`,
      body: `6 kamar baru (${f}01–${f}06) siap dikelola di Lantai ${f}!`,
      resolved: true,
      daysLeft: 0,
      force: true
    });
  }

  function maybeSpawnDrama(state, rng) {
    const occupied = state.rooms.filter((r) => r.status === 'occupied' && r.tenant);
    if (occupied.length === 0 || rng() > 0.30) return;
    const room = pick(occupied, rng);
    const t = room.tenant;
    if (state.messages.some((m) => !m.resolved && m.roomId === room.id)) return;

    const roll = rng();
    if (roll < 0.4 && !room.brokenFacility) {
      const fac = (room.slots.ac || 0) >= 2 && rng() < 0.5 ? 'AC Bocor' : 'Keran Kamar Mandi Macet';
      room.brokenFacility = fac;
      room.condition = clamp(room.condition - 20, 20, 100);
      addMessage(state, {
        roomId: room.id,
        kind: 'complaint',
        title: `${fac} di Kamar ${room.id}`,
        body: `${t.name} lapor ${fac.toLowerCase()} perlu segera dibetulkan.`,
        daysLeft: 3,
        choices: [
          { id: 'fix', label: 'Panggil Tukang (Rp 200rb)', cost: 200_000, sat: 14, rep: 2, repair: true, ledgerLabel: `Tukang ${room.id}` },
          { id: 'delay', label: 'Minta Sabar Besok', cost: 0, sat: -10, rep: -2 }
        ]
      });
    } else if (t.archetype === 'musisi' && roll < 0.72) {
      addMessage(state, {
        roomId: room.id,
        kind: 'drama',
        title: `Suara Gitar Malam (${room.id})`,
        body: `Tetangga sebelah komplain ${t.name} latihan musik terlalu malam.`,
        daysLeft: 2,
        choices: [
          { id: 'warn', label: 'Tegur Halus (Tenang 14 hr)', cost: 0, sat: -5, rep: 3 },
          { id: 'soundproof', label: 'Pasang Peredam (Rp 180rb)', cost: 180_000, sat: 12, rep: 5, ledgerLabel: `Peredam ${room.id}` },
          { id: 'ignore', label: 'Biarkan Saja', cost: 0, sat: 2, rep: -6 }
        ]
      });
    } else if (!state.staff.includes('satpam') && !state.sharedFacilities.includes('cctv') && roll > 0.86) {
      addMessage(state, {
        roomId: room.id,
        kind: 'drama',
        title: 'Pungli / Preman Gang!',
        body: 'Oknum gang minta uang keamanan liar. Sewa Satpam atau pasang CCTV agar aman.',
        daysLeft: 2,
        choices: [
          { id: 'pay', label: 'Beri Uang Rokok (Rp 150rb)', cost: 150_000, sat: 0, rep: -2, ledgerLabel: 'Keamanan Gang' },
          { id: 'refuse', label: 'Tolak Tegas', cost: 0, sat: -4, rep: 3 }
        ]
      });
    } else if (t.satisfaction >= 85 && roll >= 0.72) {
      room.mapCoins = Math.min(300_000, room.mapCoins + 75_000);
      addMessage(state, {
        roomId: room.id,
        kind: 'praise',
        title: `Review Bintang 5 (${room.id})`,
        body: `${t.name} memuji kenyamanan kos dan menitipkan tip di kamar!`,
        daysLeft: 2,
        choices: [{ id: 'thanks', label: 'Terima Kasih!', cost: 0, sat: 4, rep: 4 }]
      });
    }
  }

  function runMonthlyBilling(state, rng) {
    let totalRent = 0;
    let totalBills = 0;
    const hasAdmin = state.staff.includes('admin');

    for (const r of state.rooms) {
      totalBills += roomMonthlyBill(r);
      if (r.status === 'occupied' && r.tenant) {
        const t = r.tenant;
        const arch = ARCHETYPES[t.archetype] || ARCHETYPES.mahasiswa;
        const lateProb = (arch.lateChance + (t.satisfaction < 45 ? 0.14 : 0)) * (hasAdmin ? 0.5 : 1);
        if (t.satisfaction <= 18 || r.rent > t.budget) {
          addMessage(state, {
            roomId: r.id,
            kind: 'info',
            title: `${t.name} Pindah Keluar (${r.id})`,
            body: `Kurang cocok dengan harga/kondisi kamar ${r.id}, ${t.name} memutuskan pindah.`,
            resolved: true,
            daysLeft: 0,
            force: true
          });
          r.status = 'empty';
          r.tenant = null;
          r.cleanDaysLeft = 1;
          state.reputation = clamp(state.reputation - 4, 0, 100);
          continue;
        }
        if (t.arrears === 0 && rng() < lateProb) {
          t.arrears += r.rent;
          t.prepaidDays = 0;
          t.prepaidAmount = 0;
          if (hasAdmin) {
            collectArrears(state, r.id);
          } else {
            addMessage(state, {
              roomId: r.id,
              kind: 'arrears',
              title: `Tunggakan Sewa ${r.id}`,
              body: `${t.name} telat bayar sewa bulan ini (${formatRp(r.rent)}). Tagih di detail kamar!`,
              resolved: true,
              daysLeft: 0,
              force: true
            });
          }
        } else {
          const pay = r.rent + t.arrears;
          t.arrears = 0;
          t.lateDays = 0;
          t.prepaidDays = DAYS_PER_MONTH;
          t.initialPrepaidDays = DAYS_PER_MONTH;
          t.prepaidAmount = r.rent;
          totalRent += pay;
        }
      }
    }

    for (const id of state.sharedFacilities) {
      if (SHARED_FACILITIES[id]) totalBills += SHARED_FACILITIES[id].bill;
    }
    for (const sId of state.staff) {
      if (STAFF_ROLES[sId]) totalBills += STAFF_ROLES[sId].salary;
    }
    totalBills += WARUNG_LEVELS[state.warungLevel].monthlyBill;

    const menara = state.plots.find((p) => p.id === 'plot_menara' && p.owned);
    if (menara) totalRent += 18_000_000;

    for (const p of state.plots) {
      if (p.owned && p.bizType && BIZ_TYPES[p.bizType]) {
        totalBills += BIZ_TYPES[p.bizType].bill * p.bizLevel;
      }
    }

    // Stock dividends
    let divTotal = 0;
    for (const st of Object.values(state.stocks)) {
      if (st.shares > 0) {
        divTotal += Math.round(st.shares * st.price * STOCK_DEFS[st.sym].div);
      }
    }
    if (divTotal > 0) {
      state.cash += divTotal;
      addLedger(state, 'income', `Dividen Saham (Bln ${state.month})`, divTotal);
    }

    if (totalRent > 0) {
      state.cash += totalRent;
      addLedger(state, 'income', `Sewa Bulanan (Bln ${state.month})`, totalRent);
    }
    if (totalBills > 0) {
      state.cash -= totalBills;
      addLedger(state, 'expense', `Tagihan & Gaji (Bln ${state.month})`, -totalBills);
    }

    if (state.loan) {
      const pay = Math.min(state.loan.remaining, state.loan.monthlyPay);
      state.cash -= pay;
      state.loan.remaining -= pay;
      addLedger(state, 'expense', `Cicilan ${state.loan.label}`, -pay);
      if (state.loan.remaining <= 0) state.loan = null;
    }

    const occ = state.rooms.filter((r) => r.status === 'occupied' && r.tenant);
    if (occ.length > 0) {
      const avgSat = occ.reduce((s, r) => s + r.tenant.satisfaction, 0) / occ.length;
      state.reputation = clamp(state.reputation + (avgSat >= 75 ? 2 : avgSat < 45 ? -4 : 0), 0, 100);
    }

    if (state.cash < BANKRUPT_LIMIT) {
      state.bankrupt = true;
      state.speed = 0;
    }
  }

  function stepDay(state, rng = Math.random) {
    const hasCleaner = state.staff.includes('kebersihan');
    const hasGuard = state.staff.includes('satpam');
    const hasKasir = state.staff.includes('kasir');

    state.cleanliness = clamp(state.cleanliness + (hasCleaner ? 2 : -1), 20, 100);
    state.security = clamp(state.security + (hasGuard ? 2 : -1), 20, 100);

    if (state.buildingFloor) {
      state.buildingFloor.daysLeft -= 1;
      if (state.buildingFloor.daysLeft <= 0) finishFloorBuild(state);
    }

    for (const r of state.rooms) {
      if (r.status === 'renovating') {
        r.renovDaysLeft -= 1;
        if (r.renovDaysLeft <= 0) {
          r.renovDaysLeft = 0;
          r.status = 'empty';
          gainXp(state, 30);
          addMessage(state, {
            roomId: r.id,
            kind: 'info',
            title: `Kamar ${r.id} Selesai Direnovasi!`,
            body: `Gudang ${r.id} kini siap disewakan.`,
            resolved: true,
            daysLeft: 0,
            force: true
          });
        }
      } else if (r.status === 'empty' && r.cleanDaysLeft > 0) {
        r.cleanDaysLeft -= 1;
      } else if (r.status === 'occupied' && r.tenant) {
        const t = r.tenant;
        t.daysStayed += 1;
        if (t.prepaidDays > 0) t.prepaidDays -= 1;
        if (t.arrears > 0) t.lateDays += 1;
        if (!hasCleaner) r.condition = clamp(r.condition - randInt(1, 2, rng), 15, 100);

        const missing = t.needs.filter((n) => (r.slots[n] || 0) === 0).length;
        const fair = fairRent(r, state);
        let satDelta = missing === 0 ? 1 : -missing * 2;
        if (r.rent > fair) satDelta -= 2;
        if (r.rent > t.budget) satDelta -= 6;
        if (r.brokenFacility || r.condition < 50 || state.cleanliness < 45) satDelta -= 3;
        t.satisfaction = clamp(t.satisfaction + satDelta, 0, 100);

        if (t.satisfaction <= 10) {
          addMessage(state, {
            roomId: r.id,
            kind: 'info',
            title: `${t.name} Kabur (${r.id})`,
            body: `Kepuasan terlalu rendah. ${t.name} keluar dari kamar ${r.id}.`,
            resolved: true,
            daysLeft: 0,
            force: true
          });
          r.status = 'empty';
          r.tenant = null;
          r.cleanDaysLeft = 1;
          state.reputation = clamp(state.reputation - 6, 0, 100);
        }
      }
    }

    // Warung daily sales from actual stock
    const bridgeMult = state.plots.find((p) => p.id === 'plot_jembatan' && p.owned) ? 1.25 : 1;
    if (state.warungLevel > 0) {
      if ((state.warungAutoRestock || hasKasir) && state.cash > 200_000) {
        for (const item of Object.values(WARUNG_ITEMS)) {
          const cap = item.maxStock * state.warungLevel;
          if ((state.warungStock[item.id] || 0) < 4) {
            const buyN = Math.min(8, cap - (state.warungStock[item.id] || 0));
            const c = buyN * item.buyPrice;
            if (buyN > 0 && state.cash >= c) {
              state.cash -= c;
              state.warungStock[item.id] += buyN;
            }
          }
        }
      }
      const occCount = state.rooms.filter((r) => r.status === 'occupied').length;
      const wl = WARUNG_LEVELS[state.warungLevel];
      const buyers = Math.max(1, Math.round((2 + occCount * 0.6) * wl.dailyTraffic * (hasKasir ? 1.15 : 1) * bridgeMult));
      let dailyWarungRev = 0;
      const itemKeys = Object.keys(WARUNG_ITEMS);
      for (let b = 0; b < buyers; b++) {
        const ik = itemKeys[(state.day + b) % itemKeys.length];
        if ((state.warungStock[ik] || 0) > 0) {
          state.warungStock[ik] -= 1;
          dailyWarungRev += WARUNG_ITEMS[ik].sellPrice;
        }
      }
      if (dailyWarungRev > 0) {
        state.cash += dailyWarungRev;
        state.warungCoins = Math.min(600_000, state.warungCoins + Math.round(dailyWarungRev * 0.12));
      }
    }

    // Neighborhood business daily revenue
    for (const p of state.plots) {
      if (p.owned && p.bizType && BIZ_TYPES[p.bizType]) {
        const b = BIZ_TYPES[p.bizType];
        const earn = Math.round(b.dailyBase * p.bizLevel * bridgeMult);
        state.cash += earn;
        p.mapCoins = Math.min(1_500_000, p.mapCoins + Math.round(earn * 0.15));
      }
    }

    // Stock market daily price movement
    for (const sym of Object.keys(state.stocks)) {
      const st = state.stocks[sym];
      const def = STOCK_DEFS[sym];
      const meanPull = (def.base - st.price) / def.base * 0.12;
      const pct = meanPull + (rng() - 0.5) * 2 * def.vol;
      st.price = clamp(Math.round((st.price * (1 + pct)) / 100) * 100, Math.round(def.base * 0.45), Math.round(def.base * 2.4));
      st.history.push(st.price);
      if (st.history.length > 18) st.history.shift();
    }

    if (state.activeEvent) {
      state.activeEvent.daysLeft -= 1;
      if (state.activeEvent.daysLeft <= 0) state.activeEvent = null;
    }
    if (state.eventCooldown > 0) state.eventCooldown -= 1;

    for (const m of state.messages) {
      if (!m.resolved) {
        m.daysLeft -= 1;
        if (m.daysLeft <= 0) {
          m.resolved = true;
          if (m.roomId) {
            const room = getRoom(state, m.roomId);
            if (room && room.tenant) room.tenant.satisfaction = clamp(room.tenant.satisfaction - 12, 0, 100);
          }
          state.reputation = clamp(state.reputation - 4, 0, 100);
        }
      }
    }

    maybeSpawnDrama(state, rng);

    if (state.day % 2 === 0 && state.applicants.length < 4) {
      while (state.applicants.length < 4) state.applicants.push(generateApplicant(state, 0, rng));
    }

    state.day += 1;
    if (state.day > DAYS_PER_MONTH) {
      state.day = 1;
      state.month += 1;
      if (state.month > 12) {
        state.month = 1;
        state.year += 1;
      }
      runMonthlyBilling(state, rng);
    }
  }

  function advanceTime(state, deltaMs, rng = Math.random) {
    if (!state.setupDone || state.speed === 0 || state.bankrupt) return 0;
    const clampedMs = clamp(Number(deltaMs) || 0, 0, MAX_OFFLINE_DAYS * DAY_MS_1X);
    if (clampedMs <= 0) return 0;
    state.hour += (clampedMs * state.speed / DAY_MS_1X) * 24;
    let daysAdvanced = 0;
    while (state.hour >= 24) {
      state.hour -= 24;
      stepDay(state, rng);
      daysAdvanced += 1;
      if (state.bankrupt) {
        state.hour = 0;
        break;
      }
    }
    return daysAdvanced;
  }

  function sanitizeState(raw, rng = Math.random) {
    const fresh = createInitialState(rng);
    if (!raw || typeof raw !== 'object') return fresh;
    try {
      fresh.setupDone = Boolean(raw.setupDone);
      fresh.title = raw.title === 'Mami' ? 'Mami' : 'Papi';
      fresh.ownerName = String(raw.ownerName || 'Budi').trim().slice(0, 22) || 'Budi';
      fresh.kosName = String(raw.kosName || 'Kos Melati').trim().slice(0, 26) || 'Kos Melati';
      fresh.theme = THEMES[raw.theme] ? raw.theme : 'mint';
      fresh.unlockedThemes = Array.isArray(raw.unlockedThemes) ? [...new Set(['mint', ...raw.unlockedThemes.filter((t) => Boolean(THEMES[t]))])] : ['mint'];
      fresh.cash = clamp(safeInt(raw.cash, START_CASH), -50_000_000, 99_999_999_999);
      fresh.diamonds = clamp(safeInt(raw.diamonds, START_DIAMONDS), 0, 99_999);
      fresh.level = clamp(safeInt(raw.level, 1), 1, 99);
      fresh.xp = clamp(safeInt(raw.xp, 0), 0, xpNeeded(fresh.level) - 1);
      fresh.reputation = clamp(safeInt(raw.reputation, 65), 0, 100);
      fresh.cleanliness = clamp(safeInt(raw.cleanliness, 92), 0, 100);
      fresh.security = clamp(safeInt(raw.security, 85), 0, 100);
      fresh.day = clamp(safeInt(raw.day, 1), 1, DAYS_PER_MONTH);
      fresh.month = clamp(safeInt(raw.month, 1), 1, 12);
      fresh.year = clamp(safeInt(raw.year, 1), 1, 999);
      fresh.hour = clamp(Number.isFinite(Number(raw.hour)) ? Number(raw.hour) : 8, 0, 23.99);
      fresh.speed = [0, 1, 2, 4].includes(raw.speed) ? raw.speed : 1;
      fresh.builtFloors = clamp(safeInt(raw.builtFloors, 1), 1, 8);
      fresh.maxWorkers = clamp(safeInt(raw.maxWorkers, 2), 2, 4);
      fresh.warungLevel = clamp(safeInt(raw.warungLevel, 0), 0, 3);
      fresh.warungAutoRestock = Boolean(raw.warungAutoRestock);
      fresh.warungCoins = clamp(safeInt(raw.warungCoins, 0), 0, 600_000);
      fresh.bankrupt = Boolean(raw.bankrupt);
      fresh.muted = Boolean(raw.muted);
      fresh.xray = Boolean(raw.xray);
      fresh.eventCooldown = clamp(safeInt(raw.eventCooldown, 0), 0, 20);
      fresh.nextId = Math.max(15, safeInt(raw.nextId, 15));
      fresh.lastSavedMs = safeInt(raw.lastSavedMs, Date.now());

      if (raw.buildingFloor && typeof raw.buildingFloor === 'object' && safeInt(raw.buildingFloor.floor, 0) === fresh.builtFloors + 1) {
        const spec = FLOOR_SPECS[fresh.builtFloors + 1];
        if (spec) {
          fresh.buildingFloor = {
            floor: spec.floor,
            daysLeft: clamp(safeInt(raw.buildingFloor.daysLeft, spec.days), 1, spec.days),
            totalDays: spec.days
          };
        }
      }
      if (raw.activeEvent && typeof raw.activeEvent === 'object' && EVENTS[raw.activeEvent.id]) {
        fresh.activeEvent = {
          id: raw.activeEvent.id,
          label: EVENTS[raw.activeEvent.id].label,
          daysLeft: clamp(safeInt(raw.activeEvent.daysLeft, 1), 1, 5)
        };
      }
      if (Array.isArray(raw.sharedFacilities)) {
        fresh.sharedFacilities = [...new Set(raw.sharedFacilities.filter((x) => Boolean(SHARED_FACILITIES[x])))];
      }
      if (Array.isArray(raw.staff)) {
        fresh.staff = [...new Set(raw.staff.filter((x) => Boolean(STAFF_ROLES[x])))];
      }
      if (Array.isArray(raw.claimedQuests)) {
        fresh.claimedQuests = [...new Set(raw.claimedQuests.filter((q) => QUESTS.some((x) => x.id === q)))];
      }
      if (raw.warungStock && typeof raw.warungStock === 'object') {
        for (const k of Object.keys(WARUNG_ITEMS)) {
          const cap = WARUNG_ITEMS[k].maxStock * Math.max(1, fresh.warungLevel);
          fresh.warungStock[k] = clamp(safeInt(raw.warungStock[k], 0), 0, cap);
        }
      }
      if (Array.isArray(raw.plots)) {
        fresh.plots = DISTRICT_PLOTS.map((def) => {
          const src = raw.plots.find((p) => p && p.id === def.id);
          return {
            id: def.id,
            owned: Boolean(src && src.owned),
            bizType: src && BIZ_TYPES[src.bizType] ? src.bizType : null,
            bizLevel: src && src.owned ? clamp(safeInt(src.bizLevel, 0), 0, 3) : 0,
            mapCoins: src && src.owned ? clamp(safeInt(src.mapCoins, 0), 0, 1_500_000) : 0
          };
        });
      }
      if (raw.stocks && typeof raw.stocks === 'object') {
        for (const sym of Object.keys(STOCK_DEFS)) {
          const s = raw.stocks[sym];
          const def = STOCK_DEFS[sym];
          if (s && typeof s === 'object') {
            fresh.stocks[sym] = {
              sym,
              price: clamp(safeInt(s.price, def.base), Math.round(def.base * 0.45), Math.round(def.base * 2.4)),
              history: Array.isArray(s.history) && s.history.length >= 2 ? s.history.slice(-18).map((v) => clamp(safeInt(v, def.base), 1000, 500_000)) : fresh.stocks[sym].history,
              shares: clamp(safeInt(s.shares, 0), 0, 100_000),
              avgCost: clamp(safeInt(s.avgCost, 0), 0, 500_000)
            };
          }
        }
      }
      if (raw.loan && typeof raw.loan === 'object' && safeInt(raw.loan.remaining, 0) > 0) {
        const tier = LOAN_TIERS[raw.loan.tierId] || LOAN_TIERS.mikro;
        fresh.loan = {
          tierId: tier.id,
          label: tier.label,
          principal: tier.principal,
          remaining: clamp(safeInt(raw.loan.remaining, tier.total), 1, tier.total),
          monthlyPay: tier.monthly
        };
      }

      const cleanRooms = [];
      for (let f = 1; f <= fresh.builtFloors; f++) {
        for (let s = 0; s < 6; s++) {
          const base = makeRoom(f, s);
          const src = Array.isArray(raw.rooms) ? raw.rooms.find((r) => r && r.id === base.id) : null;
          if (src) {
            base.status = ['gudang', 'renovating', 'empty', 'occupied'].includes(src.status) ? src.status : base.status;
            base.renovDaysLeft = clamp(safeInt(src.renovDaysLeft, 0), 0, RENOV_DAYS);
            base.cleanDaysLeft = clamp(safeInt(src.cleanDaysLeft, 0), 0, 3);
            if (src.slots && typeof src.slots === 'object') {
              for (const k of SLOT_KEYS) base.slots[k] = clamp(safeInt(src.slots[k], 0), 0, 3);
            }
            const maxR = Math.round((fairRent(base, fresh) * 1.35) / 50_000) * 50_000;
            base.rent = clamp(safeInt(src.rent, fairRent(base, fresh)), 400_000, maxR);
            base.condition = clamp(safeInt(src.condition, 100), 0, 100);
            base.brokenFacility = src.brokenFacility ? String(src.brokenFacility).slice(0, 40) : null;
            base.mapCoins = clamp(safeInt(src.mapCoins, 0), 0, 300_000);
            if (base.status === 'occupied' && src.tenant && typeof src.tenant === 'object') {
              const arch = ARCHETYPES[src.tenant.archetype] || ARCHETYPES.mahasiswa;
              base.tenant = {
                id: String(src.tenant.id || 't_' + base.id),
                name: String(src.tenant.name || 'Penghuni').slice(0, 32),
                job: String(src.tenant.job || arch.job).slice(0, 32),
                archetype: arch.id,
                budget: clamp(safeInt(src.tenant.budget, arch.maxBudget), 400_000, 15_000_000),
                needs: [...arch.needs],
                satisfaction: clamp(safeInt(src.tenant.satisfaction, 75), 0, 100),
                arrears: Math.max(0, safeInt(src.tenant.arrears, 0)),
                lateDays: Math.max(0, safeInt(src.tenant.lateDays, 0)),
                prepaidDays: clamp(safeInt(src.tenant.prepaidDays, 0), 0, DAYS_PER_MONTH),
                initialPrepaidDays: clamp(safeInt(src.tenant.initialPrepaidDays, DAYS_PER_MONTH), 1, DAYS_PER_MONTH),
                prepaidAmount: Math.max(0, safeInt(src.tenant.prepaidAmount, base.rent)),
                daysStayed: Math.max(0, safeInt(src.tenant.daysStayed, 0)),
                avatarColor: String(src.tenant.avatarColor || AVATAR_COLORS[0])
              };
            } else if (base.status === 'occupied') {
              base.status = 'empty';
            }
          }
          cleanRooms.push(base);
        }
      }
      fresh.rooms = cleanRooms;
      if (Array.isArray(raw.applicants) && raw.applicants.length > 0) {
        fresh.applicants = raw.applicants.slice(0, 6).map((a, idx) => {
          const arch = ARCHETYPES[a && a.archetype] || ARCHETYPES.mahasiswa;
          return {
            id: String((a && a.id) || 'app_s_' + idx),
            name: String((a && a.name) || 'Calon').slice(0, 32),
            job: arch.job,
            archetype: arch.id,
            budget: clamp(safeInt(a && a.budget, arch.maxBudget), 500_000, 15_000_000),
            needs: [...arch.needs],
            trait: arch.trait,
            hiddenTrait: arch.hidden,
            checked: Boolean(a && a.checked),
            avatarColor: String((a && a.avatarColor) || AVATAR_COLORS[idx % AVATAR_COLORS.length])
          };
        });
      }
      if (Array.isArray(raw.messages)) fresh.messages = raw.messages.slice(0, 30).filter((m) => m && typeof m.title === 'string');
      if (Array.isArray(raw.ledger)) fresh.ledger = raw.ledger.slice(0, 50).filter((l) => l && typeof l.label === 'string');
      return fresh;
    } catch {
      return createInitialState(rng);
    }
  }

  function exportSaveCode(state) {
    const json = JSON.stringify(state);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function importSaveCode(code, rng = Math.random) {
    try {
      const bin = atob(String(code || '').trim());
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.rooms)) {
        return { ok: false, error: 'Kode simpanan tidak valid.' };
      }
      return { ok: true, state: sanitizeState(parsed, rng) };
    } catch {
      return { ok: false, error: 'Kode simpanan rusak atau salah.' };
    }
  }

  // --- Shared Isometric Geometry & Hit-Testing ---
  const TILE_W = 84;
  const TILE_H = 42;
  const FLOOR_Z = 56;

  function isoToScreen(gx, gy, gz, cam) {
    const scale = cam.zoom || 1;
    const x = (gx - gy) * (TILE_W * 0.5) * scale + cam.cx + (cam.panX || 0);
    const y = ((gx + gy) * (TILE_H * 0.5) - gz) * scale + cam.cy + (cam.panY || 0);
    return { x, y };
  }

  function roomGridRect(room) {
    const col = room.slot % 3;
    const row = Math.floor(room.slot / 3);
    const gx0 = col * 1.15;
    const gy0 = row * 1.15;
    const gz = (room.floor - 1) * FLOOR_Z;
    return { gx0, gy0, gx1: gx0 + 1.05, gy1: gy0 + 1.05, gz };
  }

  function warungGridRect() {
    return { gx0: -2.05, gy0: 1.35, gx1: -0.9, gy1: 2.45, gz: 0 };
  }

  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y;
      const xj = pts[j].x, yj = pts[j].y;
      const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function boxScreenPoly(rect, h, cam) {
    const p00t = isoToScreen(rect.gx0, rect.gy0, rect.gz + h, cam);
    const p10t = isoToScreen(rect.gx1, rect.gy0, rect.gz + h, cam);
    const p11f = isoToScreen(rect.gx1, rect.gy1, rect.gz, cam);
    const p01f = isoToScreen(rect.gx0, rect.gy1, rect.gz, cam);
    const p00f = isoToScreen(rect.gx0, rect.gy0, rect.gz, cam);
    const p10f = isoToScreen(rect.gx1, rect.gy0, rect.gz, cam);
    return [p00t, p10t, p10f, p11f, p01f, p00f];
  }

  function pickMapTarget(sx, sy, state, cam) {
    const rooms = [...state.rooms].sort((a, b) => {
      if (a.floor !== b.floor) return b.floor - a.floor;
      return (b.slot % 3 + Math.floor(b.slot / 3)) - (a.slot % 3 + Math.floor(a.slot / 3));
    });
    for (const r of rooms) {
      if (pointInPoly(sx, sy, boxScreenPoly(roomGridRect(r), 48, cam))) {
        return { type: 'room', id: r.id };
      }
    }

    if (state.builtFloors < 8) {
      const ghostRect = { gx0: 0, gy0: 0, gx1: 3.35, gy1: 2.2, gz: state.builtFloors * FLOOR_Z };
      if (pointInPoly(sx, sy, boxScreenPoly(ghostRect, FLOOR_Z - 8, cam))) {
        return { type: 'next_floor', floor: state.builtFloors + 1 };
      }
    }

    if (pointInPoly(sx, sy, boxScreenPoly(warungGridRect(), 38, cam))) {
      return { type: 'warung' };
    }

    for (const def of DISTRICT_PLOTS) {
      const p = state.plots.find((x) => x.id === def.id);
      const h = p && p.owned && p.bizLevel > 0 ? (def.id === 'plot_menara' ? 95 : 40) : 22;
      if (pointInPoly(sx, sy, boxScreenPoly({ ...def, gz: 0 }, h, cam))) {
        return { type: 'plot', id: def.id };
      }
    }
    return null;
  }

  const api = {
    RENOV_COST, RENOV_DAYS, CHECK_COST, FLOOR_SPECS, FURNITURE_SLOTS, SLOT_KEYS,
    SHARED_FACILITIES, STAFF_ROLES, WARUNG_LEVELS, WARUNG_ITEMS, BIZ_TYPES, DISTRICT_PLOTS,
    STOCK_DEFS, LOAN_TIERS, AD_CAMPAIGNS, EVENTS, THEMES, QUESTS, RIVALS, FLOOR_Z,
    formatRp, formatShortRp, xpNeeded, busyWorkers, roomScore, roomTier,
    fairRent, roomMonthlyBill, repairCost, totalAssets, monthlyProjection,
    createInitialState, sanitizeState, completeSetup, setSpeed,
    setRoomRentPolicy, renovateRoom, upgradeSlot, equipAllBase, repairRoom,
    checkApplicant, assignTenant, evictTenant, collectArrears,
    startBuildNextFloor, buySharedFacility, toggleStaff, maintainKos,
    upgradeWarung, buyWarungStock, restockAllWarung,
    buyPlot, buildPlotBusiness, upgradePlotBusiness,
    buyStock, sellStock, runAdCampaign, takeLoan, payoffLoan,
    claimQuest, spendDiamonds, startCommunityEvent, setTheme, collectMapCoins,
    resolveMessage, stepDay, advanceTime, exportSaveCode, importSaveCode,
    isoToScreen, roomGridRect, warungGridRect, pickMapTarget
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.KostEngine = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
