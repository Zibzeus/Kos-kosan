(function (root) {
  'use strict';

  const E = root.KostEngine;

  function drawPoly(ctx, pts, fill, stroke = null, lw = 1) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }

  function isoBox(ctx, cam, gx0, gy0, gz0, gx1, gy1, h, topCol, leftCol, rightCol, stroke = 'rgba(15,23,42,0.22)', lw = 1) {
    const p00t = E.isoToScreen(gx0, gy0, gz0 + h, cam);
    const p10t = E.isoToScreen(gx1, gy0, gz0 + h, cam);
    const p11t = E.isoToScreen(gx1, gy1, gz0 + h, cam);
    const p01t = E.isoToScreen(gx0, gy1, gz0 + h, cam);
    const p10b = E.isoToScreen(gx1, gy0, gz0, cam);
    const p11b = E.isoToScreen(gx1, gy1, gz0, cam);
    const p01b = E.isoToScreen(gx0, gy1, gz0, cam);

    drawPoly(ctx, [p01t, p11t, p11b, p01b], leftCol, stroke, lw);
    drawPoly(ctx, [p10t, p11t, p11b, p10b], rightCol, stroke, lw);
    drawPoly(ctx, [p00t, p10t, p11t, p01t], topCol, stroke, lw);
  }

  function drawHouse(ctx, cam, gx0, gy0, w, d, wallH, roofCol, roofDark) {
    const gx1 = gx0 + w;
    const gy1 = gy0 + d;
    isoBox(ctx, cam, gx0, gy0, 0, gx1, gy1, wallH, '#f8fafc', '#f1f5f9', '#cbd5e1', 'rgba(30,41,59,0.28)', 1);
    // Pitched roof ridge along X
    const midY = (gy0 + gy1) * 0.5;
    const p00 = E.isoToScreen(gx0 - 0.05, gy0 - 0.05, wallH, cam);
    const p10 = E.isoToScreen(gx1 + 0.05, gy0 - 0.05, wallH, cam);
    const p11 = E.isoToScreen(gx1 + 0.05, gy1 + 0.05, wallH, cam);
    const p01 = E.isoToScreen(gx0 - 0.05, gy1 + 0.05, wallH, cam);
    const r0 = E.isoToScreen(gx0 + 0.1, midY, wallH + 14, cam);
    const r1 = E.isoToScreen(gx1 - 0.1, midY, wallH + 14, cam);

    drawPoly(ctx, [p01, p11, r1, r0], roofCol, 'rgba(15,23,42,0.25)', 1);
    drawPoly(ctx, [p00, p10, r1, r0], roofDark, 'rgba(15,23,42,0.25)', 1);
    drawPoly(ctx, [p10, p11, r1], roofDark, 'rgba(15,23,42,0.25)', 1);
  }

  function drawTree(ctx, cam, gx, gy, gz = 0, scale = 1) {
    const z = (cam.zoom || 1) * scale;
    const base = E.isoToScreen(gx, gy, gz, cam);
    const crown = E.isoToScreen(gx, gy, gz + 16 * scale, cam);
    ctx.fillStyle = 'rgba(15,23,42,0.14)';
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 2 * z, 9 * z, 5 * z, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = Math.max(2, 3.2 * z);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(crown.x, crown.y + 4 * z);
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(crown.x, crown.y, 10 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(crown.x - 3 * z, crown.y - 3 * z, 6 * z, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPill(ctx, x, y, text, bg, fg = '#ffffff', zoom = 1, border = null) {
    const fontSize = Math.max(9, Math.round(10.5 * zoom));
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const padX = 8 * zoom;
    const w = ctx.measureText(text).width + padX * 2;
    const h = 18 * zoom;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x - w * 0.5, y - h * 0.5, w, h, 9 * zoom);
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = Math.max(1, 1.5 * zoom);
      ctx.stroke();
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
  }

  function drawMotor(ctx, cam, gx, gy, gz, color) {
    isoBox(ctx, cam, gx, gy, gz, gx + 0.34, gy + 0.16, 7, color, '#334155', '#1e293b', 'rgba(0,0,0,0.25)', 0.8);
    const w1 = E.isoToScreen(gx + 0.06, gy + 0.08, gz, cam);
    const w2 = E.isoToScreen(gx + 0.28, gy + 0.08, gz, cam);
    ctx.fillStyle = '#0f172a';
    for (const w of [w1, w2]) {
      ctx.beginPath();
      ctx.arc(w.x, w.y, 2.5 * cam.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawNeighborhood(ctx, cam, state, timeSec) {
    // Ground diamond covering whole neighborhood
    const g0 = E.isoToScreen(-6.5, -5.0, 0, cam);
    const g1 = E.isoToScreen(8.5, -5.0, 0, cam);
    const g2 = E.isoToScreen(8.5, 6.8, 0, cam);
    const g3 = E.isoToScreen(-6.5, 6.8, 0, cam);
    drawPoly(ctx, [g0, g1, g2, g3], '#9fe07d');

    // Yard blocks & Taman Warga grass
    drawPoly(ctx, [
      E.isoToScreen(-3.6, 2.5, 0, cam),
      E.isoToScreen(-1.6, 2.5, 0, cam),
      E.isoToScreen(-1.6, 4.9, 0, cam),
      E.isoToScreen(-3.6, 4.9, 0, cam)
    ], '#86efac', '#4ade80', 1);

    // Taman Warga mini court
    drawPoly(ctx, [
      E.isoToScreen(-1.1, 4.1, 0.5, cam),
      E.isoToScreen(1.3, 4.1, 0.5, cam),
      E.isoToScreen(1.3, 5.4, 0.5, cam),
      E.isoToScreen(-1.1, 5.4, 0.5, cam)
    ], '#fde68a', '#f59e0b', 1.2);

    // River on the right (gx 5.75 .. 6.45)
    const r0 = E.isoToScreen(5.75, -4.5, -1, cam);
    const r1 = E.isoToScreen(6.45, -4.5, -1, cam);
    const r2 = E.isoToScreen(6.45, 6.5, -1, cam);
    const r3 = E.isoToScreen(5.75, 6.5, -1, cam);
    drawPoly(ctx, [r0, r1, r2, r3], '#38bdf8', '#0284c7', 1);

    // Animated water ripples
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1, 1.4 * cam.zoom);
    for (let i = 0; i < 6; i++) {
      const wy = -3 + ((i * 1.6 + timeSec * 0.45) % 8.5);
      const a = E.isoToScreen(5.9, wy, 0, cam);
      const b = E.isoToScreen(6.25, wy + 0.3, 0, cam);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    // Diagonal Main Road (BLOK A · KOS UTAMA) gy: 2.8 .. 3.65
    drawPoly(ctx, [
      E.isoToScreen(-6.2, 2.8, 0, cam),
      E.isoToScreen(8.2, 2.8, 0, cam),
      E.isoToScreen(8.2, 3.65, 0, cam),
      E.isoToScreen(-6.2, 3.65, 0, cam)
    ], '#334155', '#1e293b', 1);

    // Cross Road (PEREMPATAN) gx: 3.55 .. 4.15
    drawPoly(ctx, [
      E.isoToScreen(3.55, -4.5, 0, cam),
      E.isoToScreen(4.15, -4.5, 0, cam),
      E.isoToScreen(4.15, 6.2, 0, cam),
      E.isoToScreen(3.55, 6.2, 0, cam)
    ], '#334155', '#1e293b', 1);

    // Dashed road centerlines
    ctx.strokeStyle = 'rgba(248,250,252,0.65)';
    ctx.lineWidth = Math.max(1, 1.5 * cam.zoom);
    ctx.setLineDash([6 * cam.zoom, 6 * cam.zoom]);
    const rl0 = E.isoToScreen(-5.5, 3.22, 0.3, cam);
    const rl1 = E.isoToScreen(7.5, 3.22, 0.3, cam);
    ctx.beginPath(); ctx.moveTo(rl0.x, rl0.y); ctx.lineTo(rl1.x, rl1.y); ctx.stroke();
    const cl0 = E.isoToScreen(3.85, -4.0, 0.3, cam);
    const cl1 = E.isoToScreen(3.85, 5.8, 0.3, cam);
    ctx.beginPath(); ctx.moveTo(cl0.x, cl0.y); ctx.lineTo(cl1.x, cl1.y); ctx.stroke();
    ctx.setLineDash([]);

    // Moving vehicles (yellow angkot & blue sedan)
    const carX = -4.5 + ((timeSec * 0.7) % 10.5);
    isoBox(ctx, cam, carX, 2.94, 0.5, carX + 0.48, 3.18, 12, '#facc15', '#eab308', '#ca8a04', '#713f12', 1);
    const carX2 = 6.0 - ((timeSec * 0.55) % 10.5);
    isoBox(ctx, cam, carX2, 3.32, 0.5, carX2 + 0.44, 3.56, 10, '#60a5fa', '#3b82f6', '#2563eb', '#1e3a8a', 1);

    // Surrounding Kampung Houses & SD Negeri 07 (back & left)
    drawHouse(ctx, cam, -4.1, -2.5, 1.1, 1.0, 22, '#ef4444', '#b91c1c');
    drawHouse(ctx, cam, -4.1, -1.1, 1.1, 1.0, 20, '#0ea5e9', '#0369a1');
    drawHouse(ctx, cam, -4.1, 0.3, 1.1, 1.0, 24, '#f97316', '#c2410c');
    drawHouse(ctx, cam, -2.6, 3.95, 1.3, 1.05, 22, '#dc2626', '#991b1b'); // SD Negeri 07
    drawHouse(ctx, cam, 3.4, -3.2, 1.0, 0.95, 22, '#14b8a6', '#0f766e');
    drawHouse(ctx, cam, 4.4, -3.3, 1.1, 1.0, 24, '#e11d48', '#be123c');
    drawHouse(ctx, cam, 4.4, 3.95, 1.2, 1.0, 22, '#f59e0b', '#d97706');

    // Neighborhood Trees
    for (const [tx, ty] of [[-2.7, 2.5], [-1.3, 3.9], [0.2, 4.0], [1.7, 4.3], [2.9, 4.0], [5.1, 0.4], [6.6, -1.5], [6.8, 2.3], [0.5, -2.3]]) {
      drawTree(ctx, cam, tx, ty);
    }

    // Street & Landmark Pills (positioned clear of Kos building & UI rails)
    const pBlokA = E.isoToScreen(0.75, 3.35, 2, cam);
    drawPill(ctx, pBlokA.x, pBlokA.y, 'BLOK A · KOS UTAMA', '#4338ca', '#fff', cam.zoom * 0.86);
    const pPer = E.isoToScreen(3.85, 4.15, 2, cam);
    drawPill(ctx, pPer.x, pPer.y, 'PEREMPATAN', '#4338ca', '#fff', cam.zoom * 0.82);
    const pSD = E.isoToScreen(-1.95, 4.45, 34, cam);
    drawPill(ctx, pSD.x, pSD.y, 'SD NEGERI 07', '#dc2626', '#fff', cam.zoom * 0.88);
    const pTaman = E.isoToScreen(0.2, 4.85, 10, cam);
    drawPill(ctx, pTaman.x, pTaman.y, 'TAMAN WARGA', '#16a34a', '#fff', cam.zoom * 0.88);
  }

  function drawPlotsAndCoins(ctx, cam, state, hoveredTarget, timeSec) {
    for (const def of E.DISTRICT_PLOTS) {
      const p = state.plots.find((x) => x.id === def.id);
      const isHover = hoveredTarget && hoveredTarget.type === 'plot' && hoveredTarget.id === def.id;
      const cx = (def.gx0 + def.gx1) * 0.5;
      const cy = (def.gy0 + def.gy1) * 0.5;

      if (!p || !p.owned) {
        // Vacant grassy lot with yellow DIJUAL sign
        isoBox(ctx, cam, def.gx0, def.gy0, 0, def.gx1, def.gy1, 3, '#bbf7d0', '#86efac', '#4ade80', isHover ? '#f59e0b' : 'rgba(22,101,52,0.35)', isHover ? 2.2 : 1);
        const signPt = E.isoToScreen(cx, cy, 18, cam);
        if (def.id === 'plot_jembatan') {
          drawPill(ctx, signPt.x, signPt.y, `🔒 JEMBATAN · LV ${def.minLevel} · ${E.formatShortRp(def.price)}`, '#0f172a', '#fde047', cam.zoom * 0.85);
        } else if (def.id === 'plot_menara') {
          drawPill(ctx, signPt.x, signPt.y, `● MENARA RAYA · ${E.formatShortRp(def.price)}`, '#78350f', '#fef08a', cam.zoom * 0.85);
        } else {
          drawPill(ctx, signPt.x, signPt.y, `DIJUAL · ${def.name} · ${E.formatShortRp(def.price)}`, '#facc15', '#1e293b', cam.zoom * 0.82, '#ca8a04');
        }
      } else {
        // Owned Landmark or Business Building
        if (def.id === 'plot_menara') {
          isoBox(ctx, cam, def.gx0, def.gy0, 0, def.gx1, def.gy1, 95, '#38bdf8', '#0284c7', '#0369a1', isHover ? '#facc15' : '#0f172a', isHover ? 2.5 : 1);
          const pt = E.isoToScreen(cx, cy, 105, cam);
          drawPill(ctx, pt.x, pt.y, '🏢 MENARA RAYA', '#0f172a', '#4ade80', cam.zoom * 0.9);
        } else if (def.id === 'plot_jembatan') {
          // Span bridge over river (gx 5.65..6.65)
          isoBox(ctx, cam, 5.65, 0.35, 0, 6.65, 1.15, 12, '#cbd5e1', '#94a3b8', '#64748b', '#1e293b', 1.2);
          isoBox(ctx, cam, def.gx0, def.gy0, 0, def.gx1, def.gy1, 8, '#fde68a', '#f59e0b', '#d97706');
          const pt = E.isoToScreen(6.25, 0.75, 24, cam);
          drawPill(ctx, pt.x, pt.y, '🌉 PULAU WISATA (+25%)', '#0284c7', '#fff', cam.zoom * 0.88);
        } else if (!p.bizType) {
          isoBox(ctx, cam, def.gx0, def.gy0, 0, def.gx1, def.gy1, 4, '#dcfce7', '#86efac', '#4ade80', isHover ? '#f59e0b' : '#15803d', 1.5);
          const pt = E.isoToScreen(cx, cy, 16, cam);
          drawPill(ctx, pt.x, pt.y, `MILIK KITA · Bangun Usaha`, '#16a34a', '#fff', cam.zoom * 0.85);
        } else {
          const biz = E.BIZ_TYPES[p.bizType];
          const h = 24 + p.bizLevel * 10;
          isoBox(ctx, cam, def.gx0, def.gy0, 0, def.gx1, def.gy1, h, '#fffbeb', '#fde68a', biz.color, isHover ? '#f59e0b' : '#1e293b', isHover ? 2.2 : 1);
          isoBox(ctx, cam, def.gx0 - 0.05, def.gy0 - 0.05, h, def.gx1 + 0.05, def.gy1 + 0.05, 6, biz.color, '#1e293b', '#0f172a');
          const pt = E.isoToScreen(cx, cy, h + 16, cam);
          drawPill(ctx, pt.x, pt.y, `${biz.label} Lv.${p.bizLevel}`, '#0f172a', '#fff', cam.zoom * 0.84);
        }

        if (p.mapCoins > 0) {
          const bob = Math.sin(timeSec * 5) * 4 * cam.zoom;
          const cp = E.isoToScreen(cx, cy, 52, cam);
          drawPill(ctx, cp.x, cp.y + bob, `🪙 ${E.formatShortRp(p.mapCoins)}`, '#f59e0b', '#fff', cam.zoom * 0.85, '#fff');
        }
      }
    }
  }

  function drawWarung(ctx, cam, state, hoveredTarget, timeSec) {
    const r = E.warungGridRect();
    const isHover = hoveredTarget && hoveredTarget.type === 'warung';
    const cx = (r.gx0 + r.gx1) * 0.5;
    const cy = (r.gy0 + r.gy1) * 0.5;

    if (state.warungLevel === 0) {
      isoBox(ctx, cam, r.gx0, r.gy0, 0, r.gx1, r.gy1, 3, '#bbf7d0', '#86efac', '#4ade80', isHover ? '#f59e0b' : '#16a34a', isHover ? 2.2 : 1);
      const pt = E.isoToScreen(cx, cy, 14, cam);
      drawPill(ctx, pt.x, pt.y, '🏪 Buka Warung', '#facc15', '#1e293b', cam.zoom * 0.85, '#ca8a04');
    } else {
      const colors = [null, '#ef4444', '#2563eb', '#7c3aed'];
      const topCol = colors[state.warungLevel];
      const h = 22 + state.warungLevel * 5;
      isoBox(ctx, cam, r.gx0, r.gy0, 0, r.gx1, r.gy1, h, '#fff7ed', '#fed7aa', '#fdba74', isHover ? '#f59e0b' : '#1e293b', isHover ? 2.2 : 1);
      // Striped awning roof
      isoBox(ctx, cam, r.gx0 - 0.08, r.gy0 - 0.08, h, r.gx1 + 0.08, r.gy1 + 0.08, 7, topCol, '#ffffff', '#dc2626', '#1e293b', 1);
      const pt = E.isoToScreen(cx, r.gy1 + 0.12, 8, cam);
      drawPill(ctx, pt.x, pt.y, E.WARUNG_LEVELS[state.warungLevel].label, topCol, '#fff', cam.zoom * 0.82);

      if (state.warungCoins > 0) {
        const bob = Math.sin(timeSec * 5 + 1) * 4 * cam.zoom;
        const cp = E.isoToScreen(cx, cy, h + 24, cam);
        drawPill(ctx, cp.x, cp.y + bob, `🪙 ${E.formatShortRp(state.warungCoins)}`, '#f59e0b', '#fff', cam.zoom * 0.82, '#fff');
      }
    }
  }

  function drawRoomInterior(ctx, cam, r, state, hoveredTarget, timeSec) {
    const rect = E.roomGridRect(r);
    const { gx0, gy0, gx1, gy1, gz } = rect;
    const isHover = hoveredTarget && hoveredTarget.type === 'room' && hoveredTarget.id === r.id;

    const floorCol = r.status === 'gudang' ? '#cbd5e1' : r.status === 'renovating' ? '#fef08a' : r.status === 'occupied' ? '#fffbeb' : '#fef3c7';
    isoBox(ctx, cam, gx0, gy0, gz, gx1, gy1, 4, floorCol, '#cbd5e1', '#94a3b8');

    // Cutaway back walls
    const wallH = 38;
    const p00b = E.isoToScreen(gx0, gy0, gz + 4, cam);
    const p10b = E.isoToScreen(gx1, gy0, gz + 4, cam);
    const p01b = E.isoToScreen(gx0, gy1, gz + 4, cam);
    const p00t = E.isoToScreen(gx0, gy0, gz + wallH, cam);
    const p10t = E.isoToScreen(gx1, gy0, gz + wallH, cam);
    const p01t = E.isoToScreen(gx0, gy1, gz + wallH, cam);
    drawPoly(ctx, [p00b, p10b, p10t, p00t], '#f8fafc', '#cbd5e1');
    drawPoly(ctx, [p00b, p01b, p01t, p00t], '#e2e8f0', '#cbd5e1');

    if (r.status === 'gudang') {
      isoBox(ctx, cam, gx0 + 0.18, gy0 + 0.18, gz + 4, gx0 + 0.52, gy0 + 0.52, 14, '#d97706', '#b45309', '#92400e');
      isoBox(ctx, cam, gx0 + 0.55, gy0 + 0.45, gz + 4, gx0 + 0.85, gy0 + 0.78, 11, '#eab308', '#ca8a04', '#a16207');
    } else if (r.status === 'renovating') {
      isoBox(ctx, cam, gx0 + 0.2, gy0 + 0.2, gz + 4, gx0 + 0.78, gy0 + 0.78, 12, '#fbbf24', '#f59e0b', '#d97706');
    } else {
      if (r.slots.kasur > 0) {
        isoBox(ctx, cam, gx0 + 0.1, gy0 + 0.12, gz + 4, gx0 + 0.56, gy0 + 0.46, 9, '#ffffff', '#cbd5e1', '#94a3b8');
        isoBox(ctx, cam, gx0 + 0.12, gy0 + 0.14, gz + 13, gx0 + 0.26, gy0 + 0.44, 3, '#fb7185', '#e11d48', '#be123c');
      }
      if (r.slots.lemari > 0) {
        isoBox(ctx, cam, gx0 + 0.1, gy0 + 0.55, gz + 4, gx0 + 0.34, gy0 + 0.85, 20, '#b45309', '#92400e', '#78350f');
      }
      if (r.slots.meja > 0) {
        isoBox(ctx, cam, gx0 + 0.64, gy0 + 0.12, gz + 4, gx0 + 0.94, gy0 + 0.36, 12, '#a16207', '#854d0e', '#713f12');
      }
      if (r.slots.km_dalam > 0) {
        isoBox(ctx, cam, gx0 + 0.65, gy0 + 0.65, gz + 4, gx0 + 0.98, gy0 + 0.98, 22, '#bae6fd', '#7dd3fc', '#38bdf8');
      }
      if (r.slots.ac > 0) {
        isoBox(ctx, cam, gx0 + 0.35, gy0 + 0.02, gz + 25, gx0 + 0.7, gy0 + 0.12, 7, '#ffffff', '#e2e8f0', '#cbd5e1');
      }
      if (r.slots.wifi > 0) {
        const wp = E.isoToScreen(gx0 + 0.85, gy0 + 0.2, gz + 20, cam);
        ctx.fillStyle = '#16a34a';
        ctx.beginPath(); ctx.arc(wp.x, wp.y, 3.5 * cam.zoom, 0, Math.PI * 2); ctx.fill();
      }
    }

    if (r.status === 'occupied' && r.tenant) {
      const bob = Math.sin(timeSec * 3 + r.slot) * 0.05;
      const tp = E.isoToScreen(gx0 + 0.52 + bob, gy0 + 0.56, gz + 13, cam);
      ctx.fillStyle = r.tenant.avatarColor;
      ctx.beginPath(); ctx.arc(tp.x, tp.y, 6 * cam.zoom, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.arc(tp.x, tp.y - 7 * cam.zoom, 4.4 * cam.zoom, 0, Math.PI * 2); ctx.fill();
    }

    if (isHover) {
      const p0 = E.isoToScreen(gx0, gy0, gz + wallH, cam);
      const p1 = E.isoToScreen(gx1, gy0, gz + wallH, cam);
      const p2 = E.isoToScreen(gx1, gy1, gz + wallH, cam);
      const p3 = E.isoToScreen(gx0, gy1, gz + wallH, cam);
      drawPoly(ctx, [p0, p1, p2, p3], 'rgba(251,191,36,0.2)', '#f59e0b', 2.2);
    }
  }

  function drawExteriorFloor(ctx, cam, floor, state, theme, isNight) {
    const gz = (floor - 1) * E.FLOOR_Z;
    const floorRooms = state.rooms.filter((r) => r.floor === floor);
    const wallH = E.FLOOR_Z - 10;

    // Main exterior shell (gx: 0..3.35, gy: 0..2.2)
    isoBox(ctx, cam, 0, 0, gz, 3.35, 2.2, wallH, theme.wall, theme.wall, '#e2e8f0', 'rgba(15,23,42,0.32)', 1.2);

    // Bright signature horizontal trim slab at floor top!
    isoBox(ctx, cam, -0.05, -0.05, gz + wallH, 3.4, 2.25, 8, theme.trim, theme.trim, theme.trimDark, 'rgba(15,23,42,0.28)', 1);

    // Front corridor & unit doors/windows along gy = 2.2 (left-facing)
    for (let i = 0; i < 3; i++) {
      const x0 = 0.2 + i * 1.05;
      const room = floorRooms[3 + i];
      const winCol = isNight && room && room.status === 'occupied' ? '#fde047' : '#38bdf8';
      // Window
      const w0 = E.isoToScreen(x0, 2.205, gz + 16, cam);
      const w1 = E.isoToScreen(x0 + 0.45, 2.205, gz + 16, cam);
      const w2 = E.isoToScreen(x0 + 0.45, 2.205, gz + 34, cam);
      const w3 = E.isoToScreen(x0, 2.205, gz + 34, cam);
      drawPoly(ctx, [w0, w1, w2, w3], winCol, '#1e293b', 1);

      // Door
      const d0 = E.isoToScreen(x0 + 0.52, 2.205, gz + 2, cam);
      const d1 = E.isoToScreen(x0 + 0.85, 2.205, gz + 2, cam);
      const d2 = E.isoToScreen(x0 + 0.85, 2.205, gz + 32, cam);
      const d3 = E.isoToScreen(x0 + 0.52, 2.205, gz + 32, cam);
      drawPoly(ctx, [d0, d1, d2, d3], '#b45309', '#78350f', 1);

      // Exterior AC condenser if installed
      if (room && (room.slots.ac || 0) >= 2) {
        isoBox(ctx, cam, x0 + 0.05, 2.2, gz + 22, x0 + 0.28, 2.34, 10, '#ffffff', '#e2e8f0', '#cbd5e1', '#475569', 0.8);
      }
      // Hanging laundry on occupied front units
      if (room && room.status === 'occupied') {
        const l0 = E.isoToScreen(x0 + 0.1, 2.28, gz + 11, cam);
        const l1 = E.isoToScreen(x0 + 0.26, 2.28, gz + 11, cam);
        const l2 = E.isoToScreen(x0 + 0.26, 2.28, gz + 3, cam);
        const l3 = E.isoToScreen(x0 + 0.1, 2.28, gz + 3, cam);
        drawPoly(ctx, [l0, l1, l2, l3], i % 2 === 0 ? '#ef4444' : '#3b82f6', '#1e293b', 0.7);
      }
    }

    // Side corridor windows along gx = 3.35 (right-facing)
    for (let j = 0; j < 2; j++) {
      const y0 = 0.25 + j * 0.95;
      const room = floorRooms[j * 3 + 2];
      const winCol = isNight && room && room.status === 'occupied' ? '#fde047' : '#38bdf8';
      const w0 = E.isoToScreen(3.355, y0, gz + 15, cam);
      const w1 = E.isoToScreen(3.355, y0 + 0.6, gz + 15, cam);
      const w2 = E.isoToScreen(3.355, y0 + 0.6, gz + 34, cam);
      const w3 = E.isoToScreen(3.355, y0, gz + 34, cam);
      drawPoly(ctx, [w0, w1, w2, w3], winCol, '#1e293b', 1);
    }

    // Balcony railing on front edge (floors >= 2)
    if (floor >= 2) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = Math.max(1.2, 1.8 * cam.zoom);
      const r0 = E.isoToScreen(0, 2.26, gz + 14, cam);
      const r1 = E.isoToScreen(3.35, 2.26, gz + 14, cam);
      ctx.beginPath(); ctx.moveTo(r0.x, r0.y); ctx.lineTo(r1.x, r1.y); ctx.stroke();
    }

    // External zigzag metal staircase on left wall (gx = -0.18)
    if (floor >= 2 || state.builtFloors >= 2) {
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = Math.max(1.5, 2.2 * cam.zoom);
      const s0 = E.isoToScreen(-0.08, 0.35, gz, cam);
      const s1 = E.isoToScreen(-0.08, 1.75, gz + E.FLOOR_Z * 0.5, cam);
      const s2 = E.isoToScreen(-0.08, 0.35, gz + E.FLOOR_Z, cam);
      ctx.beginPath(); ctx.moveTo(s0.x, s0.y); ctx.lineTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
    }
  }

  function drawMainKos(ctx, cam, state, hoveredTarget, timeSec) {
    const theme = E.THEMES[state.theme] || E.THEMES.mint;
    const isNight = state.hour >= 18.5 || state.hour < 5.5;

    // Paved front courtyard + gate
    isoBox(ctx, cam, -0.35, -0.25, 0, 3.38, 2.65, 2, '#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b', 1);
    // Perimeter fence
    isoBox(ctx, cam, -0.35, 2.58, 0, 1.25, 2.66, 12, '#475569', '#334155', '#1e293b');
    isoBox(ctx, cam, 2.05, 2.58, 0, 3.38, 2.66, 12, '#475569', '#334155', '#1e293b');

    // Parked motorcycles in courtyard
    const occCount = state.rooms.filter((r) => r.status === 'occupied').length;
    const motorCount = Math.min(4, Math.max(1, occCount + (state.sharedFacilities.includes('parkir') ? 1 : 0)));
    const mCols = ['#ef4444', '#0ea5e9', '#10b981', '#f59e0b'];
    for (let m = 0; m < motorCount; m++) {
      drawMotor(ctx, cam, 0.2 + m * 0.62, 2.34, 2, mCols[m % mCols.length]);
    }

    // Shared facility props in yard
    if (state.sharedFacilities.includes('taman')) {
      drawTree(ctx, cam, -0.25, 0.5, 2, 0.85);
      isoBox(ctx, cam, -0.32, 1.4, 2, -0.02, 1.8, 12, '#fb923c', '#ea580c', '#c2410c');
    }

    if (state.xray) {
      // X-Ray cutaway mode: draw rooms interior back-to-front per floor
      const ordered = [...state.rooms].sort((a, b) => {
        if (a.floor !== b.floor) return a.floor - b.floor;
        return (a.slot % 3 + Math.floor(a.slot / 3)) - (b.slot % 3 + Math.floor(b.slot / 3));
      });
      for (const r of ordered) drawRoomInterior(ctx, cam, r, state, hoveredTarget, timeSec);
    } else {
      // 1:1 Reference Exterior Multi-Story Stack
      for (let f = 1; f <= state.builtFloors; f++) {
        drawExteriorFloor(ctx, cam, f, state, theme, isNight);
      }
      // Rooftop terrace + water tank (toren)
      const topZ = state.builtFloors * E.FLOOR_Z;
      isoBox(ctx, cam, 0.15, 0.15, topZ, 3.2, 2.05, 3, '#cbd5e1', '#94a3b8', '#64748b');
      isoBox(ctx, cam, 2.45, 0.35, topZ + 3, 2.85, 0.75, 16, '#38bdf8', '#0284c7', '#0369a1');
    }

    // Ghost wireframe next floor (up to 8)
    if (state.builtFloors < 8) {
      const nextF = state.builtFloors + 1;
      const gz = state.builtFloors * E.FLOOR_Z;
      const isGhostHover = hoveredTarget && hoveredTarget.type === 'next_floor';
      const p00b = E.isoToScreen(0, 0, gz, cam);
      const p10b = E.isoToScreen(3.35, 0, gz, cam);
      const p11b = E.isoToScreen(3.35, 2.2, gz, cam);
      const p01b = E.isoToScreen(0, 2.2, gz, cam);
      const p00t = E.isoToScreen(0, 0, gz + E.FLOOR_Z - 6, cam);
      const p10t = E.isoToScreen(3.35, 0, gz + E.FLOOR_Z - 6, cam);
      const p11t = E.isoToScreen(3.35, 2.2, gz + E.FLOOR_Z - 6, cam);
      const p01t = E.isoToScreen(0, 2.2, gz + E.FLOOR_Z - 6, cam);

      ctx.save();
      ctx.setLineDash([4 * cam.zoom, 4 * cam.zoom]);
      drawPoly(ctx, [p01b, p11b, p11t, p01t], isGhostHover ? 'rgba(250,204,21,0.18)' : 'rgba(255,255,255,0.22)', isGhostHover ? '#f59e0b' : 'rgba(51,65,85,0.55)', 1.2);
      drawPoly(ctx, [p10b, p11b, p11t, p10t], isGhostHover ? 'rgba(250,204,21,0.14)' : 'rgba(255,255,255,0.16)', isGhostHover ? '#f59e0b' : 'rgba(51,65,85,0.55)', 1.2);
      drawPoly(ctx, [p00t, p10t, p11t, p01t], 'rgba(255,255,255,0.12)', isGhostHover ? '#f59e0b' : 'rgba(51,65,85,0.55)', 1.2);
      ctx.restore();

      const ghostCenter = E.isoToScreen(1.65, 1.1, gz + 24, cam);
      if (state.buildingFloor) {
        const pct = Math.round(((state.buildingFloor.totalDays - state.buildingFloor.daysLeft) / state.buildingFloor.totalDays) * 100);
        drawPill(ctx, ghostCenter.x, ghostCenter.y, `● Membangun lantai ${state.buildingFloor.floor} ${pct}%`, '#0f172a', '#4ade80', cam.zoom * 0.9);
      } else {
        drawPill(ctx, ghostCenter.x, ghostCenter.y, `TERKUNCI · LANTAI ${nextF}`, 'rgba(15,23,42,0.84)', '#f8fafc', cam.zoom * 0.88);
      }
    }

    // Yellow rooftop banner: TERIMA KOS / KOS NAME
    const signZ = (state.builtFloors < 8 ? (state.builtFloors + 1) : state.builtFloors) * E.FLOOR_Z + 12;
    const sp = E.isoToScreen(1.65, 1.1, signZ, cam);
    const labelText = `TERIMA KOS · ${state.kosName.toUpperCase()}`;
    drawPill(ctx, sp.x, sp.y, labelText, '#facc15', '#1e293b', cam.zoom * 0.95, '#ca8a04');

    // Top-layer floating room badges / alert indicators (X-Ray mode or active alerts)
    for (const r of state.rooms) {
      const rect = E.roomGridRect(r);
      const hasMsg = state.messages.some((m) => !m.resolved && m.roomId === r.id);
      const needsAlert = r.brokenFacility || (r.tenant && r.tenant.arrears > 0) || hasMsg || r.mapCoins > 0;
      if (state.xray || needsAlert) {
        const pt = E.isoToScreen((rect.gx0 + rect.gx1) * 0.5, rect.gy1, rect.gz + (state.xray ? 12 : 24), cam);
        if (state.xray) {
          const bg = r.status === 'gudang' ? '#475569' : r.status === 'occupied' ? '#10b981' : r.status === 'renovating' ? '#f59e0b' : '#0284c7';
          drawPill(ctx, pt.x, pt.y, r.id, bg, '#fff', cam.zoom * 0.8);
        }
        if (needsAlert) {
          const bob = Math.sin(timeSec * 6 + r.slot) * 3 * cam.zoom;
          const ap = E.isoToScreen((rect.gx0 + rect.gx1) * 0.5, (rect.gy0 + rect.gy1) * 0.5, rect.gz + 44, cam);
          const icon = r.mapCoins > 0 ? '🪙' : (r.tenant && r.tenant.arrears > 0) ? '💸' : r.brokenFacility ? '🔧' : '💬';
          ctx.font = `${Math.round(15 * cam.zoom)}px system-ui`;
          ctx.textAlign = 'center';
          ctx.fillText(icon, ap.x, ap.y + bob);
        }
      }
    }
  }

  function render(ctx, canvas, cam, state, hoveredTarget, nowMs) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cam.cx = w * 0.49;
    cam.cy = h * 0.51;

    // Bright tropical sky backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (state.hour >= 18.5 || state.hour < 5.5) {
      sky.addColorStop(0, '#1e293b'); sky.addColorStop(1, '#334155');
    } else if (state.hour >= 16.5) {
      sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(1, '#fed7aa');
    } else {
      sky.addColorStop(0, '#7dd3fc'); sky.addColorStop(1, '#bae6fd');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const timeSec = nowMs * 0.001;
    drawNeighborhood(ctx, cam, state, timeSec);
    drawPlotsAndCoins(ctx, cam, state, hoveredTarget, timeSec);
    drawMainKos(ctx, cam, state, hoveredTarget, timeSec);
    drawWarung(ctx, cam, state, hoveredTarget, timeSec);

    // Subtle atmospheric tint at night/dawn so everything remains legible
    if (state.hour >= 19 || state.hour < 5) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(0, 0, w, h);
    } else if (state.hour >= 5 && state.hour < 6.5) {
      ctx.fillStyle = 'rgba(79, 70, 229, 0.12)';
      ctx.fillRect(0, 0, w, h);
    }
  }

  root.KostRenderer = { render };
})(typeof window !== 'undefined' ? window : globalThis);
