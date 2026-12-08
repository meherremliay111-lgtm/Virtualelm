// Bu fayl "Maddənin fiziki xassələri" simulyatorudur (Təbiət, 6-cı sinif, 5.1).
// 1-ci bölmə dərslikdəki fəaliyyəti təkrarlayır: buzu spirt lampası ilə qızdırıb termometrlə ərimə və qaynama temperaturunu ölçürük.
// 2-ci bölmədə maddələrin rəngi, iyi, dadı, ərimə və qaynama temperaturu göstərilir və seçilən temperaturda maddənin halı (bərk, maye, qaz) müəyyən edilir.
SIM_MODUL.maddexasse = function (api) {
  var W = 640, H = 400;
  var k = api.katan(W, H, "Maddənin fiziki xassələri: qızdırma təcrübəsi və maddənin halı");
  var ctx = k.ctx;
  var OTAQ = 20;

  // ---- Maddələr (dərslikdəki qiymətlər; dərslikdə olmayanlar məlumat kitablarından) ----
  // r: rəng, iy, dad, dadOlar: dadına baxmaq təhlükəsiz məlum qida maddəsidir (yenə də laboratoriyada baxılmır)
  var MADDELER = {
    su:       { ad: "Su",              ikon: "💧", tm: 0,    tb: 100,  rengi: "#4aa3ff", r: "rəngsiz, şəffaf", iy: "iysizdir", dad: "dadsızdır", dadOlar: true },
    seker:    { ad: "Şəkər",           ikon: "🍬", tm: 186,  tb: null, rengi: "#f4f4f4", r: "ağ", iy: "iysizdir", dad: "şirindir", dadOlar: true,
                qeyd: "Şəkər qaynamır: 186°C-dən yuxarı qızdırdıqda karamelləşir və parçalanır." },
    duz:      { ad: "Xörək duzu",      ikon: "🧂", tm: 801,  tb: 1465, rengi: "#eef3f7", r: "ağ", iy: "iysizdir", dad: "duzludur", dadOlar: true },
    naftalin: { ad: "Naftalin",        ikon: "🤍", tm: 80,   tb: 218,  rengi: "#e9eef2", r: "ağ", iy: "kəskin, özünəməxsus iyi var", dad: null,
                qeyd: "Naftalin zəhərlidir. İyini yalnız əllə yelpikləyərək yoxlamaq olar." },
    cive:     { ad: "Civə",            ikon: "🌡", tm: -39,  tb: 357,  rengi: "#b8c0c8", r: "gümüşü, parlaq", iy: "iysizdir", dad: null,
                qeyd: "Civə otaq temperaturunda maye olan yeganə metaldır. Buxarı çox zəhərlidir." },
    demir:    { ad: "Dəmir",           ikon: "🔩", tm: 1538, tb: 2862, rengi: "#8a9099", r: "boz-gümüşü", iy: "iysizdir", dad: null },
    volfram:  { ad: "Volfram",         ikon: "💡", tm: 3400, tb: 5555, rengi: "#9aa1a8", r: "boz-gümüşü", iy: "iysizdir", dad: null,
                qeyd: "Közərmə lampasında volfram spiralı 3000°C-yə qədər qızır, amma ərimir, çünki ərimə temperaturu 3400°C-dir." },
    x:        { ad: "Dərslikdəki maddə", ikon: "❓", tm: 10, tb: 84, rengi: "#b48cff", r: "məlum deyil", iy: "məlum deyil", dad: null,
                qeyd: "Dərslikdəki tapşırıq: ərimə temperaturu 10°C, qaynama temperaturu 84°C olan maddə." }
  };
  var SIRA = ["su", "seker", "duz", "naftalin", "cive", "demir", "volfram", "x"];

  // ---- Qızdırma təcrübəsi üçün maddələr ----
  // bas: başlanğıc temperatur, vS/vL: bərk/maye halda qızma sürəti (°C/dəq), mDur: ərimə müddəti (dəq), bDur: qaynama müddəti (dəq)
  var TECRUBE = {
    buz:      { ad: "🧊 Buz parçaları",          tm: 0,    tb: 100, bas: -10, vS: 5,  vL: 10, mDur: 4, bDur: 40, ymin: -20, ymax: 120 },
    naftalin: { ad: "🤍 Naftalin",               tm: 80,   tb: 218, bas: 20,  vS: 15, vL: 20, mDur: 3, bDur: 40, ymin: 0,   ymax: 240 },
    namelum:  { ad: "❓ Naməlum şəffaf maye",    tm: null, tb: null, bas: 20, vS: 5,  vL: 10, mDur: 4, bDur: 40, ymin: 0,   ymax: 120 }
  };
  var NAMELUM = {
    su:    { ad: "su",          tm: 0,    tb: 100, vL: 10 },
    spirt: { ad: "etil spirti", tm: -114, tb: 78,  vL: 12 }
  };
  var VAXT_MAX = 30; // qrafikin uzunluğu, dəqiqə

  // ---- Vəziyyət ----
  var bolme = api.sade ? "hal" : "tecrube";
  var tm = { madde: "buz", E: 0, vaxt: 0, yanir: false, suret: 1, noqteler: [], qeydler: [], maxBoil: 0, namelum: "su", cavab: null };
  var hl = { madde: api.sade ? "su" : "su", T: OTAQ };
  var zerreler = [];
  var alov = 0;

  // ==================== 1. QIZDIRMA TƏCRÜBƏSİ ====================
  function tParam() {
    var p = TECRUBE[tm.madde];
    if (tm.madde !== "namelum") return p;
    var n = NAMELUM[tm.namelum];
    return { tm: n.tm, tb: n.tb, bas: p.bas, vS: p.vS, vL: n.vL, mDur: p.mDur, bDur: p.bDur, ymin: p.ymin, ymax: p.ymax };
  }
  // Enerji (E, "qızdırma dəqiqəsi") → temperatur və hal. E = 0 ərimənin başlanğıcıdır.
  function eB(p) { return p.mDur + (p.tb - p.tm) / p.vL; }
  function veziyyet(E) {
    var p = tParam(), b = eB(p);
    if (E < 0) return { T: p.tm + E * p.vS, hal: "berk", eri: 0, qay: 0 };
    if (E <= p.mDur) return { T: p.tm, hal: E === 0 ? "berk" : "eriyir", eri: E / p.mDur, qay: 0 };
    if (E < b) return { T: p.tm + (E - p.mDur) * p.vL, hal: "maye", eri: 1, qay: 0 };
    return { T: p.tb, hal: "qaynayir", eri: 1, qay: Math.min(1, (E - b) / p.bDur) };
  }
  function Ebas() {
    var p = tParam();
    if (p.bas < p.tm) return (p.bas - p.tm) / p.vS;
    return p.mDur + (p.bas - p.tm) / p.vL;
  }
  var HAL_AD = { berk: "bərk", eriyir: "əriyir (bərk + maye)", maye: "maye", qaynayir: "qaynayır (maye → qaz)" };

  function tecrubeSifirla(yeniNamelum) {
    if (yeniNamelum || tm.madde !== "namelum") tm.namelum = Math.random() < 0.5 ? "su" : "spirt";
    tm.E = Ebas(); tm.vaxt = 0; tm.yanir = false; tm.noqteler = []; tm.qeydler = []; tm.maxBoil = 0; tm.cavab = null;
    tm.noqteler.push({ t: 0, T: veziyyet(tm.E).T });
    if (yanirBtn) yanirBtn.textContent = "🔥 Spirt lampasını yandır";
    cedvelYaz(); namelumGoster();
    tesvir();
  }

  function tecrubeAddim(dt) {
    if (tm.vaxt >= VAXT_MAX) return;
    var dmin = dt * tm.suret; // 1 saniyə = 1 dəqiqə (1× sürətdə)
    var v = veziyyet(tm.E);
    if (tm.yanir) tm.E += dmin;
    else tm.E -= 0.02 * (v.T - OTAQ) * dmin; // söndürüləndə otaq temperaturuna yaxınlaşır
    var b = eB(tParam());
    if (tm.E > b + tParam().bDur) tm.E = b + tParam().bDur;
    var yeni = veziyyet(tm.E);
    tm.maxBoil = Math.max(tm.maxBoil, yeni.qay);
    tm.vaxt = Math.min(VAXT_MAX, tm.vaxt + dmin);
    var son = tm.noqteler[tm.noqteler.length - 1];
    if (tm.vaxt - son.t >= 0.1) tm.noqteler.push({ t: tm.vaxt, T: yeni.T });
    if (yeni.hal !== v.hal) tesvir();
    if (tm.vaxt >= VAXT_MAX) {
      tm.yanir = false; if (yanirBtn) yanirBtn.textContent = "🔥 Spirt lampasını yandır";
      toast("Təcrübənin vaxtı bitdi (30 dəqiqə). Yenidən başlamaq üçün “Sıfırla” düyməsini bas.");
      tesvir();
    }
  }

  function tecrubeCiz() {
    var metn = api.reng("metn"), zeif = api.reng("zeif"), xett = api.reng("xett");
    var v = veziyyet(tm.E), p = tParam();
    // ---- Stəkan ----
    var sx = 70, sy = 110, sw = 150, sh = 190;
    var seviyye = 0.62 * (1 - 0.6 * tm.maxBoil);
    var maye = tm.madde === "naftalin" ? "rgba(230,236,240,.85)" : (tm.madde === "namelum" ? "rgba(200,225,255,.55)" : "rgba(90,170,255,.55)");
    var my = sy + sh - sh * seviyye * Math.max(0.35, v.eri);
    // maye hissə
    if (v.eri > 0) {
      ctx.fillStyle = maye;
      ctx.fillRect(sx + 3, my, sw - 6, sy + sh - my - 3);
    }
    // bərk hissə: buz kubları və ya naftalin kristalları
    var n = Math.round(9 * (1 - v.eri));
    for (var i = 0; i < n; i++) {
      var kol = i % 3, sat = Math.floor(i / 3);
      var bx = sx + 16 + kol * 42 + (sat % 2) * 10, by = sy + sh - 44 - sat * 34;
      if (v.eri > 0) by = Math.min(by, my - 18 + sat * 6) + (sat === 0 ? 14 : 0);
      var olcu = 34 * (0.55 + 0.45 * (1 - v.eri));
      KIT.yuvarlaq(ctx, bx, by, olcu, olcu * 0.85, 6);
      ctx.fillStyle = tm.madde === "naftalin" ? "#fbfdff" : "rgba(220,240,255,.95)"; ctx.fill();
      ctx.strokeStyle = tm.madde === "naftalin" ? "#b9c4cc" : "#8cc4f0"; ctx.lineWidth = 1.5; ctx.stroke();
    }
    // qabarcıqlar (qaynama)
    if (v.hal === "qaynayir" && tm.yanir) {
      ctx.fillStyle = "rgba(255,255,255,.85)";
      for (var q = 0; q < 14; q++) {
        var fx = sx + 12 + ((q * 37 + Math.floor(alov * 9) * 13) % (sw - 24));
        var fy = sy + sh - ((alov * 60 + q * 23) % (sy + sh - my));
        ctx.beginPath(); ctx.arc(fx, fy, 2 + (q % 3), 0, 7); ctx.fill();
      }
      // buxar
      ctx.strokeStyle = "rgba(160,170,185,.55)"; ctx.lineWidth = 3;
      for (var s = 0; s < 3; s++) {
        var bx0 = sx + 35 + s * 40;
        ctx.beginPath();
        for (var yy = 0; yy < 50; yy += 5) ctx.lineTo(bx0 + Math.sin(yy / 8 + alov * 3 + s) * 6, sy - 10 - yy);
        ctx.stroke();
      }
    }
    // stəkanın divarları
    ctx.strokeStyle = metn; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx - 6, sy - 4); ctx.lineTo(sx, sy); ctx.lineTo(sx, sy + sh - 10); ctx.quadraticCurveTo(sx, sy + sh, sx + 10, sy + sh);
    ctx.lineTo(sx + sw - 10, sy + sh); ctx.quadraticCurveTo(sx + sw, sy + sh, sx + sw, sy + sh - 10); ctx.lineTo(sx + sw, sy); ctx.stroke();
    // ---- Termometr ----
    var tx = sx + sw - 28, ty0 = 30, ty1 = sy + sh - 22;
    KIT.yuvarlaq(ctx, tx - 7, ty0, 14, ty1 - ty0, 7); ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fill(); ctx.strokeStyle = zeif; ctx.lineWidth = 1.5; ctx.stroke();
    var oran = (v.T - p.ymin) / (p.ymax - p.ymin);
    var cy = ty1 - 8 - (ty1 - ty0 - 16) * Math.max(0, Math.min(1, oran));
    ctx.fillStyle = "#e03131"; ctx.fillRect(tx - 3, cy, 6, ty1 - cy);
    ctx.beginPath(); ctx.arc(tx, ty1 + 2, 9, 0, 7); ctx.fill();
    KIT.yuvarlaq(ctx, tx + 14, 26, 74, 30, 8); ctx.fillStyle = api.reng("kart"); ctx.fill(); ctx.strokeStyle = "#e03131"; ctx.lineWidth = 2; ctx.stroke();
    KIT.yazi(ctx, KIT.eded(v.T, 1) + "°C", tx + 51, 41, 15, metn, "center", true);
    // ---- Spirt lampası ----
    var lx = sx + sw / 2, ly = 345;
    ctx.fillStyle = api.reng("xett"); ctx.fillRect(sx - 10, sy + sh + 4, sw + 20, 5); // dayaq
    ctx.fillStyle = "rgba(150,190,230,.6)"; ctx.beginPath(); ctx.ellipse(lx, ly + 15, 32, 18, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = metn; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = zeif; ctx.fillRect(lx - 6, ly - 12, 12, 12);
    if (tm.yanir) {
      var h = 24 + Math.sin(alov * 14) * 4;
      var g = ctx.createLinearGradient(lx, ly - 12 - h, lx, ly - 12);
      g.addColorStop(0, "rgba(255,200,40,.2)"); g.addColorStop(1, "#3b82f6");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(lx - 8, ly - 12); ctx.quadraticCurveTo(lx, ly - 12 - h * 1.4, lx + 8, ly - 12); ctx.fill();
    }
    KIT.yazi(ctx, "Spirt lampası", lx, 392, 12, zeif);
    KIT.yazi(ctx, HAL_AD[v.hal], 12, 16, 15, metn, "left", true);

    // ---- Qrafik: temperatur – vaxt ----
    var gx = 330, gy = 40, gw = 290, gh = 290;
    ctx.strokeStyle = xett; ctx.lineWidth = 1;
    ctx.font = "11px system-ui"; ctx.fillStyle = zeif;
    var addimT = (p.ymax - p.ymin) > 150 ? 40 : 20;
    for (var t = Math.ceil(p.ymin / addimT) * addimT; t <= p.ymax; t += addimT) {
      var yy2 = gy + gh - (t - p.ymin) / (p.ymax - p.ymin) * gh;
      ctx.beginPath(); ctx.moveTo(gx, yy2); ctx.lineTo(gx + gw, yy2); ctx.stroke();
      ctx.textAlign = "right"; ctx.fillText(t + "°", gx - 4, yy2 + 4);
    }
    for (var d = 0; d <= VAXT_MAX; d += 5) {
      var xx = gx + d / VAXT_MAX * gw;
      ctx.beginPath(); ctx.moveTo(xx, gy); ctx.lineTo(xx, gy + gh); ctx.stroke();
      ctx.textAlign = "center"; ctx.fillText(String(d), xx, gy + gh + 14);
    }
    ctx.strokeStyle = metn; ctx.lineWidth = 1.5; ctx.strokeRect(gx, gy, gw, gh);
    KIT.yazi(ctx, "Temperatur (°C) – vaxt (dəq)", gx + gw / 2, 22, 13, metn, "center", true);
    KIT.yazi(ctx, "vaxt, dəq", gx + gw - 26, gy + gh + 30, 11, zeif);
    // ərimə və qaynama xətləri (naməlum maye üçün göstərilmir: onu ölçməliyik)
    if (tm.madde !== "namelum") {
      [[p.tm, "ərimə " + p.tm + "°C", "#1c7ed6"], [p.tb, "qaynama " + p.tb + "°C", "#e8590c"]].forEach(function (a) {
        if (a[0] < p.ymin || a[0] > p.ymax) return;
        var y3 = gy + gh - (a[0] - p.ymin) / (p.ymax - p.ymin) * gh;
        ctx.setLineDash([5, 5]); ctx.strokeStyle = a[2]; ctx.beginPath(); ctx.moveTo(gx, y3); ctx.lineTo(gx + gw, y3); ctx.stroke(); ctx.setLineDash([]);
        KIT.yazi(ctx, a[1], gx + gw - 4, y3 - 8, 11, a[2], "right", true);
      });
    }
    // əyri
    ctx.strokeStyle = "#e03131"; ctx.lineWidth = 2.5; ctx.beginPath();
    tm.noqteler.forEach(function (pt, j) {
      var x4 = gx + pt.t / VAXT_MAX * gw, y4 = gy + gh - (pt.T - p.ymin) / (p.ymax - p.ymin) * gh;
      if (j === 0) ctx.moveTo(x4, y4); else ctx.lineTo(x4, y4);
    });
    ctx.stroke();
    // qeyd olunmuş nöqtələr
    tm.qeydler.forEach(function (q2, j) {
      var x5 = gx + q2.t / VAXT_MAX * gw, y5 = gy + gh - (q2.T - p.ymin) / (p.ymax - p.ymin) * gh;
      ctx.fillStyle = api.reng("kart"); ctx.strokeStyle = metn; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x5, y5, 5, 0, 7); ctx.fill(); ctx.stroke();
      KIT.yazi(ctx, String(j + 1), x5, y5 - 12, 10, metn, "center", true);
    });
    KIT.yazi(ctx, "Vaxt: " + KIT.eded(tm.vaxt, 1) + " dəq", gx, gy + gh + 46, 13, zeif, "left", true);
  }

  // ==================== 2. XASSƏLƏR VƏ HAL ====================
  function halParam() {
    var m = MADDELER[hl.madde];
    var tb = m.tb == null ? m.tm + 80 : m.tb;
    var pad = Math.max(30, Math.round((tb - m.tm) * 0.35));
    var min = Math.floor((m.tm - pad) / 10) * 10, max = Math.ceil((tb + pad) / 10) * 10;
    if (m.tb == null) max = 260;
    if (hl.madde === "su") { min = -30; max = 130; }
    if (hl.madde === "x") { min = -20; max = 110; }
    return { m: m, min: min, max: max, step: 1 };
  }
  function halTap(T) {
    var m = MADDELER[hl.madde];
    if (T < m.tm) return "berk";
    if (T === m.tm) return "erime";
    if (m.tb == null || T < m.tb) return "maye";
    if (T === m.tb) return "qaynama";
    return "qaz";
  }
  var HAL2 = { berk: "bərk", erime: "ərimə nöqtəsi (bərk + maye)", maye: "maye", qaynama: "qaynama nöqtəsi (maye + qaz)", qaz: "qaz" };
  var SADE_AD = { berk: "❄ Buz (bərk)", erime: "🧊 Buz əriyir", maye: "💧 Su (maye)", qaynama: "♨ Su qaynayır", qaz: "☁ Buxar (qaz)" };

  function zerreQur() {
    zerreler = [];
    for (var i = 0; i < 42; i++) {
      var kol = i % 7, sat = Math.floor(i / 7);
      var hx = 66 + kol * 26, hy = 232 - sat * 24;
      zerreler.push({ hx: hx, hy: hy, x: hx, y: hy, vx: 0, vy: 0, maye: i % 2 === 0 });
    }
  }
  var QUTU = { x: 40, y: 60, w: 220, h: 200 };
  function zerreAddim(dt) {
    var hal = halTap(hl.T);
    zerreler.forEach(function (z, i) {
      var rejim = hal;
      if (hal === "erime") rejim = z.maye ? "maye" : "berk";
      if (hal === "qaynama") rejim = z.maye ? "qaz" : "maye";
      if (rejim === "berk") {
        var a = Math.abs(hl.T - MADDELER[hl.madde].tm) < 40 ? 3 : 1.5; // ərimə nöqtəsinə yaxın daha güclü titrəyir
        z.x += (z.hx - z.x) * Math.min(1, dt * 8) + (Math.random() - 0.5) * a;
        z.y += (z.hy - z.y) * Math.min(1, dt * 8) + (Math.random() - 0.5) * a;
        z.vx = z.vy = 0;
        return;
      }
      if (rejim === "maye") {
        // Mayedə zərrəciklər bir-birinə yaxındır, amma yerini dəyişərək sərbəst hərəkət edir
        var lx = QUTU.x + 20 + (i % 9) * 22.5 + Math.sin(alov * 1.1 + i * 1.7) * 9;
        var ly = QUTU.y + QUTU.h - 14 - Math.floor(i / 9) * 20 + Math.cos(alov * 1.3 + i * 2.3) * 6;
        z.x += (lx - z.x) * Math.min(1, dt * 4); z.y += (ly - z.y) * Math.min(1, dt * 4);
        z.vx = z.vy = 0;
        return;
      }
      var sur = 220;
      z.vx += (Math.random() - 0.5) * sur * dt * 6; z.vy += (Math.random() - 0.5) * sur * dt * 6;
      var v = Math.sqrt(z.vx * z.vx + z.vy * z.vy);
      if (v > sur) { z.vx *= sur / v; z.vy *= sur / v; }
      if (api.sakit()) { z.vx *= 0.97; z.vy *= 0.97; }
      z.x += z.vx * dt; z.y += z.vy * dt;
      var ust = QUTU.y + 10;
      if (z.x < QUTU.x + 10) { z.x = QUTU.x + 10; z.vx = Math.abs(z.vx); }
      if (z.x > QUTU.x + QUTU.w - 10) { z.x = QUTU.x + QUTU.w - 10; z.vx = -Math.abs(z.vx); }
      if (z.y < ust) { z.y = ust; z.vy = Math.abs(z.vy); }
      if (z.y > QUTU.y + QUTU.h - 10) { z.y = QUTU.y + QUTU.h - 10; z.vy = -Math.abs(z.vy) * 0.5; }
    });
  }
  function isiqRengi(T, esas) {
    // Çox yüksək temperaturda metallar közərir: əvvəl tünd qırmızı, sonra narıncı, sonra ağ
    if (T < 550) return esas;
    if (T < 900) return "#c0392b";
    if (T < 1300) return "#e8590c";
    if (T < 2000) return "#ffa94d";
    return "#fff4c2";
  }

  function halCiz() {
    var metn = api.reng("metn"), zeif = api.reng("zeif");
    var P = halParam(), m = P.m, hal = halTap(hl.T);
    // ---- Zərrəciklər qutusu ----
    KIT.yuvarlaq(ctx, QUTU.x, QUTU.y, QUTU.w, QUTU.h, 10);
    ctx.fillStyle = api.reng("kart"); ctx.fill(); ctx.strokeStyle = metn; ctx.lineWidth = 2.5; ctx.stroke();
    var rg = isiqRengi(hl.T, m.rengi);
    zerreler.forEach(function (z) {
      ctx.beginPath(); ctx.arc(z.x, z.y, 9, 0, 7);
      ctx.fillStyle = rg; ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1; ctx.stroke();
    });
    KIT.yazi(ctx, m.ikon + " " + m.ad, QUTU.x + QUTU.w / 2, 26, 17, metn, "center", true);
    KIT.yazi(ctx, api.sade ? SADE_AD[hal] : "Halı: " + HAL2[hal], QUTU.x + QUTU.w / 2, QUTU.y + QUTU.h + 20, 15, metn, "center", true);

    // ---- Xassələr kartı ----
    if (!api.sade) {
      var kx = 290, ky = 44, kw = 330, kh = 216;
      KIT.yuvarlaq(ctx, kx, ky, kw, kh, 14); ctx.fillStyle = api.reng("kart"); ctx.fill(); ctx.strokeStyle = api.reng("xett"); ctx.lineWidth = 2; ctx.stroke();
      KIT.yazi(ctx, "Fiziki xassələri", kx + 16, ky + 20, 15, metn, "left", true);
      var setirler = [
        ["👁", "Rəngi", m.r],
        ["👃", "İyi", m.iy],
        ["👅", "Dadı", m.dad ? m.dad : "yoxlamaq olmaz ⚠"],
        ["📏", "Ərimə temperaturu", m.tm + "°C"],
        ["📏", "Qaynama temperaturu", m.tb == null ? "qaynamır (parçalanır)" : m.tb + "°C"],
        ["🏠", "20°C-də halı", HAL2[halTapT(OTAQ)]]
      ];
      setirler.forEach(function (s, i) {
        var y = ky + 50 + i * 27;
        KIT.yazi(ctx, s[0], kx + 24, y, 15, metn);
        KIT.yazi(ctx, s[1] + ":", kx + 42, y, 13, zeif, "left", true);
        KIT.yazi(ctx, s[2], kx + 200, y, 13, metn, "left", true);
      });
      KIT.yazi(ctx, "👁👃👅 duyğu orqanları ilə · 📏 ölçmə ilə", kx + kw / 2, ky + kh - 12, 11, zeif);
    }

    // ---- Hal zolağı: bərk | maye | qaz (dərslikdəki sxem kimi) ----
    var zx = 40, zy = 326, zw = 580, zh = 34;
    var hisse = m.tb == null ? [0.5, 0.5, 0] : [1 / 3, 1 / 3, 1 / 3];
    var x1 = zx + zw * hisse[0], x2 = x1 + zw * hisse[1];
    var reng3 = ["#74c0fc", "#4dabf7", "#ced4da"];
    [["bərk", zx, x1], ["maye", x1, x2], ["qaz", x2, zx + zw]].forEach(function (z, i) {
      if (z[2] - z[1] < 1) return;
      ctx.fillStyle = reng3[i]; ctx.globalAlpha = .55; ctx.fillRect(z[1], zy, z[2] - z[1], zh); ctx.globalAlpha = 1;
      KIT.yazi(ctx, z[0], (z[1] + z[2]) / 2, zy + zh / 2, 15, "#1b2336", "center", true);
    });
    ctx.strokeStyle = metn; ctx.lineWidth = 1.5; ctx.strokeRect(zx, zy, zw, zh);
    KIT.yazi(ctx, "t(ərimə) = " + m.tm + "°C", x1, zy + zh + 14, 12, metn, "center", true);
    if (m.tb != null) KIT.yazi(ctx, "t(qaynama) = " + m.tb + "°C", x2, zy + zh + 14, 12, metn, "center", true);
    // cari temperaturun nişanı (hər zolaq öz aralığında xətti)
    var mx;
    if (hl.T <= m.tm) mx = zx + (x1 - zx) * (hl.T - P.min) / Math.max(1, m.tm - P.min);
    else if (m.tb == null || hl.T <= m.tb) mx = x1 + (x2 - x1) * (hl.T - m.tm) / Math.max(1, (m.tb == null ? P.max : m.tb) - m.tm);
    else mx = x2 + (zx + zw - x2) * (hl.T - m.tb) / Math.max(1, P.max - m.tb);
    mx = Math.max(zx, Math.min(zx + zw, mx));
    ctx.fillStyle = "#e03131";
    ctx.beginPath(); ctx.moveTo(mx, zy - 2); ctx.lineTo(mx - 9, zy - 16); ctx.lineTo(mx + 9, zy - 16); ctx.fill();
    KIT.yazi(ctx, hl.T + "°C", mx, zy - 26, 14, "#e03131", "center", true);
  }
  function halTapT(T) { var m = MADDELER[hl.madde]; return T < m.tm ? "berk" : (m.tb == null || T < m.tb ? "maye" : "qaz"); }

  // ==================== İdarəetmə ====================
  var olc = api.olcu([["t", "Temperatur"], ["h", "Halı"], ["v", api.sade ? "Maddə" : "Vaxt / maddə"]]);
  var yanirBtn = null, tecrubeBlok = null, halBlok = null, cedvelBody = null, namelumBlok = null, tSurgu = null, halSec = null;

  if (!api.sade) {
    var bb = api.blok("Bölmə");
    api.secim(bb, "Nəyi öyrənirik?", [["tecrube", "1. Təcrübə: ərimə və qaynama"], ["hal", "2. Xassələr və maddənin halı"]], bolme, function (v) {
      bolme = v; tecrubeBlok.hidden = v !== "tecrube"; halBlok.hidden = v !== "hal"; tesvir();
    });

    // --- Təcrübə bloku ---
    tecrubeBlok = api.blok("Təcrübə: buzu qızdır");
    api.secim(tecrubeBlok, "Stəkana nə qoyaq?", Object.keys(TECRUBE).map(function (id) { return [id, TECRUBE[id].ad]; }), tm.madde, function (v) { tm.madde = v; tecrubeSifirla(true); });
    var q = api.dugmeQrup(tecrubeBlok);
    yanirBtn = api.dugme(q, "🔥 Spirt lampasını yandır", "", function () {
      if (tm.vaxt >= VAXT_MAX) { toast("Vaxt bitib. “Sıfırla” düyməsini bas."); return; }
      tm.yanir = !tm.yanir;
      yanirBtn.textContent = tm.yanir ? "⏹ Lampanı söndür" : "🔥 Spirt lampasını yandır";
      tesvir();
    });
    api.dugme(q, "📝 Göstəricini qeyd et", "ikinci", function () {
      var v = veziyyet(tm.E);
      if (tm.qeydler.length >= 12) { toast("Cədvəl doludur (12 qeyd)."); return; }
      tm.qeydler.push({ t: tm.vaxt, T: v.T, hal: HAL_AD[v.hal] });
      cedvelYaz();
      toast("Qeyd edildi: " + KIT.eded(v.T, 1) + "°C, " + HAL_AD[v.hal] + ".");
    });
    api.secim(tecrubeBlok, "Sürət", [["1", "1× (1 san = 1 dəq)"], ["2", "2×"], ["4", "4×"]], "1", function (v) { tm.suret = +v; });

    namelumBlok = document.createElement("div");
    var np = document.createElement("p"); np.style.margin = "0 0 8px";
    np.textContent = "Bu maye sudurmu? Qızdır, qaynama temperaturunu ölç və cavab ver.";
    namelumBlok.appendChild(np);
    var nq = api.dugmeQrup(namelumBlok);
    api.dugme(nq, "💧 Bu sudur", "ikinci", function () { cavabYoxla("su"); });
    api.dugme(nq, "🚫 Bu su deyil", "ikinci", function () { cavabYoxla("spirt"); });
    tecrubeBlok.appendChild(namelumBlok);

    var cd = document.createElement("div");
    var t = document.createElement("table"); t.className = "sim-cedvel";
    t.innerHTML = "<caption class='gizli'>Termometrin göstəriciləri</caption><thead><tr><th scope='col'>№</th><th scope='col'>Vaxt, dəq</th><th scope='col'>Temperatur, °C</th><th scope='col'>Halı</th></tr></thead>";
    cedvelBody = document.createElement("tbody"); t.appendChild(cedvelBody); cd.appendChild(t);
    tecrubeBlok.appendChild(cd);

    // --- Hal bloku ---
    halBlok = api.blok("Maddə və temperatur");
    halBlok.hidden = true;
    halSec = api.secim(halBlok, "Maddə", SIRA.map(function (id) { return [id, MADDELER[id].ikon + " " + MADDELER[id].ad]; }), hl.madde, function (v) { halMaddeSec(v); });
    tSurgu = api.surgu(halBlok, { ad: "Temperatur", min: -30, max: 130, step: 1, val: OTAQ, fmt: function (v) { return v + " °C"; } }, function (v) { hl.T = v; tesvir(); });
    var hq = api.dugmeQrup(halBlok);
    api.dugme(hq, "🏠 Otaq (20°C)", "ikinci", function () { temperaturQoy(OTAQ); });
    api.dugme(hq, "Ərimə nöqtəsi", "ikinci", function () { temperaturQoy(MADDELER[hl.madde].tm); });
    api.dugme(hq, "Qaynama nöqtəsi", "ikinci", function () { var m = MADDELER[hl.madde]; if (m.tb == null) { toast(m.qeyd); return; } temperaturQoy(m.tb); });
    var dq = api.dugmeQrup(halBlok);
    api.dugme(dq, "👃 İyini yoxla", "ikinci", function () {
      var m = MADDELER[hl.madde];
      api.elan("İyi yoxlanarkən qabı üzə yaxın tutmaq olmaz! Əllə havanı özünə tərəf yelpiklə. " + m.ad + ": " + m.iy + ".");
    });
    api.dugme(dq, "👅 Dadına bax", "ikinci", function () {
      var m = MADDELER[hl.madde];
      api.elan("⚠ Laboratoriyada və təhlükəsizliyinə əmin olmadığın maddənin dadına baxmaq olmaz! " +
        (m.dadOlar ? "Dərslikdən bilirik: " + m.ad.toLowerCase() + " " + m.dad + "." : m.ad + " qida maddəsi deyil, dadına baxmaq təhlükəlidir."));
    });
    var hc = document.createElement("table"); hc.className = "sim-cedvel";
    hc.innerHTML = "<caption class='gizli'>Maddələrin ərimə və qaynama temperaturları</caption><thead><tr><th scope='col'>Maddə</th><th scope='col'>t ərimə</th><th scope='col'>t qaynama</th></tr></thead>";
    var hb = document.createElement("tbody");
    SIRA.forEach(function (id) {
      var m = MADDELER[id], tr = document.createElement("tr");
      [m.ikon + " " + m.ad, m.tm + "°C", m.tb == null ? "—" : m.tb + "°C"].forEach(function (x) { var td = document.createElement("td"); td.textContent = x; tr.appendChild(td); });
      hb.appendChild(tr);
    });
    hc.appendChild(hb); halBlok.appendChild(hc);
  } else {
    // Sadə rejim: yalnız su, üç böyük düymə və sürgü
    var sb = api.blok("Suyu soyut və ya qızdır");
    var sq = api.dugmeQrup(sb);
    api.dugme(sq, "❄ Soyuq (−10°C)", "boyuk ikinci", function () { temperaturQoy(-10); });
    api.dugme(sq, "🌡 Ilıq (20°C)", "boyuk ikinci", function () { temperaturQoy(20); });
    api.dugme(sq, "🔥 İsti (110°C)", "boyuk ikinci", function () { temperaturQoy(110); });
    tSurgu = api.surgu(sb, { ad: "Temperatur", min: -30, max: 130, step: 1, val: OTAQ, fmt: function (v) { return v + " °C"; } }, function (v) { hl.T = v; tesvir(); });
  }

  function temperaturQoy(T) { hl.T = T; if (tSurgu) tSurgu.qoy(T); tesvir(); }
  function halMaddeSec(v) {
    hl.madde = v;
    var P = halParam();
    tSurgu.min = P.min; tSurgu.max = P.max; tSurgu.step = P.step;
    var T = Math.max(P.min, Math.min(P.max, OTAQ));
    temperaturQoy(T);
    if (MADDELER[v].qeyd) toast(MADDELER[v].qeyd);
  }
  function cedvelYaz() {
    if (!cedvelBody) return;
    cedvelBody.textContent = "";
    if (!tm.qeydler.length) {
      var tr0 = document.createElement("tr"), td0 = document.createElement("td"); td0.colSpan = 4; td0.style.color = "var(--zeif)";
      td0.textContent = "Hələ qeyd yoxdur. “📝 Göstəricini qeyd et” düyməsini bas."; tr0.appendChild(td0); cedvelBody.appendChild(tr0); return;
    }
    tm.qeydler.forEach(function (q, i) {
      var tr = document.createElement("tr");
      [String(i + 1), KIT.eded(q.t, 1), KIT.eded(q.T, 1), q.hal].forEach(function (x) { var td = document.createElement("td"); td.textContent = x; tr.appendChild(td); });
      cedvelBody.appendChild(tr);
    });
  }
  function namelumGoster() { if (namelumBlok) namelumBlok.hidden = tm.madde !== "namelum"; }
  function cavabYoxla(c) {
    var v = veziyyet(tm.E);
    if (v.hal !== "qaynayir" && tm.maxBoil === 0) { toast("Əvvəlcə mayeni qaynayana qədər qızdır və qaynama temperaturunu ölç."); return; }
    var n = NAMELUM[tm.namelum];
    if (c === tm.namelum) {
      toast("Düzdür! 🎉");
      api.elan("Düzdür! Maye " + n.tb + "°C-də qaynadı. " + (tm.namelum === "su" ? "Su 100°C-də qaynayır, deməli bu sudur." : "Su 100°C-də qaynayır, bu maye isə 78°C-də qaynadı. Bu etil spirtidir."));
    } else {
      toast("Yenə düşün: termometr neçə dərəcə göstərdi?");
      api.elan("Düz deyil. Maye " + n.tb + "°C-də qaynadı. Suyun qaynama temperaturu 100°C-dir. Müqayisə et.");
    }
  }

  // ---- Sözlü təsvir və ölçü göstəriciləri ----
  function tesvir() {
    if (bolme === "tecrube") {
      var v = veziyyet(tm.E), ad = TECRUBE[tm.madde].ad.replace(/^\S+\s/, "");
      olc.t.textContent = KIT.eded(v.T, 1) + " °C"; olc.h.textContent = HAL_AD[v.hal]; olc.v.textContent = KIT.eded(tm.vaxt, 1) + " dəq";
      var m = ad + ": termometr " + KIT.eded(v.T, 1) + " dərəcə göstərir. Halı: " + HAL_AD[v.hal] + ". Lampa " + (tm.yanir ? "yanır." : "sönükdür.");
      if (v.hal === "eriyir") m += " Diqqət: əriyərkən temperatur dəyişmir!";
      if (v.hal === "qaynayir") m += " Diqqət: qaynayarkən temperatur dəyişmir!";
      api.elan(m);
    } else {
      var md = MADDELER[hl.madde], h = halTap(hl.T);
      olc.t.textContent = hl.T + " °C"; olc.h.textContent = api.sade ? SADE_AD[h] : HAL2[h]; olc.v.textContent = md.ikon + " " + md.ad;
      if (api.sade) { api.elan(SADE_AD[h].replace(/^\S+\s/, "") + ". Temperatur " + hl.T + " dərəcə."); return; }
      var izah = hl.T < md.tm ? hl.T + "°C ərimə temperaturundan (" + md.tm + "°C) aşağıdır, ona görə maddə bərk haldadır."
        : hl.T === md.tm ? "Ərimə temperaturundadır: maddə əriyir, bərk və maye hal birlikdədir."
        : (md.tb == null || hl.T < md.tb) ? hl.T + "°C ərimə temperaturundan yuxarı" + (md.tb == null ? "dır" : ", qaynama temperaturundan (" + md.tb + "°C) aşağıdır") + ", ona görə maddə maye haldadır."
        : hl.T === md.tb ? "Qaynama temperaturundadır: maddə qaynayır, maye qaza çevrilir."
        : hl.T + "°C qaynama temperaturundan (" + md.tb + "°C) yuxarıdır, ona görə maddə qaz haldadır.";
      api.elan(md.ad + ": " + izah);
    }
  }

  zerreQur();
  tecrubeSifirla(true);
  if (api.sade) tesvir();

  api.dovr(function (dt) {
    alov += dt;
    k.temizle(api.reng("sim-fon"));
    if (bolme === "tecrube") { tecrubeAddim(dt); tecrubeCiz(); if (Math.floor(alov * 4) !== Math.floor((alov - dt) * 4)) { var v = veziyyet(tm.E); olc.t.textContent = KIT.eded(v.T, 1) + " °C"; olc.v.textContent = KIT.eded(tm.vaxt, 1) + " dəq"; } }
    else { zerreAddim(dt); halCiz(); }
  });

  return {
    sifirla: function () {
      if (bolme === "tecrube") tecrubeSifirla(false);
      else { if (halSec) { halSec.value = "su"; halMaddeSec("su"); } else temperaturQoy(OTAQ); }
    }
  };
};
