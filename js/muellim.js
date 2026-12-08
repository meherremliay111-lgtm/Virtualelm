// Bu fayl "Simulyator studiyası" səhifəsidir (muellim.html): müəllim də, şagird də simulyator hazırlaya bilər.
// Ən asan yol: istifadəçi sadə dillə nə istədiyini yazır, AI (api/sim-yarat.js) lazım olsa sual verir, sonra simulyatoru hazırlayır.
// Hazır simulyator "Admin yoxlayır" vəziyyətinə düşür və hamı onu yalnız admin təsdiqləyəndən sonra görür (bazadakı RLS qaydası).
// İstifadəçinin və AI-nin yazdığı bütün mətnlər DOM-a yalnız textContent ilə yazılır.
(function () {
  yolGosterici([["index.html", "Ana səhifə"], ["hesab.html", "Hesabım"], [null, "Simulyator studiyası"]]);
  var esas = document.getElementById("esas");
  var kont = el("div", { class: "konteyner bolme muellim-studiya" });
  esas.appendChild(kont);

  var STATUS = {
    qaralama: { ad: "📝 Qaralama", izah: "Yalnız siz görürsünüz." },
    gozleyir: { ad: "⏳ Admin yoxlayır", izah: "Admin təsdiqləyəndən sonra hamı görəcək." },
    tesdiq: { ad: "✅ Paylaşılıb", izah: "Ana səhifədə hamı görür." },
    redd: { ad: "↩️ Geri qaytarılıb", izah: "Düzəldib yenidən göndərin." }
  };
  var MIN_ADDIM = 2, MAX_ADDIM = 8;
  var rol = ""; // "muellim" | "sagird" | "" (AI-yə dilin sadəliyi üçün deyilir)

  function bas(metn) { kont.textContent = ""; kont.appendChild(el("h1", { text: "✨ Simulyator studiyası" })); if (metn) kont.appendChild(el("p", { class: "az-giris", text: metn })); }
  function blok(ikon, metn, usaqlar) {
    var b = el("div", { class: "blok", style: "max-width:680px" }, [el("p", { style: "font-size:2.4rem;margin:0", "aria-hidden": "true", text: ikon }), el("p", { style: "font-weight:600", text: metn })]);
    (usaqlar || []).forEach(function (u) { b.appendChild(u); });
    kont.appendChild(b);
    return b;
  }

  // ---- Giriş: müəllim də, şagird də daxil olub simulyator hazırlaya bilər ----
  async function basla(user) {
    if (!DB.hazir) { bas(); blok("🔌", DB.qosulmaMesaji()); return; }
    if (!user) {
      bas();
      var g = el("button", { type: "button", class: "btn btn-google boyuk" });
      g.innerHTML = GOOGLE_IKON + "<span>Google ilə daxil ol</span>";
      g.querySelector("span").style.display = "inline";
      g.addEventListener("click", DB.googleIleDaxil);
      blok("✨", "Öz simulyatorunu hazırla! Müəllim də, şagird də bacarır: nə istədiyini sadə dillə yaz, qalanını süni intellekt hazırlayacaq. Başlamaq üçün Google ilə daxil ol.", [g, el("a", { class: "btn ikinci", href: "index.html#simulyatorlar", text: "Hazır simulyatorlara bax" })]);
      return;
    }
    var p = (await DB.profil()) || {};
    rol = (await DB.muellimmi()) ? "muellim" : (p.role === "sagird" || p.role === "muellim" ? p.role : "");
    studiya();
  }

  // ---- Studiya: simulyatorlarım ----
  async function studiya() {
    bas("Simulyator hazırlamaq 3 addımdır: 1) nə istədiyini yaz, 2) AI-nin suallarına cavab ver, 3) hazır simulyatoru sına və adminə göndər. Admin təsdiqləyəndən sonra hamı görəcək.");
    var dq = el("div", { class: "dugme-qrup", style: "margin-bottom:18px" }, [
      el("button", { type: "button", class: "btn boyuk", text: "✨ AI ilə yeni simulyator", onclick: function () { yarat(); } }),
      el("button", { type: "button", class: "btn ikinci", text: "🛠 Əl ilə hazırla", onclick: function () { redaktor(null); } })
    ]);
    kont.appendChild(dq);
    var siyahi = el("section", { "aria-labelledby": "menim-bas" }, [el("h2", { id: "menim-bas", text: "Simulyatorlarım" })]);
    kont.appendChild(siyahi);
    var simler = await DB.menimSimlerim();
    if (!simler.length) { siyahi.appendChild(el("p", { class: "bos-veziyyet", text: "Hələ simulyatorun yoxdur. “✨ AI ilə yeni simulyator” düyməsini bas." })); return; }
    var seb = el("div", { class: "sebeke" });
    simler.forEach(function (t) {
      var st = STATUS[t.status] || { ad: t.status, izah: "" };
      var f = FENNLER[t.fenn] || { ad: t.fenn, ikon: "" };
      var k = el("article", { class: "blok ms-kart", "aria-labelledby": "ms-" + t.id }, [
        el("div", { class: "ms-ust" }, [el("span", { class: "ikon", "aria-hidden": "true", text: t.ikon }), el("span", { class: "etiket ms-st ms-" + t.status, text: st.ad })]),
        el("h3", { id: "ms-" + t.id, text: t.ad }),
        el("p", { style: "margin:0;color:var(--zeif)", text: f.ikon + " " + f.ad + " · " + SEVIYYELER[t.seviyye].ad + " · " + t.addimlar.length + " addım · 📚 " + (t.menbeler || []).length + " mənbə" }),
        el("p", { style: "margin:0;font-size:.9rem", text: st.izah })
      ]);
      if (t.status === "redd" && t.admin_qeyd) k.appendChild(el("p", { class: "qeyd xeberdar", style: "margin:0", text: "Adminin qeydi: " + t.admin_qeyd }));
      var q = el("div", { class: "dugme-qrup" });
      q.appendChild(el("button", { type: "button", class: "btn ikinci kicik", text: "✏️ Redaktə", onclick: function () { redaktor(t); } }));
      q.appendChild(el("a", { class: "btn ikinci kicik", href: "tsim.html?id=" + t.id, text: "👁 Önizlə" }));
      if (t.status === "qaralama" || t.status === "redd") q.appendChild(el("button", { type: "button", class: "btn kicik", text: "📤 Adminə göndər", onclick: async function () {
        var r = await DB.simYaz({ status: "gozleyir" }, t.id);
        toast(r.ok ? "Admin yoxlamasına göndərildi." : "Alınmadı: " + r.xeta, r.ok ? "ugur" : "xeta");
        studiya();
      } }));
      if (t.status === "tesdiq") q.appendChild(el("button", { type: "button", class: "btn ikinci kicik", text: "🔗 Linki kopyala", onclick: async function () {
        var u = new URL("tsim.html?id=" + t.id, location.href).href;
        try { await navigator.clipboard.writeText(u); toast("Link kopyalandı.", "ugur"); } catch (e) { window.prompt("Linki kopyalayın:", u); }
      } }));
      q.appendChild(el("button", { type: "button", class: "btn bos kicik", text: "🗑 Sil", "aria-label": t.ad + " simulyatorunu sil", onclick: async function () {
        if (!window.confirm("“" + t.ad + "” simulyatoru həmişəlik silinsin?")) return;
        if (await DB.simSil(t.id)) {
          DB.menbeFayllariniSil((t.menbeler || []).filter(function (m) { return m.yol; }).map(function (m) { return m.yol; }));
          toast("Simulyator silindi."); studiya();
        } else toast("Silmək alınmadı.", "xeta");
      } }));
      k.appendChild(q);
      seb.appendChild(k);
    });
    siyahi.appendChild(seb);
  }

  // ---- AI ilə yaratmaq: prompt → (lazım olsa) suallar → hazır simulyator → sına → adminə göndər ----
  var NUMUNELER = [
    "3-cü sinif üçün: suyun buxarlanması və yağış necə yaranır",
    "Maqnit hansı əşyaları çəkir? 4-cü sinif",
    "Bitki işıqsız qalanda nə olur?",
    "8-ci sinif: sadə elektrik dövrəsi, lampa niyə yanır"
  ];

  function yarat() {
    bas();
    var sohbet = [];   // [{ rol: "istifadeci" | "ai", metn }] — serverə göndərilir
    var sonSim = null; // AI-nin son hazırladığı simulyator
    var gozlenir = false;

    var panel = el("section", { class: "blok ai-panel", "aria-labelledby": "ai-bas" });
    panel.appendChild(el("h2", { id: "ai-bas", text: "✨ Yeni simulyator" }));
    panel.appendChild(el("p", { style: "margin:0;color:var(--zeif)", text: "Nə haqqında simulyator istədiyini sadə dillə yaz. Məlumat çatmasa, AI sənə bir neçə qısa sual verəcək." }));

    // İstəyə bağlı: fənn və sinif (seçilməsə AI özü soruşur və ya təxmin edir)
    var fenn = secimEl([["", "Fərq etməz"]].concat(Object.keys(FENNLER).map(function (k) { return [k, FENNLER[k].ikon + " " + FENNLER[k].ad]; })), "");
    var sev = secimEl([["", "Fərq etməz"]].concat(Object.keys(SEVIYYELER).map(function (k) { return [k, SEVIYYELER[k].ad]; })), "");
    panel.appendChild(el("div", { class: "ms-setir" }, [sahe("Fənn (istəyə bağlı)", fenn), sahe("Sinif (istəyə bağlı)", sev)]));

    var log = el("div", { class: "ai-log", role: "log", "aria-live": "polite", "aria-label": "AI ilə söhbət" });
    panel.appendChild(log);

    var giris = el("textarea", { rows: "3", maxlength: "1500", class: "ai-giris", placeholder: "Məsələn: 4-cü sinif üçün bitkinin böyüməsi: su, işıq və torpaq nəyə lazımdır" });
    var gonder = el("button", { type: "submit", class: "btn", text: "Göndər ➤" });
    var form = el("form", { class: "ai-form ms-form", novalidate: true }, [sahe("Sənin mesajın", giris, "Enter: göndər · Shift+Enter: yeni sətir"), el("div", { class: "dugme-qrup" }, [gonder,
      el("button", { type: "button", class: "btn bos", text: "Ləğv et", onclick: function () { studiya(); } })])]);
    panel.appendChild(form);

    var numuneler = el("div", { class: "ai-numune" }, [el("span", { style: "color:var(--zeif);font-size:.9rem", text: "Nümunələr: " })]);
    NUMUNELER.forEach(function (n) {
      numuneler.appendChild(el("button", { type: "button", class: "btn ikinci kicik", text: n, onclick: function () { giris.value = n; giris.focus(); } }));
    });
    panel.appendChild(numuneler);
    kont.appendChild(panel);

    var onizleme = el("div", { class: "ai-onizleme" });
    kont.appendChild(onizleme);

    function balon(kim, usaqlar) {
      var b = el("div", { class: "ai-balon ai-" + kim }, [el("span", { class: "ai-kim", text: kim === "sen" ? "Sən" : "✨ AI" })].concat(usaqlar));
      log.appendChild(b);
      b.scrollIntoView({ block: "nearest", behavior: ELC.sakitmi() ? "auto" : "smooth" });
      return b;
    }

    // Sualın variantını basanda cavab mesaj qutusuna yazılır (bir neçə suala birdən cavab vermək olur)
    function variantSec(sual, variant) {
      var setir = sual.replace(/\?+\s*$/, "") + ": " + variant;
      giris.value = giris.value.trim() ? giris.value.trim() + "\n" + setir : setir;
      giris.focus();
    }

    // AI cavabını söhbət tarixçəsi üçün mətnə çevirir (növbəti sorğuda AI nə dediyini bilsin)
    function aiMetni(c) {
      if (c.veziyyet === "hazir") return (c.mesaj || "Simulyator hazırdır.") + "\nHazırladığım simulyator (JSON): " + JSON.stringify(c.sim);
      if (c.veziyyet === "sual") return (c.mesaj ? c.mesaj + "\n" : "") + c.suallar.map(function (s, i) { return (i + 1) + ". " + s.sual; }).join("\n");
      return c.mesaj || "";
    }

    async function gonderMesaj() {
      var metn = giris.value.trim();
      if (gozlenir) return;
      if (metn.length < 3) { giris.setAttribute("aria-invalid", "true"); giris.focus(); toast("Bir az ətraflı yaz: nə haqqında simulyator istəyirsən?", "xeta"); return; }
      if (sohbet.length >= 23) { toast("Söhbət çox uzandı. “Yenidən başla” ilə təzədən başla və ya əl ilə düzəlt.", "xeta"); return; }
      giris.removeAttribute("aria-invalid");
      numuneler.hidden = true;
      balon("sen", [el("p", { text: metn })]);
      sohbet.push({ rol: "istifadeci", metn: metn });
      giris.value = "";
      gozlenir = true; gonder.disabled = true; gonder.textContent = "Düşünür…";
      var yuk = balon("ai", [el("p", { class: "ai-yuklenir", text: "🤔 Düşünürəm… (10–40 saniyə çəkə bilər)" })]);
      var c;
      try {
        var token = await DB.girisTokeni();
        var r = await fetch("/api/sim-yarat", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token || "") },
          body: JSON.stringify({ mesajlar: sohbet, fenn: fenn.value, seviyye: sev.value, rol: rol })
        });
        c = await r.json().catch(function () { return { xeta: "Server cavab vermədi (" + r.status + ")." }; });
        if (!r.ok && !c.xeta) c.xeta = "Xəta: " + r.status;
      } catch (e) { c = { xeta: "İnternet bağlantısını yoxlayın." }; }
      yuk.remove();
      gozlenir = false; gonder.disabled = false; gonder.textContent = "Göndər ➤";

      if (c.xeta) {
        sohbet.pop(); // uğursuz mesajı tarixçədən çıxarırıq ki, yenidən göndərmək olsun
        giris.value = metn;
        balon("ai", [el("p", { class: "qeyd xeberdar", style: "margin:0", text: "⚠️ " + c.xeta }),
          el("button", { type: "button", class: "btn ikinci kicik", text: "🛠 Əl ilə hazırla", onclick: function () { redaktor(sonSim); } })]);
        return;
      }
      sohbet.push({ rol: "ai", metn: aiMetni(c) });

      if (c.veziyyet === "sual") {
        var usaq = [];
        if (c.mesaj) usaq.push(el("p", { text: c.mesaj }));
        c.suallar.forEach(function (s) {
          var d = el("div", { class: "ai-sual" }, [el("p", { style: "font-weight:700;margin:0", text: s.sual })]);
          if (s.variantlar.length) {
            var q = el("div", { class: "dugme-qrup" });
            s.variantlar.forEach(function (v) { q.appendChild(el("button", { type: "button", class: "btn ikinci kicik", text: v, onclick: function () { variantSec(s.sual, v); } })); });
            d.appendChild(q);
          }
          usaq.push(d);
        });
        usaq.push(el("p", { style: "margin:0;color:var(--zeif);font-size:.9rem", text: "Variantı bas və ya cavabını özün yaz, sonra “Göndər”." }));
        balon("ai", usaq);
        giris.focus();
      } else if (c.veziyyet === "hazir") {
        sonSim = c.sim;
        balon("ai", [el("p", { text: (c.mesaj || "Simulyator hazırdır!") + " Aşağıda bax, sına və adminə göndər. Dəyişmək istədiyin bir şey varsa, buraya yaz." })]);
        giris.placeholder = "Dəyişiklik istəyirsən? Məsələn: “Bir addım da əlavə et” və ya “Daha sadə dildə yaz”";
        onizlemeCek();
      } else {
        balon("ai", [el("p", { text: c.mesaj || "Bu mövzuda simulyator hazırlaya bilmədim." })]);
        giris.focus();
      }
    }

    function onizlemeCek() {
      onizleme.textContent = "";
      var s = sonSim;
      var f = FENNLER[s.fenn] || { ad: s.fenn, ikon: "" };
      var k = el("section", { class: "blok ai-hazir", "aria-labelledby": "ai-hazir-bas" }, [
        el("div", { class: "ms-ust" }, [el("span", { class: "ikon", "aria-hidden": "true", text: s.ikon }), el("span", { class: "etiket", text: "✅ Hazırdır" })]),
        el("h2", { id: "ai-hazir-bas", text: s.ad }),
        el("p", { style: "margin:0", text: s.qisa }),
        el("p", { style: "margin:0;color:var(--zeif)", text: f.ikon + " " + f.ad + " · " + (SEVIYYELER[s.seviyye] || { ad: s.seviyye }).ad + " · " + s.addimlar.length + " addım" })
      ]);
      if (s.baslangic) k.appendChild(el("p", { style: "margin:0", text: "Başlanğıc: " + s.baslangic }));
      var ol = el("ol", { class: "ai-addimlar" });
      s.addimlar.forEach(function (a) { ol.appendChild(el("li", null, [el("b", { text: (a.ikon ? a.ikon + " " : "") + a.dugme }), el("span", { text: " — " + a.metn })])); });
      k.appendChild(ol);
      k.appendChild(el("p", { style: "margin:0" }, [el("b", { text: "Əsas fikir: " }), s.son]));
      var sinaYer = el("div");
      var q = el("div", { class: "dugme-qrup" });
      q.appendChild(el("button", { type: "button", class: "btn", text: "📤 Adminə göndər", onclick: function () { yadaSal("gozleyir", this); } }));
      q.appendChild(el("button", { type: "button", class: "btn ikinci", text: "▶️ Sına", onclick: function () {
        sinaYer.textContent = "";
        addimSimQur(sinaYer, JSON.parse(JSON.stringify(sonSim)), { siyahiUrl: "muellim.html", siyahiAd: "Studiyaya qayıt", ulduzAcar: "elm_studiya_onizleme" });
        sinaYer.scrollIntoView({ behavior: ELC.sakitmi() ? "auto" : "smooth" });
      } }));
      q.appendChild(el("button", { type: "button", class: "btn ikinci", text: "✏️ Əl ilə düzəlt", onclick: function () { redaktor(sonSim); } }));
      q.appendChild(el("button", { type: "button", class: "btn bos", text: "💾 Qaralama kimi saxla", onclick: function () { yadaSal("qaralama", this); } }));
      q.appendChild(el("button", { type: "button", class: "btn bos", text: "🔁 Yenidən başla", onclick: function () { if (window.confirm("Söhbət və hazır simulyator silinsin?")) yarat(); } }));
      k.appendChild(q);
      onizleme.appendChild(k);
      onizleme.appendChild(sinaYer);
    }

    async function yadaSal(status, btn) {
      if (!sonSim) return;
      btn.disabled = true;
      var data = Object.assign({}, sonSim, { status: status, menbeler: [] });
      var r = await DB.simYaz(data, null);
      btn.disabled = false;
      if (!r.ok) { toast("Saxlamaq alınmadı: " + r.xeta, "xeta"); return; }
      toast(status === "gozleyir" ? "Göndərildi! Admin təsdiqləyəndən sonra hamı görəcək." : "Qaralama saxlandı.", "ugur");
      studiya();
    }

    form.addEventListener("submit", function (e) { e.preventDefault(); gonderMesaj(); });
    giris.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); gonderMesaj(); } });
    giris.focus();
  }

  // ---- Redaktor ----
  function sahe(etiket, inp, komek) {
    var idx = "f-" + Math.random().toString(36).slice(2, 8);
    inp.id = idx;
    var d = el("div", { class: "ms-sahe" }, [el("label", { for: idx, text: etiket }), inp]);
    if (komek) { var kid = idx + "-k"; d.appendChild(el("small", { id: kid, text: komek })); inp.setAttribute("aria-describedby", kid); }
    return d;
  }
  function secimEl(variantlar, cari) {
    var s = el("select");
    variantlar.forEach(function (v) { s.appendChild(el("option", { value: v[0], text: v[1] })); });
    s.value = cari; return s;
  }

  function redaktor(t) {
    var yeni = !t || !t.id; // AI-nin hazırladığı (hələ saxlanmamış) simulyator da "yeni"dir
    t = t || { ad: "", fenn: "fizika", seviyye: "orta", ikon: "🔬", qisa: "", baslangic: "", son: "", status: "qaralama",
      addimlar: [{ ikon: "", dugme: "", metn: "" }, { ikon: "", dugme: "", metn: "" }] };
    bas();
    var f = el("form", { class: "blok ms-form", novalidate: true, "aria-labelledby": "red-bas" });
    f.appendChild(el("h2", { id: "red-bas", text: yeni ? "➕ Yeni simulyator" : "✏️ Simulyatoru redaktə et" }));
    if (t.status === "tesdiq") f.appendChild(el("p", { class: "qeyd xeberdar", text: "Bu simulyator paylaşılıb. Dəyişikliyi saxlasanız, o yenidən admin yoxlamasına gedəcək və yoxlanana qədər başqalarına görünməyəcək." }));
    var xetaYer = el("div", { class: "qeyd xeberdar", role: "alert", hidden: true, tabindex: "-1" });
    f.appendChild(xetaYer);

    var ad = el("input", { type: "text", maxlength: "80", required: true, autocomplete: "off" }); ad.value = t.ad;
    var ikon = el("input", { type: "text", maxlength: "8", autocomplete: "off", class: "ms-ikon" }); ikon.value = t.ikon;
    var fenn = secimEl(Object.keys(FENNLER).map(function (k) { return [k, FENNLER[k].ikon + " " + FENNLER[k].ad]; }), t.fenn);
    var sev = secimEl(Object.keys(SEVIYYELER).map(function (k) { return [k, SEVIYYELER[k].ad]; }), t.seviyye);
    var qisa = el("textarea", { maxlength: "200", rows: "2" }); qisa.value = t.qisa;
    var basl = el("input", { type: "text", maxlength: "200", autocomplete: "off" }); basl.value = t.baslangic || "";
    var son = el("textarea", { maxlength: "300", rows: "2" }); son.value = t.son;

    f.appendChild(sahe("Simulyatorun adı *", ad, "3–80 simvol. Məsələn: “Maqnit nəyi çəkir?”"));
    f.appendChild(el("div", { class: "ms-setir" }, [sahe("Fənn *", fenn), sahe("Sinif səviyyəsi *", sev), sahe("İkon", ikon, "Bir emoji, məsələn 🧲")]));
    f.appendChild(sahe("Qısa izah *", qisa, "Kartda görünəcək 1 cümlə (5–200 simvol)."));
    f.appendChild(sahe("Başlanğıc vəziyyəti", basl, "İstəyə bağlı. Məsələn: “Masada maqnit və bir neçə əşya var.”"));

    // Addımlar
    var addimlar = t.addimlar.map(function (a) { return { ikon: a.ikon || "", dugme: a.dugme || "", metn: a.metn || "" }; });
    var adSet = el("fieldset", { class: "ms-addimlar" }, [el("legend", { text: "Addımlar * (" + MIN_ADDIM + "–" + MAX_ADDIM + ")" })]);
    adSet.appendChild(el("p", { style: "margin:0 0 8px;color:var(--zeif);font-size:.92rem", text: "Hər addımda şagird bir düymə basır. “Düymə yazısı” şagirdin nə edəcəyini, “Nəticə” isə nə baş verdiyini deyir." }));
    var adYer = el("div");
    adSet.appendChild(adYer);
    var elaveBtn = el("button", { type: "button", class: "btn ikinci", text: "➕ Addım əlavə et" });
    adSet.appendChild(elaveBtn);
    f.appendChild(adSet);
    f.appendChild(sahe("Əsas fikir (sonda göstərilir) *", son, "Şagird nəyi öyrəndi? 5–300 simvol."));

    function oxuAddimlar() {
      adYer.querySelectorAll(".ms-addim").forEach(function (fs, i) {
        addimlar[i] = { ikon: fs.querySelector(".a-ikon").value, dugme: fs.querySelector(".a-dugme").value, metn: fs.querySelector(".a-metn").value };
      });
    }
    function addimCek(fokus) {
      adYer.textContent = "";
      addimlar.forEach(function (a, i) {
        var fs = el("fieldset", { class: "ms-addim" }, [el("legend", { text: (i + 1) + "-ci addım" })]);
        var ai = el("input", { type: "text", maxlength: "8", class: "a-ikon ms-ikon", autocomplete: "off" }); ai.value = a.ikon;
        var ad2 = el("input", { type: "text", maxlength: "40", class: "a-dugme", autocomplete: "off" }); ad2.value = a.dugme;
        var am = el("textarea", { maxlength: "200", rows: "2", class: "a-metn" }); am.value = a.metn;
        fs.appendChild(el("div", { class: "ms-setir" }, [sahe("İkon", ai), sahe("Düymə yazısı *", ad2, "Məsələn: “Maqniti mismara yaxınlaşdır”")]));
        fs.appendChild(sahe("Nəticə *", am, "Məsələn: “Mismar maqnitə yapışdı. Dəmir maqnitə çəkilir.”"));
        var q = el("div", { class: "dugme-qrup" });
        q.appendChild(el("button", { type: "button", class: "btn bos kicik", text: "↑", "aria-label": (i + 1) + "-ci addımı yuxarı apar", disabled: i === 0, onclick: function () { oxuAddimlar(); var x = addimlar[i]; addimlar[i] = addimlar[i - 1]; addimlar[i - 1] = x; addimCek(i - 1); } }));
        q.appendChild(el("button", { type: "button", class: "btn bos kicik", text: "↓", "aria-label": (i + 1) + "-ci addımı aşağı apar", disabled: i === addimlar.length - 1, onclick: function () { oxuAddimlar(); var x = addimlar[i]; addimlar[i] = addimlar[i + 1]; addimlar[i + 1] = x; addimCek(i + 1); } }));
        q.appendChild(el("button", { type: "button", class: "btn bos kicik", text: "🗑 Sil", "aria-label": (i + 1) + "-ci addımı sil", disabled: addimlar.length <= MIN_ADDIM, onclick: function () { oxuAddimlar(); addimlar.splice(i, 1); addimCek(Math.max(0, i - 1)); } }));
        fs.appendChild(q);
        adYer.appendChild(fs);
      });
      elaveBtn.disabled = addimlar.length >= MAX_ADDIM;
      if (fokus != null) { var h = adYer.querySelectorAll(".a-dugme")[fokus]; if (h) h.focus(); }
    }
    elaveBtn.addEventListener("click", function () { oxuAddimlar(); if (addimlar.length < MAX_ADDIM) { addimlar.push({ ikon: "", dugme: "", metn: "" }); addimCek(addimlar.length - 1); } });
    addimCek();

    // ---- Mənbələr: PDF, şəkil, video faylı; YouTube, TRIMS, elektron dərslik linki; mətn ----
    var menbeler = (t.menbeler || []).map(function (m) { return Object.assign({}, m); });
    var silinecekFayllar = []; // redaktədə silinən köhnə fayllar (saxlandıqdan sonra silinir)
    var mSet = el("fieldset", { class: "ms-addimlar" }, [el("legend", { text: "📚 Mənbələr (istəyə bağlı, ən çox " + MENBE.MAX_MENBE + ")" })]);
    mSet.appendChild(el("p", { style: "margin:0 0 8px;color:var(--zeif);font-size:.92rem", text: "Şagirdə kömək edən materiallar: dərslikdən PDF, TRIMS və ya elektron dərslikdən kitab linki, YouTube videosu, mətn, şəkil və ya video. Hamısı yalnız admin yoxladıqdan sonra görünəcək. Müəllif hüququna diqqət edin: kitabdan yalnız lazım olan hissəni əlavə edin və ya linkini verin." }));
    var mList = el("ul", { class: "menbe-siyahi", "aria-label": "Əlavə olunmuş mənbələr" });
    mSet.appendChild(mList);
    function mCek() {
      mList.textContent = "";
      if (!menbeler.length) { mList.appendChild(el("li", { class: "bos-veziyyet", text: "Hələ mənbə yoxdur." })); }
      menbeler.forEach(function (m, i) {
        var n = MENBE.NOV[m.nov] || { ikon: "", ad: m.nov };
        var detal = m.fayl ? MENBE.olcuMetni(m.fayl.size) + ", saxlayanda yüklənəcək" : m.yol ? "fayl yüklənib" : m.url ? (MENBE.httpsLink(m.url) || { hostname: m.url }).hostname : m.metn ? String(m.metn).slice(0, 60) + (m.metn.length > 60 ? "…" : "") : "";
        mList.appendChild(el("li", null, [
          el("span", { "aria-hidden": "true", text: n.ikon }),
          el("span", { class: "menbe-ad" }, [el("b", { text: m.ad }), el("small", { text: n.ad + " · " + detal })]),
          el("button", { type: "button", class: "btn bos kicik", text: "🗑", "aria-label": "“" + m.ad + "” mənbəsini sil", onclick: function () {
            if (m.yol) silinecekFayllar.push(m.yol);
            menbeler.splice(i, 1); mCek(); toast("Mənbə siyahıdan çıxarıldı.");
          } })
        ]));
      });
      mElave.disabled = menbeler.length >= MENBE.MAX_MENBE;
    }
    var mNov = secimEl(Object.keys(MENBE.NOV).map(function (k) { return [k, MENBE.NOV[k].ikon + " " + MENBE.NOV[k].ad]; }), "pdf");
    var mAd = el("input", { type: "text", maxlength: "120", autocomplete: "off" });
    var mDin = el("div");
    var mXeta = el("p", { class: "menbe-xeta", role: "alert" });
    var mElave = el("button", { type: "button", class: "btn ikinci", text: "➕ Mənbəni əlavə et" });
    var mGiris = null;
    function mDinCek() {
      mDin.textContent = ""; mXeta.textContent = "";
      var n = MENBE.NOV[mNov.value];
      if (n.fayl) {
        mGiris = el("input", { type: "file", accept: n.accept, class: "menbe-fayl" });
        mGiris.addEventListener("change", function () {
          var fl = mGiris.files[0];
          if (fl && !mAd.value.trim()) mAd.value = fl.name.replace(/\.[^.]+$/, "").slice(0, 120);
        });
        mDin.appendChild(sahe("Fayl * (ən çox " + n.maxMB + " MB)", mGiris, "Qəbul edilir: " + n.accept.replace(/[a-z]+\//g, "").toUpperCase()));
      } else if (n.link) {
        mGiris = el("input", { type: "text", inputmode: "url", maxlength: "500", autocomplete: "off", placeholder: "https://" });
        mDin.appendChild(sahe("Link *", mGiris, n.numune));
      } else {
        mGiris = el("textarea", { maxlength: String(MENBE.MAX_METN), rows: "5" });
        mDin.appendChild(sahe("Mətn * (ən çox " + MENBE.MAX_METN + " simvol)", mGiris, "Dərslikdən və ya başqa mənbədən qısa mətni buraya yapışdırın."));
      }
    }
    mNov.addEventListener("change", mDinCek);
    mElave.addEventListener("click", function () {
      if (menbeler.length >= MENBE.MAX_MENBE) return;
      var n = MENBE.NOV[mNov.value];
      var m = { nov: mNov.value, ad: mAd.value };
      if (n.fayl) m.fayl = mGiris.files[0]; else if (n.link) m.url = mGiris.value.trim(); else m.metn = mGiris.value;
      var x = MENBE.yoxla(m);
      if (x) { mXeta.textContent = x; (m.ad.trim() ? mGiris : mAd).focus(); return; }
      m.ad = m.ad.trim(); if (m.metn) m.metn = m.metn.trim();
      menbeler.push(m);
      mAd.value = ""; mDinCek(); mCek();
      toast("Mənbə əlavə olundu. Simulyatoru saxlamağı unutmayın.", "ugur");
      mNov.focus();
    });
    var mForm = el("div", { class: "menbe-elave" }, [el("b", { text: "Yeni mənbə" }), el("div", { class: "ms-setir" }, [sahe("Növ", mNov), sahe("Adı *", mAd, "Məsələn: “Fizika 8, səh. 45”")]), mDin, mXeta, mElave]);
    // Mənbə sahəsində Enter basanda bütün forma saxlanmasın, mənbə əlavə olunsun
    mForm.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); mElave.click(); } });
    mSet.appendChild(mForm);
    f.appendChild(mSet);
    mDinCek(); mCek();

    // Mənbəni bazaya yazılacaq formaya salır (yalnız lazımi sahələr)
    function temiz(m) {
      if (m.yol) return { nov: m.nov, ad: m.ad, yol: m.yol };
      if (m.url) return { nov: m.nov, ad: m.ad, url: m.url };
      return { nov: m.nov, ad: m.ad, metn: m.metn };
    }
    var GENISLEME = { "application/pdf": "pdf", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm" };

    // Yoxlama (bazadakı qaydalarla eyni)
    function yoxla() {
      oxuAddimlar();
      var x = [];
      function uz(v) { return v.trim().length; }
      if (uz(ad.value) < 3) x.push([ad, "Simulyatorun adı ən az 3 simvol olmalıdır."]);
      if (uz(qisa.value) < 5) x.push([qisa, "Qısa izah ən az 5 simvol olmalıdır."]);
      if (uz(son.value) < 5) x.push([son, "Əsas fikir ən az 5 simvol olmalıdır."]);
      if (!ikon.value.trim()) ikon.value = "🔬";
      adYer.querySelectorAll(".ms-addim").forEach(function (fs, i) {
        if (!uz(fs.querySelector(".a-dugme").value)) x.push([fs.querySelector(".a-dugme"), (i + 1) + "-ci addımın düymə yazısı boşdur."]);
        if (!uz(fs.querySelector(".a-metn").value)) x.push([fs.querySelector(".a-metn"), (i + 1) + "-ci addımın nəticəsi boşdur."]);
      });
      f.querySelectorAll("[aria-invalid]").forEach(function (e) { e.removeAttribute("aria-invalid"); });
      xetaYer.textContent = "";
      if (!x.length) { xetaYer.hidden = true; return true; }
      xetaYer.hidden = false;
      xetaYer.appendChild(el("b", { text: "Zəhmət olmasa, düzəldin:" }));
      var ul = el("ul", { style: "margin:.3em 0 0" });
      x.forEach(function (p) { p[0].setAttribute("aria-invalid", "true"); ul.appendChild(el("li", { text: p[1] })); });
      xetaYer.appendChild(ul);
      x[0][0].focus();
      return false;
    }

    async function saxla(status) {
      if (!yoxla()) return;
      var data = {
        ad: ad.value.trim(), fenn: fenn.value, seviyye: sev.value, ikon: ikon.value.trim().slice(0, 8),
        qisa: qisa.value.trim(), baslangic: basl.value.trim(), son: son.value.trim(), status: status,
        addimlar: addimlar.map(function (a) { return { ikon: a.ikon.trim().slice(0, 8), dugme: a.dugme.trim(), metn: a.metn.trim() }; }),
        menbeler: menbeler.filter(function (m) { return !m.fayl; }).map(temiz)
      };
      var r = await DB.simYaz(data, yeni ? null : t.id);
      if (!r.ok) { toast("Saxlamaq alınmadı: " + r.xeta, "xeta"); return; }
      // Yeni faylları yükləyirik: yol "<müəllim id>/<simulyator id>/..." olmalıdır (bazadakı qayda)
      var xetalar = [];
      if (menbeler.some(function (m) { return m.fayl; })) {
        toast("Fayllar yüklənir, gözləyin…");
        var yeniMenbeler = [], uid = DB.cari().id;
        for (var i = 0; i < menbeler.length; i++) {
          var m = menbeler[i];
          if (!m.fayl) { yeniMenbeler.push(temiz(m)); continue; }
          var yol = uid + "/" + r.id + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + (GENISLEME[m.fayl.type] || "bin");
          var x = await DB.menbeYukle(yol, m.fayl);
          if (x) { xetalar.push(m.ad); continue; }
          yeniMenbeler.push({ nov: m.nov, ad: m.ad, yol: yol });
        }
        var r2 = await DB.simYaz({ menbeler: yeniMenbeler, status: status }, r.id);
        if (!r2.ok) xetalar.push("mənbə siyahısı");
      }
      DB.menbeFayllariniSil(silinecekFayllar);
      if (xetalar.length) toast("Simulyator saxlandı, amma bunlar yüklənmədi: " + xetalar.join(", ") + ". Yenidən əlavə edin.", "xeta");
      else toast(status === "gozleyir" ? "Saxlandı və admin yoxlamasına göndərildi." : "Qaralama saxlandı.", "ugur");
      studiya();
    }

    f.appendChild(el("div", { class: "dugme-qrup", style: "margin-top:16px" }, [
      el("button", { type: "button", class: "btn ikinci", text: "💾 Qaralama kimi saxla", onclick: function () { saxla("qaralama"); } }),
      el("button", { type: "submit", class: "btn", text: "📤 Saxla və adminə göndər" }),
      el("button", { type: "button", class: "btn bos", text: "Ləğv et", onclick: function () { studiya(); } })
    ]));
    f.addEventListener("submit", function (e) { e.preventDefault(); saxla("gozleyir"); });
    f.addEventListener("input", function (e) { if (e.target.removeAttribute) e.target.removeAttribute("aria-invalid"); });
    kont.appendChild(f);
    ad.focus();
  }

  var basladi = false;
  document.addEventListener("elm:istifadeci", function (e) { if (basladi) return; basladi = true; basla(e.detail); });
})();
