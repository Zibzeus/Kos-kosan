(function () {
  'use strict';

  const E = window.KostEngine;
  const R = window.KostRenderer;
  const SAVE_KEY = 'papi_kost_sim_v2';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const setupDialog = document.getElementById('setupDialog');
  const setupForm = document.getElementById('setupForm');
  const panelDialog = document.getElementById('panelDialog');
  const panelTitle = document.getElementById('panelTitle');
  const panelContent = document.getElementById('panelContent');
  const confirmDialog = document.getElementById('confirmDialog');
  const confirmTitle = document.getElementById('confirmTitle');
  const confirmBody = document.getElementById('confirmBody');
  const confirmOkBtn = document.getElementById('confirmOkBtn');
  const toastEl = document.getElementById('toast');

  const cam = { cx: 480, cy: 360, panX: 0, panY: 0, zoom: 0.88 };
  let state = loadGame();
  let activePanel = null; // { tab, sub, id }
  let hoveredTarget = null;
  let confirmCallback = null;
  let audioCtx = null;
  let toastTimer = null;

  // --- Persistence ---
  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return E.createInitialState();
      const s = E.sanitizeState(JSON.parse(raw));
      if (s.setupDone && s.speed > 0 && !s.bankrupt && s.lastSavedMs) {
        const offlineMs = Date.now() - s.lastSavedMs;
        if (offlineMs > 4000) {
          const days = E.advanceTime(s, offlineMs);
          if (days > 0) setTimeout(() => showToast(`Progres offline: +${days} hari berlalu`), 600);
        }
      }
      return s;
    } catch {
      return E.createInitialState();
    }
  }

  function saveGame() {
    try {
      state.lastSavedMs = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      document.getElementById('saveDot').style.background = '#4ade80';
    } catch {
      document.getElementById('saveDot').style.background = '#facc15';
    }
  }

  // --- Light-dismiss fallback for browsers without <dialog closedby="any"> ---
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dlg) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dlg of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dlg.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dlg); });
      dlg.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dlg)) dlg.close(); });
    }
  }

  function playTone(freq, dur = 0.08, type = 'triangle') {
    if (state.muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch { /* audio blocked */ }
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  function openConfirm(title, body, okLabel, onOk) {
    confirmTitle.textContent = title;
    confirmBody.textContent = body;
    confirmOkBtn.textContent = okLabel;
    confirmCallback = onOk;
    confirmDialog.returnValue = '';
    confirmDialog.showModal();
  }

  confirmDialog.addEventListener('close', () => {
    const val = confirmDialog.returnValue;
    confirmDialog.returnValue = '';
    if (val === 'ok' && typeof confirmCallback === 'function') confirmCallback();
    confirmCallback = null;
  });

  panelDialog.addEventListener('close', () => {
    panelDialog.returnValue = '';
    activePanel = null;
    syncDockActive();
  });

  setupDialog.addEventListener('cancel', (e) => {
    if (!state.setupDone) e.preventDefault();
  });

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (v !== false && v !== null && v !== undefined) node.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of children) {
      if (c !== null && c !== undefined) node.append(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return node;
  }

  // --- HUD Sync ---
  function syncDockActive() {
    for (const b of document.querySelectorAll('.dock-btn')) {
      b.classList.toggle('active', Boolean(activePanel && activePanel.tab === b.dataset.tab));
    }
  }

  function updateHud() {
    document.getElementById('hudKosName').textContent = state.kosName;
    document.getElementById('hudLevel').textContent = `LV ${state.level}`;
    document.getElementById('hudOwner').textContent = `${state.title} ${state.ownerName}`;
    document.getElementById('hudXpBar').style.width = `${Math.min(100, Math.round((state.xp / E.xpNeeded(state.level)) * 100))}%`;

    const hh = String(Math.floor(state.hour)).padStart(2, '0');
    document.getElementById('hudDate').textContent = `Bln ${state.month}, Hr ${state.day}`;
    document.getElementById('hudClock').textContent = `🕒 ${hh}.00`;
    document.getElementById('hudRep').textContent = `⭐ ${state.reputation}`;

    const cashEl = document.getElementById('hudCash');
    cashEl.textContent = E.formatShortRp(state.cash);
    cashEl.classList.toggle('neg', state.cash < 0);

    const proj = E.monthlyProjection(state);
    const netEl = document.getElementById('hudNet');
    netEl.textContent = `${proj.netMonthly >= 0 ? '+' : ''}${E.formatShortRp(proj.netMonthly)}/bln`;
    netEl.classList.toggle('neg', proj.netMonthly < 0);

    document.getElementById('hudAssets').textContent = `🏦 ${E.formatShortRp(E.totalAssets(state))}`;
    document.getElementById('hudBills').textContent = `🧾 Tagihan ${E.formatShortRp(proj.bills)}/bln`;

    const starCount = Math.max(1, Math.min(5, Math.round(state.reputation / 20)));
    document.getElementById('hudStars').textContent = '★'.repeat(starCount) + '☆'.repeat(5 - starCount);

    const busy = E.busyWorkers(state);
    const freeW = Math.max(0, state.maxWorkers - busy);
    document.getElementById('hudWorkers').textContent = `${freeW}/${state.maxWorkers}`;
    document.getElementById('hudDiamonds').textContent = String(state.diamonds);

    document.getElementById('badgeCalon').textContent = String(state.applicants.length);
    const unread = state.messages.filter((m) => !m.resolved).length;
    for (const id of ['badgePesan', 'badgeBell']) {
      const b = document.getElementById(id);
      b.textContent = String(unread);
      b.hidden = unread === 0;
    }

    const readyQuests = E.QUESTS.filter((q) => !state.claimedQuests.includes(q.id) && q.check(state)).length;
    const qBadge = document.getElementById('badgeMisi');
    qBadge.textContent = String(readyQuests);
    qBadge.hidden = readyQuests === 0;

    const evBtn = document.getElementById('eventBanner');
    if (state.activeEvent) {
      evBtn.textContent = `🎉 ${state.activeEvent.label} · ${state.activeEvent.daysLeft} hr lagi`;
      evBtn.hidden = false;
    } else {
      evBtn.hidden = true;
    }

    for (const btn of document.querySelectorAll('.speed-btn')) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.speed) === state.speed));
    }
    document.getElementById('muteIco').textContent = state.muted ? '🔇' : '🔊';
    document.getElementById('btnMute').setAttribute('aria-pressed', String(state.muted));
    document.getElementById('btnXrayLeft').setAttribute('aria-pressed', String(state.xray));
    document.getElementById('btnXrayCam').setAttribute('aria-pressed', String(state.xray));
  }

  function openPanel(tab, sub = null, id = null) {
    activePanel = { tab, sub, id };
    syncDockActive();
    renderPanel();
    if (!panelDialog.open) panelDialog.showModal();
  }

  function act(res, okMsg) {
    if (!res.ok) {
      playTone(210, 0.12, 'sawtooth');
      showToast(res.error || 'Aksi gagal.');
      return false;
    }
    playTone(620, 0.08);
    if (okMsg) showToast(okMsg);
    saveGame();
    updateHud();
    renderPanel();
    return true;
  }

  function makeTabs(items, current, onPick) {
    return el('div', { class: 'tabs-row' }, items.map(([k, lbl]) =>
      el('button', {
        type: 'button',
        class: `tab-pill ${current === k ? 'active' : ''}`,
        text: lbl,
        onclick: () => onPick(k)
      })
    ));
  }

  function renderPanel() {
    if (!activePanel) return;
    panelContent.replaceChildren();
    const { tab, sub, id } = activePanel;
    if (tab === 'kos') renderKosPanel(sub || 1);
    else if (tab === 'room') renderRoomDetail(id, sub || 'gear');
    else if (tab === 'calon') renderCalonPanel(sub || 'applicants');
    else if (tab === 'peringkat') renderPeringkatPanel();
    else if (tab === 'fasilitas') renderFasilitasPanel(sub || 'floors');
    else if (tab === 'keuangan') renderKeuanganPanel(sub || 'ringkas');
    else if (tab === 'warung') renderWarungPanel();
    else if (tab === 'pesan') renderPesanPanel();
    else if (tab === 'saham') renderSahamPanel();
    else if (tab === 'pinjaman') renderPinjamanPanel();
    else if (tab === 'misi') renderMisiPanel();
    else if (tab === 'diamond') renderDiamondPanel();
    else if (tab === 'kawasan') renderKawasanPanel(id);
    else if (tab === 'hias') renderHiasPanel();
    else if (tab === 'menu') renderMenuPanel();
  }

  // --- Panels ---
  function renderKosPanel(floorFilter) {
    panelTitle.textContent = `Daftar Kamar — ${state.kosName}`;
    const floorTabs = [];
    for (let f = 1; f <= state.builtFloors; f++) floorTabs.push([f, `Lantai ${f}`]);
    panelContent.append(makeTabs(floorTabs, floorFilter, (f) => openPanel('kos', f)));

    const grid = el('div', { class: 'grid-cards' });
    for (const r of state.rooms.filter((x) => x.floor === floorFilter)) {
      const map = {
        gudang: ['Gudang', 'pill-warn'],
        renovating: [`Renovasi (${r.renovDaysLeft} hr)`, 'pill-info'],
        empty: [r.cleanDaysLeft > 0 ? 'Bersih-bersih' : 'Kosong', 'pill-ok'],
        occupied: [r.tenant ? r.tenant.name : 'Terisi', r.tenant && r.tenant.arrears > 0 ? 'pill-bad' : 'pill-info']
      };
      const [sLbl, sCls] = map[r.status];
      grid.append(el('div', { class: 'card' }, [
        el('div', { class: 'card-row' }, [
          el('strong', { text: `Kamar ${r.id} · ${E.roomTier(r)}` }),
          el('span', { class: `pill ${sCls}`, text: sLbl })
        ]),
        el('div', { class: 'muted', text: r.status === 'gudang' ? `Renovasi: ${E.formatRp(E.RENOV_COST)}` : `Sewa ${E.formatRp(r.rent)}/bln • Kondisi ${r.condition}%` }),
        r.tenant ? el('div', { class: 'muted', text: `${r.tenant.job} • Kepuasan ${r.tenant.satisfaction}%` }) : null,
        el('button', { type: 'button', class: 'btn btn-emerald', text: r.status === 'gudang' ? 'Renovasi Gudang' : 'Kelola Kamar', onclick: () => openPanel('room', 'gear', r.id) })
      ]));
    }
    panelContent.append(grid);
  }

  function renderRoomDetail(roomId, subTab) {
    const r = state.rooms.find((x) => x.id === roomId) || state.rooms[0];
    panelTitle.textContent = `Kamar ${r.id} — ${E.roomTier(r)} (${E.roomScore(r)} pt)`;

    // Room switcher pills
    const floorRooms = state.rooms.filter((x) => x.floor === r.floor);
    panelContent.append(el('div', { class: 'card-row' }, [
      el('button', { type: 'button', class: 'btn btn-secondary', text: '← Daftar Kamar', onclick: () => openPanel('kos', r.floor) }),
      el('div', { class: 'tabs-row' }, floorRooms.map((fr) =>
        el('button', { type: 'button', class: `tab-pill ${fr.id === r.id ? 'active' : ''}`, text: fr.id, onclick: () => openPanel('room', subTab, fr.id) })
      ))
    ]));

    if (r.status === 'gudang') {
      panelContent.append(el('div', { class: 'card' }, [
        el('strong', { text: 'Gudang Belum Direnovasi' }),
        el('p', { class: 'muted', text: `Butuh ${E.formatRp(E.RENOV_COST)}, waktu ${E.RENOV_DAYS} hari, dan 1 slot Tukang.` }),
        el('button', {
          type: 'button', class: 'btn btn-emerald',
          disabled: state.cash < E.RENOV_COST || E.busyWorkers(state) >= state.maxWorkers,
          text: `Renovasi Sekarang (${E.formatRp(E.RENOV_COST)})`,
          onclick: () => act(E.renovateRoom(state, r.id), `Tukang mulai merenovasi Kamar ${r.id}!`)
        })
      ]));
      return;
    }

    if (r.status === 'renovating') {
      panelContent.append(el('div', { class: 'card' }, [
        el('strong', { text: 'Sedang Direnovasi Tukang' }),
        el('p', { class: 'muted', text: `Kamar ${r.id} selesai dalam ${r.renovDaysLeft} hari lagi.` })
      ]));
      return;
    }

    panelContent.append(makeTabs([['gear', '🛋️ 7 Slot Perabot'], ['tenant', '🧑 Penghuni'], ['rent', '💵 Sewa & Kondisi']], subTab, (t) => openPanel('room', t, r.id)));

    if (subTab === 'gear') {
      const missingCount = E.SLOT_KEYS.filter((k) => (r.slots[k] || 0) === 0).length;
      const baseCost = E.SLOT_KEYS.reduce((s, k) => s + ((r.slots[k] || 0) === 0 ? E.FURNITURE_SLOTS[k].levels[1].cost : 0), 0);
      if (missingCount > 0) {
        panelContent.append(el('div', { class: 'card card-row' }, [
          el('div', {}, [
            el('strong', { text: 'Pasang Semua 7 Perabot Dasar (1 Klik)' }),
            el('div', { class: 'muted', text: `Pasang ${missingCount} perabot Lv.1 sekaligus.` })
          ]),
          el('button', {
            type: 'button', class: 'btn btn-emerald',
            disabled: state.cash < baseCost,
            text: `Equip All (${E.formatShortRp(baseCost)})`,
            onclick: () => act(E.equipAllBase(state, r.id), `7 perabot dasar terpasang di Kamar ${r.id}!`)
          })
        ]));
      }
      const grid = el('div', { class: 'grid-cards' });
      for (const k of E.SLOT_KEYS) {
        const def = E.FURNITURE_SLOTS[k];
        const lv = r.slots[k] || 0;
        const curSpec = def.levels[lv];
        const nextSpec = lv < 3 ? def.levels[lv + 1] : null;
        grid.append(el('div', { class: 'card' }, [
          el('div', { class: 'card-row' }, [
            el('strong', { text: `${def.icon} ${def.label}` }),
            el('span', { class: `pill ${lv > 0 ? 'pill-ok' : ''}`, text: `Lv ${lv}/3` })
          ]),
          el('div', { class: 'muted', text: curSpec.name }),
          nextSpec
            ? el('button', {
                type: 'button', class: 'btn btn-primary',
                disabled: state.cash < nextSpec.cost,
                text: `Pasang ${nextSpec.name} (${E.formatShortRp(nextSpec.cost)})`,
                onclick: () => act(E.upgradeSlot(state, r.id, k), `${nextSpec.name} terpasang!`)
              })
            : el('span', { class: 'pill pill-ok', text: 'Maksimal' })
        ]));
      }
      panelContent.append(grid);
    } else if (subTab === 'tenant') {
      if (r.status === 'occupied' && r.tenant) {
        const t = r.tenant;
        panelContent.append(el('div', { class: 'card' }, [
          el('div', { class: 'card-row' }, [
            el('strong', { text: `${t.name} (${t.job})` }),
            el('span', { class: `pill ${t.arrears > 0 ? 'pill-bad' : 'pill-ok'}`, text: t.arrears > 0 ? `Nunggak ${E.formatRp(t.arrears)}` : 'Lunas' })
          ]),
          el('div', { class: 'muted', text: `Kepuasan: ${t.satisfaction}% • Anggaran: ${E.formatRp(t.budget)} • Menginap ${t.daysStayed} hr` }),
          el('div', { class: 'meter' }, [el('span', { style: `width:${t.satisfaction}%` })]),
          el('div', { class: 'modal-actions' }, [
            t.arrears > 0 ? el('button', { type: 'button', class: 'btn btn-emerald', text: `Tagih (${E.formatShortRp(t.arrears)})`, onclick: () => act(E.collectArrears(state, r.id), 'Tunggakan lunas!') }) : null,
            el('button', {
              type: 'button', class: 'btn btn-danger', text: t.arrears > 0 ? 'Usir Penunggak' : 'Keluarkan',
              onclick: () => openConfirm(`Keluarkan ${t.name}?`, t.arrears > 0 ? 'Penunggak dikeluarkan tanpa penalti reputasi.' : 'Refund sisa sewa pro-rata dan reputasi turun -10.', 'Keluarkan', () => act(E.evictTenant(state, r.id), `${t.name} keluar dari Kamar ${r.id}.`))
            })
          ])
        ]));
      } else {
        const card = el('div', { class: 'card' }, [
          el('strong', { text: r.cleanDaysLeft > 0 ? 'Kamar Sedang Dibersihkan (1 Hari)' : 'Pilih Calon Penghuni' })
        ]);
        if (r.cleanDaysLeft === 0) {
          for (const a of state.applicants) {
            const fits = r.rent <= a.budget;
            card.append(el('div', { class: 'ledger-item' }, [
              el('div', {}, [
                el('strong', { text: `${a.name} (${a.job})` }),
                el('div', { class: 'muted', text: `Anggaran: ${E.formatRp(a.budget)} • Butuh: ${a.needs.map((n) => E.FURNITURE_SLOTS[n].label).join(', ') || 'Bebas'}` })
              ]),
              el('button', { type: 'button', class: 'btn btn-emerald', disabled: !fits, text: fits ? 'Terima' : 'Mahal', onclick: () => act(E.assignTenant(state, a.id, r.id), `${a.name} masuk ${r.id}!`) })
            ]));
          }
        }
        panelContent.append(card);
      }
    } else {
      const fair = E.fairRent(r, state);
      panelContent.append(el('div', { class: 'card' }, [
        el('div', { class: 'card-row' }, [
          el('strong', { text: `Tarif Sewa: ${E.formatRp(r.rent)}/bln` }),
          el('span', { class: 'muted', text: `Wajar: ${E.formatRp(fair)} • Tagihan: ${E.formatRp(E.roomMonthlyBill(r))}/bln` })
        ]),
        el('div', { class: 'tabs-row' }, [
          [85, '85% Hemat'], [100, '100% Wajar'], [115, '115% Tinggi'], [130, '130% Maks']
        ].map(([pct, lbl]) => el('button', { type: 'button', class: 'btn btn-secondary', text: lbl, onclick: () => act(E.setRoomRentPolicy(state, r.id, pct), `Tarif diset ${lbl}`) }))),
        el('div', { class: 'card-row' }, [
          el('span', { text: `Kondisi: ${r.condition}%${r.brokenFacility ? ' (' + r.brokenFacility + ')' : ''}` }),
          (r.condition < 95 || r.brokenFacility)
            ? el('button', { type: 'button', class: 'btn btn-amber', disabled: state.cash < E.repairCost(r), text: `Perbaiki (${E.formatShortRp(E.repairCost(r))})`, onclick: () => act(E.repairRoom(state, r.id), 'Kamar diperbaiki!') })
            : el('span', { class: 'pill pill-ok', text: 'Prima' })
        ])
      ]));
    }
  }

  function renderCalonPanel(subTab) {
    panelTitle.textContent = 'Calon Penghuni & Iklan';
    panelContent.append(makeTabs([['applicants', '📋 Daftar Pelamar'], ['ads', '📣 Promosi Iklan']], subTab, (t) => openPanel('calon', t)));

    if (subTab === 'ads') {
      const grid = el('div', { class: 'grid-cards' });
      for (const ad of Object.values(E.AD_CAMPAIGNS)) {
        grid.append(el('div', { class: 'card' }, [
          el('strong', { text: ad.label }),
          el('p', { class: 'muted', text: ad.desc }),
          el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.cash < ad.cost, text: `Pasang (${E.formatRp(ad.cost)})`, onclick: () => act(E.runAdCampaign(state, ad.id), `${ad.label} berhasil menarik calon baru!`) })
        ]));
      }
      panelContent.append(grid);
      return;
    }

    const emptyRooms = state.rooms.filter((r) => r.status === 'empty' && r.cleanDaysLeft === 0);
    const grid = el('div', { class: 'grid-cards' });
    for (const a of state.applicants) {
      const card = el('div', { class: 'card' }, [
        el('div', { class: 'card-row' }, [
          el('strong', { text: a.name }),
          el('span', { class: 'pill pill-info', text: a.job })
        ]),
        el('div', { class: 'muted', text: `Anggaran: ${E.formatRp(a.budget)}/bln` }),
        el('div', { class: 'tag-row' }, [
          el('span', { class: 'pill pill-ok', text: a.trait }),
          a.checked
            ? el('span', { class: 'pill pill-warn', text: a.hiddenTrait })
            : el('button', { type: 'button', class: 'tab-pill', text: `🔍 Cek (${E.formatShortRp(E.CHECK_COST)})`, onclick: () => act(E.checkApplicant(state, a.id), 'Latar belakang diperiksa!') })
        ]),
        el('div', { class: 'muted', text: `Butuh: ${a.needs.map((n) => E.FURNITURE_SLOTS[n].label).join(', ') || 'Bebas'}` })
      ]);
      const actions = el('div', { class: 'tag-row' });
      for (const r of emptyRooms.slice(0, 4)) {
        const ok = r.rent <= a.budget;
        actions.append(el('button', { type: 'button', class: ok ? 'btn btn-emerald' : 'btn btn-secondary', disabled: !ok, text: ok ? `Masuk ${r.id}` : `${r.id} Mahal`, onclick: () => act(E.assignTenant(state, a.id, r.id), `${a.name} masuk ${r.id}!`) }));
      }
      if (emptyRooms.length === 0) actions.append(el('span', { class: 'muted', text: 'Tidak ada kamar kosong.' }));
      card.append(actions);
      grid.append(card);
    }
    panelContent.append(grid);
  }

  function renderFasilitasPanel(subTab) {
    panelTitle.textContent = 'Bangunan, Fasilitas & Pegawai';
    panelContent.append(makeTabs([['floors', `🏢 Lantai (${state.builtFloors}/8)`], ['shared', `🛠️ Bersama (${state.sharedFacilities.length}/6)`], ['staff', `🧹 Pegawai (${state.staff.length}/4)`]], subTab, (t) => openPanel('fasilitas', t)));

    // Upkeep meters
    panelContent.append(el('div', { class: 'card' }, [
      el('div', { class: 'card-row' }, [
        el('span', { text: `Kebersihan ${state.cleanliness}% • Keamanan ${state.security}%` }),
        el('div', { class: 'modal-actions' }, [
          el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.cash < 250_000, text: 'Rawat (250rb)', onclick: () => act(E.maintainKos(state, 'rawat'), 'Kos dirawat bersih!') }),
          el('button', { type: 'button', class: 'btn btn-primary', disabled: state.cash < 150_000, text: 'Kerja Bakti (150rb)', onclick: () => act(E.maintainKos(state, 'bakti'), 'Kerja bakti selesai!') })
        ])
      ])
    ]));

    if (subTab === 'floors') {
      if (state.buildingFloor) {
        panelContent.append(el('div', { class: 'card' }, [
          el('strong', { text: `Sedang Membangun Lantai ${state.buildingFloor.floor}` }),
          el('p', { class: 'muted', text: `Sisa waktu: ${state.buildingFloor.daysLeft} hari.` })
        ]));
      } else if (state.builtFloors < 8) {
        const nextF = state.builtFloors + 1;
        const spec = E.FLOOR_SPECS[nextF];
        panelContent.append(el('div', { class: 'card' }, [
          el('strong', { text: `Bangun Lantai ${nextF} (+6 Kamar Baru)` }),
          el('p', { class: 'muted', text: `Biaya: ${E.formatRp(spec.cost)} • Syarat Level ${spec.minLevel} • Sewa dasar ${E.formatRp(spec.baseRent)}/bln.` }),
          el('button', {
            type: 'button', class: 'btn btn-emerald',
            disabled: state.level < spec.minLevel || state.cash < spec.cost || E.busyWorkers(state) >= state.maxWorkers,
            text: `Bangun Lantai ${nextF} (${E.formatShortRp(spec.cost)})`,
            onclick: () => act(E.startBuildNextFloor(state), `Proyek Lantai ${nextF} dimulai!`)
          })
        ]));
      } else {
        panelContent.append(el('div', { class: 'card' }, [el('strong', { text: 'Gedung Utama Sudah Maksimal 8 Lantai!' })]));
      }
    } else if (subTab === 'shared') {
      const grid = el('div', { class: 'grid-cards' });
      for (const f of Object.values(E.SHARED_FACILITIES)) {
        const owned = state.sharedFacilities.includes(f.id);
        grid.append(el('div', { class: 'card' }, [
          el('div', { class: 'card-row' }, [el('strong', { text: f.label }), owned ? el('span', { class: 'pill pill-ok', text: 'Terpasang' }) : el('span', { class: 'muted', text: E.formatShortRp(f.cost) })]),
          el('p', { class: 'muted', text: f.desc }),
          !owned ? el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.cash < f.cost || (f.minFloors && state.builtFloors < f.minFloors), text: `Bangun (${E.formatShortRp(f.cost)})`, onclick: () => act(E.buySharedFacility(state, f.id), `${f.label} selesai dibangun!`) }) : null
        ]));
      }
      panelContent.append(grid);
    } else {
      const grid = el('div', { class: 'grid-cards' });
      for (const s of Object.values(E.STAFF_ROLES)) {
        const hired = state.staff.includes(s.id);
        grid.append(el('div', { class: 'card' }, [
          el('div', { class: 'card-row' }, [el('strong', { text: s.label }), el('span', { class: `pill ${hired ? 'pill-ok' : ''}`, text: hired ? 'Aktif' : `${E.formatShortRp(s.salary)}/bln` })]),
          el('p', { class: 'muted', text: s.desc }),
          el('button', { type: 'button', class: hired ? 'btn btn-danger' : 'btn btn-emerald', text: hired ? 'Berhentikan' : `Rekrut (${E.formatShortRp(s.salary)}/bln)`, onclick: () => act(E.toggleStaff(state, s.id), hired ? `${s.label} diberhentikan.` : `${s.label} mulai bekerja!`) })
        ]));
      }
      panelContent.append(grid);
    }
  }

  function renderWarungPanel() {
    const wl = E.WARUNG_LEVELS[state.warungLevel];
    panelTitle.textContent = `🏪 ${wl.label} (Level ${state.warungLevel}/3)`;

    if (state.warungLevel === 0) {
      panelContent.append(el('div', { class: 'card' }, [
        el('strong', { text: 'Buka Warung Kos di Halaman Depan!' }),
        el('p', { class: 'muted', text: 'Jual mie instan, kopi, air galon, telur, dan sabun ke anak kos serta warga gang setiap hari.' }),
        el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.cash < wl.upgradeCost, text: `Bangun Warung (${E.formatRp(wl.upgradeCost)})`, onclick: () => act(E.upgradeWarung(state), 'Warung Kos resmi buka!') })
      ]));
      return;
    }

    const next = state.warungLevel < 3 ? E.WARUNG_LEVELS[state.warungLevel + 1] : null;
    panelContent.append(el('div', { class: 'card card-row' }, [
      el('div', {}, [
        el('strong', { text: next ? `Upgrade ke ${next.label} (${E.formatShortRp(wl.upgradeCost)}, Lv ${next.minLevel})` : 'Hypermart Kos Level Maksimal' }),
        el('div', { class: 'muted', text: `Auto-Restock: ${state.warungAutoRestock || state.staff.includes('kasir') ? 'Aktif' : 'Nonaktif'}` })
      ]),
      el('div', { class: 'modal-actions' }, [
        el('button', { type: 'button', class: 'btn btn-secondary', text: state.warungAutoRestock ? 'Matikan Auto' : 'Auto-Restock', onclick: () => { state.warungAutoRestock = !state.warungAutoRestock; saveGame(); renderPanel(); } }),
        el('button', { type: 'button', class: 'btn btn-primary', text: 'Restock Semua', onclick: () => act(E.restockAllWarung(state), 'Semua rak warung terisi penuh!') }),
        next ? el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.cash < wl.upgradeCost || state.level < next.minLevel, text: 'Upgrade Toko', onclick: () => act(E.upgradeWarung(state), `Toko naik menjadi ${next.label}!`) }) : null
      ])
    ]));

    const grid = el('div', { class: 'grid-cards' });
    for (const item of Object.values(E.WARUNG_ITEMS)) {
      const stock = state.warungStock[item.id] || 0;
      const cap = item.maxStock * state.warungLevel;
      grid.append(el('div', { class: 'card' }, [
        el('div', { class: 'card-row' }, [el('strong', { text: item.label }), el('span', { class: `pill ${stock < 4 ? 'pill-bad' : 'pill-ok'}`, text: `${stock}/${cap}` })]),
        el('div', { class: 'muted', text: `Beli ${E.formatShortRp(item.buyPrice)} → Jual ${E.formatShortRp(item.sellPrice)}` }),
        el('div', { class: 'modal-actions' }, [
          el('button', { type: 'button', class: 'btn btn-secondary', disabled: stock >= cap || state.cash < item.buyPrice, text: '+1', onclick: () => act(E.buyWarungStock(state, item.id, 1)) }),
          el('button', { type: 'button', class: 'btn btn-emerald', disabled: stock >= cap || state.cash < item.buyPrice * 5, text: '+5', onclick: () => act(E.buyWarungStock(state, item.id, 5), 'Kulakan stok berhasil!') })
        ])
      ]));
    }
    panelContent.append(grid);
  }

  function renderKawasanPanel(focusPlotId) {
    panelTitle.textContent = '🗺️ Peta Kawasan, Kavling & Acara';
    const plotsToShow = focusPlotId ? [E.DISTRICT_PLOTS.find((d) => d.id === focusPlotId), ...E.DISTRICT_PLOTS.filter((d) => d.id !== focusPlotId)] : E.DISTRICT_PLOTS;
    const grid = el('div', { class: 'grid-cards' });

    for (const def of plotsToShow) {
      if (!def) continue;
      const p = state.plots.find((x) => x.id === def.id);
      const card = el('div', { class: 'card' }, [
        el('div', { class: 'card-row' }, [
          el('strong', { text: def.name }),
          el('span', { class: `pill ${p.owned ? 'pill-ok' : 'pill-warn'}`, text: p.owned ? 'Milik Kita' : `Lv ${def.minLevel} · ${E.formatShortRp(def.price)}` })
        ]),
        def.desc ? el('p', { class: 'muted', text: def.desc }) : null
      ]);

      if (!p.owned) {
        card.append(el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.level < def.minLevel || state.cash < def.price, text: `Beli Properti (${E.formatShortRp(def.price)})`, onclick: () => act(E.buyPlot(state, def.id), `${def.name} resmi dibeli!`) }));
      } else if (!def.landmark && !p.bizType) {
        const row = el('div', { class: 'tag-row' });
        for (const b of Object.values(E.BIZ_TYPES)) {
          row.append(el('button', { type: 'button', class: 'btn btn-primary', disabled: state.cash < b.cost, text: `${b.label} (${E.formatShortRp(b.cost)})`, onclick: () => act(E.buildPlotBusiness(state, def.id, b.id), `${b.label} mulai beroperasi!`) }));
        }
        card.append(row);
      } else if (p.bizType) {
        const b = E.BIZ_TYPES[p.bizType];
        const upCost = Math.round(b.cost * 0.75 * p.bizLevel);
        card.append(el('div', { class: 'muted', text: `${b.label} Lv.${p.bizLevel}/3 • Omzet ${E.formatShortRp(b.dailyBase * p.bizLevel)}/hr` }));
        if (p.bizLevel < 3) {
          card.append(el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.cash < upCost, text: `Upgrade Lv.${p.bizLevel + 1} (${E.formatShortRp(upCost)})`, onclick: () => act(E.upgradePlotBusiness(state, def.id), `${b.label} naik level!`) }));
        }
      }
      grid.append(card);
    }
    panelContent.append(el('strong', { text: 'Kavling & Landmark Sekitar' }), grid);

    // Community Events
    panelContent.append(el('strong', { text: '🎉 Acara Komunitas Kos' }));
    const evGrid = el('div', { class: 'grid-cards' });
    for (const ev of Object.values(E.EVENTS)) {
      evGrid.append(el('div', { class: 'card' }, [
        el('strong', { text: ev.label }),
        el('p', { class: 'muted', text: ev.desc }),
        el('button', { type: 'button', class: 'btn btn-amber', disabled: Boolean(state.activeEvent) || state.eventCooldown > 0 || state.cash < ev.cost, text: `Adakan (${E.formatShortRp(ev.cost)})`, onclick: () => act(E.startCommunityEvent(state, ev.id), `Acara ${ev.label} dimulai!`) })
      ]));
    }
    panelContent.append(evGrid);
  }

  function renderSahamPanel() {
    panelTitle.textContent = '📈 Bursa Saham Nusantara';
    const grid = el('div', { class: 'grid-cards' });
    for (const st of Object.values(state.stocks)) {
      const def = E.STOCK_DEFS[st.sym];
      const prev = st.history[st.history.length - 2] || st.price;
      const up = st.price >= prev;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 120 36');
      svg.setAttribute('class', 'spark');
      svg.setAttribute('aria-hidden', 'true');
      const minP = Math.min(...st.history);
      const maxP = Math.max(...st.history, minP + 1);
      const pts = st.history.map((v, i) => `${(i / (st.history.length - 1)) * 116 + 2},${34 - ((v - minP) / (maxP - minP)) * 30}`).join(' ');
      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      poly.setAttribute('fill', 'none');
      poly.setAttribute('stroke', up ? '#10b981' : '#ef4444');
      poly.setAttribute('stroke-width', '2.5');
      poly.setAttribute('points', pts);
      svg.append(poly);

      grid.append(el('div', { class: 'card' }, [
        el('div', { class: 'card-row' }, [
          el('strong', { text: `${st.sym} · ${def.name}` }),
          el('span', { class: `pill ${up ? 'pill-ok' : 'pill-bad'}`, text: E.formatRp(st.price) })
        ]),
        svg,
        el('div', { class: 'muted', text: `Punya: ${st.shares} lot • Dividen ${(def.div * 100).toFixed(1)}%/bln` }),
        el('div', { class: 'modal-actions' }, [
          el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.cash < st.price, text: 'Beli 1', onclick: () => act(E.buyStock(state, st.sym, 1)) }),
          el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.cash < st.price * 5, text: 'Beli 5', onclick: () => act(E.buyStock(state, st.sym, 5)) }),
          el('button', { type: 'button', class: 'btn btn-danger', disabled: st.shares < 1, text: 'Jual 1', onclick: () => act(E.sellStock(state, st.sym, 1)) }),
          el('button', { type: 'button', class: 'btn btn-danger', disabled: st.shares < 1, text: 'Jual Semua', onclick: () => act(E.sellStock(state, st.sym, st.shares)) })
        ])
      ]));
    }
    panelContent.append(grid);
  }

  function renderPinjamanPanel() {
    panelTitle.textContent = '🏦 Pinjaman Koperasi Kos';
    if (state.loan) {
      panelContent.append(el('div', { class: 'card' }, [
        el('strong', { text: `${state.loan.label} Aktif` }),
        el('p', { class: 'muted', text: `Sisa hutang: ${E.formatRp(state.loan.remaining)} • Cicilan: ${E.formatRp(state.loan.monthlyPay)}/bln.` }),
        el('button', { type: 'button', class: 'btn btn-emerald', disabled: state.cash < state.loan.remaining, text: `Lunasi Sekarang (${E.formatRp(state.loan.remaining)})`, onclick: () => act(E.payoffLoan(state), 'Pinjaman lunas!') })
      ]));
      return;
    }
    const grid = el('div', { class: 'grid-cards' });
    for (const tier of Object.values(E.LOAN_TIERS)) {
      grid.append(el('div', { class: 'card' }, [
        el('strong', { text: tier.label }),
        el('div', { class: 'muted', text: `Cair: ${E.formatRp(tier.principal)} • Kembali: ${E.formatRp(tier.total)} (${E.formatShortRp(tier.monthly)}/bln)` }),
        el('button', { type: 'button', class: 'btn btn-primary', disabled: state.level < tier.minLevel, text: state.level < tier.minLevel ? `Butuh Lv ${tier.minLevel}` : 'Ajukan Pinjaman', onclick: () => act(E.takeLoan(state, tier.id), 'Pinjaman cair ke kas!') })
      ]));
    }
    panelContent.append(grid);
  }

  function renderKeuanganPanel(subTab) {
    panelTitle.textContent = '💵 Laporan Keuangan Kos';
    panelContent.append(makeTabs([['ringkas', 'Ringkasan'], ['mutasi', 'Mutasi Kas']], subTab, (t) => openPanel('keuangan', t)));
    const proj = E.monthlyProjection(state);
    if (subTab === 'ringkas') {
      panelContent.append(el('div', { class: 'grid-cards' }, [
        el('div', { class: 'card' }, [el('span', { class: 'muted', text: 'Kas Tersedia' }), el('strong', { text: E.formatRp(state.cash) })]),
        el('div', { class: 'card' }, [el('span', { class: 'muted', text: 'Total Nilai Aset' }), el('strong', { text: E.formatRp(E.totalAssets(state)) })]),
        el('div', { class: 'card' }, [el('span', { class: 'muted', text: 'Pemasukan / Bln' }), el('strong', { class: 'amt-pos', text: '+' + E.formatRp(proj.rentIncome + proj.bizIncome) })]),
        el('div', { class: 'card' }, [el('span', { class: 'muted', text: 'Tagihan & Gaji / Bln' }), el('strong', { class: 'amt-neg', text: '-' + E.formatRp(proj.bills) })])
      ]));
    } else {
      for (const tx of state.ledger.slice(0, 20)) {
        panelContent.append(el('div', { class: 'ledger-item' }, [
          el('span', { text: `[Bln ${tx.month} Hr ${tx.day}] ${tx.label}` }),
          el('span', { class: tx.amount >= 0 ? 'amt-pos' : 'amt-neg', text: (tx.amount >= 0 ? '+' : '') + E.formatRp(tx.amount) })
        ]));
      }
    }
  }

  function renderPeringkatPanel() {
    panelTitle.textContent = '🏆 Peringkat Juragan Kos Sekota';
    const monthsElapsed = (state.year - 1) * 12 + state.month;
    const list = [
      { name: `${state.kosName} (${state.title} ${state.ownerName})`, assets: E.totalAssets(state), mine: true },
      ...E.RIVALS.map((rv) => ({ name: rv.name, assets: rv.baseAssets + rv.growth * monthsElapsed, mine: false }))
    ].sort((a, b) => b.assets - a.assets);

    list.forEach((item, idx) => {
      panelContent.append(el('div', { class: 'ledger-item', style: item.mine ? 'background:#fef3c7;border-color:#f59e0b;' : '' }, [
        el('strong', { text: `#${idx + 1} ${item.name}` }),
        el('strong', { text: E.formatRp(item.assets) })
      ]));
    });
  }

  function renderMisiPanel() {
    panelTitle.textContent = '🎯 Misi & Hadiah Juragan';
    for (const q of E.QUESTS) {
      const claimed = state.claimedQuests.includes(q.id);
      const done = q.check(state);
      panelContent.append(el('div', { class: 'card card-row' }, [
        el('div', {}, [
          el('strong', { text: q.title }),
          el('div', { class: 'muted', text: `${q.desc} • Hadiah: ${E.formatShortRp(q.rewardCash)} + ${q.rewardDia}💎` })
        ]),
        claimed
          ? el('span', { class: 'pill pill-ok', text: 'Diklaim' })
          : el('button', { type: 'button', class: 'btn btn-emerald', disabled: !done, text: done ? 'Klaim Hadiah' : 'Belum Selesai', onclick: () => act(E.claimQuest(state, q.id), `Hadiah misi ${q.title} diklaim!`) })
      ]));
    }
  }

  function renderDiamondPanel() {
    panelTitle.textContent = `💎 Toko Berlian Gratis (${state.diamonds} 💎)`;
    const items = [
      ['clean_all', 'Bersihkan & Perbaiki Semua Kamar', 3, 'Kebersihan & kondisi seluruh kamar langsung 100%.'],
      ['finish_build', 'Selesaikan Semua Proyek Tukang', 5, 'Renovasi & pembangunan lantai langsung rampung.'],
      ['cash_inject', 'Tukar Modal Tunai Rp 5 Juta', 4, 'Suntikan dana segar +Rp 5.000.000.'],
      ['boost_rep', 'Promosi Viral (+10 Reputasi)', 10, 'Naikkan reputasi kos secara instan.'],
      ['add_worker', `Tambah Slot Tukang (${state.maxWorkers}/4)`, 15, 'Tukang permanen +1 untuk proyek paralel.']
    ];
    const grid = el('div', { class: 'grid-cards' });
    for (const [id, lbl, cost, desc] of items) {
      grid.append(el('div', { class: 'card' }, [
        el('strong', { text: lbl }),
        el('p', { class: 'muted', text: desc }),
        el('button', { type: 'button', class: 'btn btn-amber', disabled: state.diamonds < cost, text: `Pakai ${cost} 💎`, onclick: () => { const r = E.spendDiamonds(state, id); act(r, r.msg); } })
      ]));
    }
    panelContent.append(grid);
  }

  function renderHiasPanel() {
    panelTitle.textContent = '🛋️ Hias & Tema Cat Bangunan Kos';
    const grid = el('div', { class: 'grid-cards' });
    for (const t of Object.values(E.THEMES)) {
      const unlocked = state.unlockedThemes.includes(t.id);
      const active = state.theme === t.id;
      grid.append(el('div', { class: 'card' }, [
        el('div', { class: 'card-row' }, [
          el('strong', { text: t.label }),
          el('span', { class: 'pill', style: `background:${t.trim};color:#0f172a;`, text: 'Preview' })
        ]),
        el('button', {
          type: 'button',
          class: active ? 'btn btn-secondary' : 'btn btn-emerald',
          disabled: active || (!unlocked && state.cash < t.cost),
          text: active ? 'Sedang Dipakai' : unlocked ? 'Pakai Tema' : `Buka (${E.formatShortRp(t.cost)})`,
          onclick: () => act(E.setTheme(state, t.id), `Tema ${t.label} diterapkan!`)
        })
      ]));
    }
    panelContent.append(grid);
  }

  function renderPesanPanel() {
    panelTitle.textContent = '💬 Pesan & Drama Anak Kos';
    for (const m of state.messages) {
      const card = el('div', { class: 'card' }, [
        el('div', { class: 'card-row' }, [el('strong', { text: m.title }), el('span', { class: `pill ${m.resolved ? 'pill-ok' : 'pill-bad'}`, text: m.resolved ? 'Selesai' : `Batas ${m.daysLeft} hr` })]),
        el('p', { class: 'muted', text: m.body })
      ]);
      if (!m.resolved && m.choices.length > 0) {
        card.append(el('div', { class: 'modal-actions' }, m.choices.map((c) =>
          el('button', { type: 'button', class: c.cost > 0 ? 'btn btn-emerald' : 'btn btn-secondary', disabled: c.cost > state.cash, text: c.label, onclick: () => act(E.resolveMessage(state, m.id, c.id), 'Masalah ditangani!') })
        )));
      }
      panelContent.append(card);
    }
  }

  function renderMenuPanel() {
    panelTitle.textContent = '☁️ Sync Kode Simpanan & Pengaturan';
    const code = E.exportSaveCode(state);
    const input = el('textarea', { rows: 3, placeholder: 'Tempel kode simpanan di sini untuk memuat progres...' });
    panelContent.append(
      el('div', { class: 'card' }, [
        el('strong', { text: 'Kode Simpanan Portable' }),
        el('p', { class: 'muted', text: 'Salin kode ini untuk memindahkan progres antar browser atau perangkat.' }),
        el('textarea', { rows: 3, readonly: true, text: code }),
        el('button', { type: 'button', class: 'btn btn-primary', text: 'Salin Kode Simpanan', onclick: () => { navigator.clipboard?.writeText(code); showToast('Kode simpanan disalin!'); } })
      ]),
      el('div', { class: 'card' }, [
        el('strong', { text: 'Muat dari Kode' }),
        input,
        el('div', { class: 'modal-actions' }, [
          el('button', {
            type: 'button', class: 'btn btn-emerald', text: 'Muat Kode',
            onclick: () => {
              const res = E.importSaveCode(input.value);
              if (!res.ok) return showToast(res.error);
              state = res.state;
              saveGame(); updateHud(); panelDialog.close();
              showToast('Progres berhasil dimuat!');
            }
          }),
          el('button', {
            type: 'button', class: 'btn btn-danger', text: 'Reset Game Baru',
            onclick: () => openConfirm('Mulai Ulang dari Nol?', 'Semua progres kos akan dihapus.', 'Reset Total', () => {
              localStorage.removeItem(SAVE_KEY);
              state = E.createInitialState();
              panelDialog.close(); updateHud(); setupDialog.showModal();
            })
          })
        ])
      ])
    );
  }

  // --- Camera & Canvas Interaction ---
  let dragStart = null;
  let movedDist = 0;

  function canvasCoords(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    dragStart = { x: e.clientX, y: e.clientY, panX: cam.panX, panY: cam.panY };
    movedDist = 0;
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = canvasCoords(e);
    if (dragStart) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      movedDist = Math.hypot(dx, dy);
      cam.panX = Math.max(-500, Math.min(500, dragStart.panX + dx));
      cam.panY = Math.max(-340, Math.min(340, dragStart.panY + dy));
    } else {
      hoveredTarget = E.pickMapTarget(pt.x, pt.y, state, cam);
      canvas.style.cursor = hoveredTarget ? 'pointer' : 'grab';
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (dragStart && movedDist < 6) {
      const pt = canvasCoords(e);
      const hit = E.pickMapTarget(pt.x, pt.y, state, cam);
      if (hit) {
        if (hit.type === 'room') {
          const c = E.collectMapCoins(state, 'room', hit.id);
          if (c.ok) { playTone(880, 0.1); showToast(`+ ${E.formatRp(c.amount)} Tip Kamar ${hit.id}!`); saveGame(); updateHud(); }
          else openPanel('room', 'gear', hit.id);
        } else if (hit.type === 'warung') {
          const c = E.collectMapCoins(state, 'warung');
          if (c.ok) { playTone(880, 0.1); showToast(`+ ${E.formatRp(c.amount)} dari Warung!`); saveGame(); updateHud(); }
          else openPanel('warung');
        } else if (hit.type === 'plot') {
          const c = E.collectMapCoins(state, 'plot', hit.id);
          if (c.ok) { playTone(880, 0.1); showToast(`+ ${E.formatRp(c.amount)} Setoran Kawasan!`); saveGame(); updateHud(); }
          else openPanel('kawasan', null, hit.id);
        } else if (hit.type === 'next_floor') {
          openPanel('fasilitas', 'floors');
        }
      }
    }
    dragStart = null;
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.zoom = Math.max(0.55, Math.min(1.85, cam.zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
  }, { passive: false });

  // --- Wire Controls ---
  document.getElementById('btnZoomIn').addEventListener('click', () => { cam.zoom = Math.min(1.85, cam.zoom * 1.15); });
  document.getElementById('btnZoomOut').addEventListener('click', () => { cam.zoom = Math.max(0.55, cam.zoom * 0.87); });
  document.getElementById('btnCamReset').addEventListener('click', () => { cam.panX = 0; cam.panY = 0; cam.zoom = 0.88; });

  const toggleXray = () => { state.xray = !state.xray; updateHud(); saveGame(); };
  document.getElementById('btnXrayLeft').addEventListener('click', toggleXray);
  document.getElementById('btnXrayCam').addEventListener('click', toggleXray);
  document.getElementById('btnMute').addEventListener('click', () => { state.muted = !state.muted; updateHud(); saveGame(); });
  document.getElementById('btnSync').addEventListener('click', () => openPanel('menu'));
  document.getElementById('btnBell').addEventListener('click', () => openPanel('pesan'));
  document.getElementById('eventBanner').addEventListener('click', () => openPanel('kawasan'));

  for (const btn of document.querySelectorAll('.speed-btn')) {
    btn.addEventListener('click', () => { E.setSpeed(state, Number(btn.dataset.speed)); updateHud(); saveGame(); });
  }
  for (const btn of document.querySelectorAll('.dock-btn')) {
    btn.addEventListener('click', () => openPanel(btn.dataset.tab));
  }
  for (const btn of document.querySelectorAll('[data-action]')) {
    btn.addEventListener('click', () => {
      const a = btn.dataset.action;
      if (a === 'bonus') openPanel('misi');
      else if (a === 'tukang') openPanel('fasilitas', 'floors');
      else if (a === 'peta') openPanel('kawasan');
      else if (a === 'iklan') openPanel('calon', 'ads');
      else openPanel(a);
    });
  }

  setupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(setupForm);
    E.completeSetup(state, { title: fd.get('title'), ownerName: fd.get('ownerName'), kosName: fd.get('kosName') });
    setupDialog.close();
    saveGame();
    updateHud();
    showToast(`Selamat datang, ${state.title} ${state.ownerName}!`);
  });

  // --- Loop ---
  let lastFrame = performance.now();
  let lastSave = performance.now();
  let lastHudHour = -1;

  function tick(now) {
    const dt = now - lastFrame;
    lastFrame = now;

    if (state.setupDone && !panelDialog.open && !confirmDialog.open) {
      const days = E.advanceTime(state, dt);
      if (days > 0) {
        updateHud();
        if (state.bankrupt) {
          openConfirm('Kas Bangkrut!', 'Saldo kas di bawah -Rp 5jt. Ambil Pinjaman Mikro Koperasi agar kos tetap berjalan?', 'Pinjam Rp 5jt', () => act(E.takeLoan(state, 'mikro'), 'Pinjaman koperasi cair!'));
        }
      } else if (Math.floor(state.hour) !== lastHudHour) {
        lastHudHour = Math.floor(state.hour);
        updateHud();
      }
    }

    if (now - lastSave > 4000) { lastSave = now; saveGame(); }
    R.render(ctx, canvas, cam, state, hoveredTarget, now);
    requestAnimationFrame(tick);
  }

  updateHud();
  if (!state.setupDone) setupDialog.showModal();
  requestAnimationFrame(tick);
})();
