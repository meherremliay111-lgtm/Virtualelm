// Vercel funksiyası: istifadəçinin yazdığı prompt əsasında Claude ilə addım-addım simulyator hazırlayır.
// API açarı (ANTHROPIC_API_KEY) yalnız Vercel-in mühit dəyişənlərində saxlanılır, brauzerə heç vaxt getmir.
// Hər sorğuda istifadəçinin Supabase girişi yoxlanılır və gündəlik limit sayılır (supabase/ai-simulyator.sql → ai_sorgu_qeyd).
// Cavab: { veziyyet: "sual" | "hazir" | "imtina", mesaj, suallar: [{ sual, variantlar }], sim }
import Anthropic from "@anthropic-ai/sdk";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
// Supabase ünvanı və "anon public" açar açıqdır (js/config.js-də də var); mühit dəyişəni ilə dəyişmək olar.
const SUPABASE_URL = process.env.SUPABASE_URL || "https://kxpjubulwzzswcnuchrj.supabase.co";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4cGp1YnVsd3p6c3djbnVjaHJqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5Mzk2MjAsImV4cCI6MjExMTUxNTYyMH0.JiVtecfx7WaGRPIhXc_sEFTd3BG7jWvS3PujE5c2O_c";

const FENNLER = ["fizika", "kimya", "biologiya", "riyaziyyat", "cografiya", "informatika", "tebiet"];
const SEVIYYELER = ["ibtidai", "orta", "yuxari"];
const MAX_MESAJ = 24, MAX_METN = 4000;

const SISTEM = `Sən "Virtual Lab" saytının simulyator köməkçisisən. Sayt Azərbaycan dilində, inklüziv (xüsusi ehtiyaclı uşaqlar da daxil) elm saytıdır.
Müəllim və ya şagird sənə sadə dillə hansı simulyatoru istədiyini yazır. Sən "addım-addım simulyator" hazırlayırsan: şagird hər addımda bir düymə basır və nə baş verdiyini oxuyur.

Həmişə Azərbaycan dilində, qısa və mehriban yaz.

Qərar:
- Mövzu, fənn və sinif səviyyəsi (və ya yaş) aydın deyilsə, "veziyyet": "sual" qaytar. Ən çox 3 qısa sual ver, hər sualın 2–4 hazır cavab variantı olsun (uşaq bir kliklə seçə bilsin). Artıq bilinəni yenidən soruşma. Lazım olmayan detalı soruşma: ağlabatan fərziyyə et.
- Kifayət qədər məlumat varsa, "veziyyet": "hazir" qaytar və "sim"-i tam doldur. "mesaj"-da 1–2 cümlə ilə nə hazırladığını və hansı fərziyyələri etdiyini de.
- İstifadəçi hazır simulyatorda dəyişiklik istəyirsə, əvvəlki simulyatoru həmin dəyişikliklə yenidən "hazir" kimi qaytar.
- Mövzu uşaqlar üçün uyğun deyilsə, təhlükəli təcrübə öyrədirsə (partlayıcı, zəhər, silah və s.) və ya elm/təhsillə bağlı deyilsə, "veziyyet": "imtina" qaytar və "mesaj"-da nəzakətlə səbəbini və başqa mövzu təklifini yaz.

Simulyator qaydaları (bazada yoxlanılır, mütləq əməl et):
- ad: 3–80 simvol, maraqlı sual və ya ad ("Maqnit nəyi çəkir?").
- fenn: ${FENNLER.join(", ")} (tebiet = Təbiət, ibtidai siniflər üçün ümumi təbiət fənni).
- seviyye: ibtidai (1–4-cü sinif), orta (5–9), yuxari (10–11).
- ikon: tək emoji.
- qisa: 5–200 simvol, kartda görünən 1 cümlə.
- baslangic: ən çox 200 simvol, masada nə var, vəziyyət nədir.
- addimlar: 3–6 addım (ən az 2, ən çox 8). Hər addımda: ikon (tək emoji), dugme (1–40 simvol, şagirdin etdiyi hərəkət, əmr formasında: "Maqniti mismara yaxınlaşdır"), metn (1–200 simvol, nə baş verdi və niyə; sadə, elmi cəhətdən düzgün).
- son: 5–300 simvol, şagirdin öyrəndiyi əsas fikir.
- Dil sinif səviyyəsinə uyğun olsun; ibtidai üçün çox qısa cümlələr. Şəxsi məlumat, link, reklam yazma.
"sual" və "imtina" halında "sim" sahələrini boş saxla (boş mətn, boş siyahı, fenn və seviyye üçün istənilən icazəli dəyər).`;

const CAVAB_SXEMI = {
  type: "object",
  additionalProperties: false,
  required: ["veziyyet", "mesaj", "suallar", "sim"],
  properties: {
    veziyyet: { type: "string", enum: ["sual", "hazir", "imtina"] },
    mesaj: { type: "string" },
    suallar: {
      type: "array",
      items: {
        type: "object", additionalProperties: false, required: ["sual", "variantlar"],
        properties: { sual: { type: "string" }, variantlar: { type: "array", items: { type: "string" } } }
      }
    },
    sim: {
      type: "object", additionalProperties: false,
      required: ["ad", "fenn", "seviyye", "ikon", "qisa", "baslangic", "addimlar", "son"],
      properties: {
        ad: { type: "string" },
        fenn: { type: "string", enum: FENNLER },
        seviyye: { type: "string", enum: SEVIYYELER },
        ikon: { type: "string" },
        qisa: { type: "string" },
        baslangic: { type: "string" },
        addimlar: {
          type: "array",
          items: {
            type: "object", additionalProperties: false, required: ["ikon", "dugme", "metn"],
            properties: { ikon: { type: "string" }, dugme: { type: "string" }, metn: { type: "string" } }
          }
        },
        son: { type: "string" }
      }
    }
  }
};

// Unicode simvol sayı ilə kəsir (Postgres char_length kimi sayır)
function kes(s, n) { return Array.from(String(s || "").trim()).slice(0, n).join("").trim(); }
function uzunluq(s) { return Array.from(String(s || "")).length; }

// AI-nin simulyatorunu bazanın qaydalarına uyğunlaşdırır; mümkün deyilsə null qaytarır
function simiTemizle(s) {
  if (!s || typeof s !== "object") return null;
  const sim = {
    ad: kes(s.ad, 80),
    fenn: FENNLER.includes(s.fenn) ? s.fenn : "tebiet",
    seviyye: SEVIYYELER.includes(s.seviyye) ? s.seviyye : "orta",
    ikon: kes(s.ikon, 8) || "🔬",
    qisa: kes(s.qisa, 200),
    baslangic: kes(s.baslangic, 200),
    addimlar: (Array.isArray(s.addimlar) ? s.addimlar : []).slice(0, 8).map(a => ({
      ikon: kes(a && a.ikon, 8), dugme: kes(a && a.dugme, 40), metn: kes(a && a.metn, 200)
    })).filter(a => a.dugme && a.metn),
    son: kes(s.son, 300)
  };
  if (uzunluq(sim.ad) < 3 || uzunluq(sim.qisa) < 5 || uzunluq(sim.son) < 5 || sim.addimlar.length < 2) return null;
  return sim;
}

// Brauzerdən gələn söhbəti yoxlayır: [{ rol: "istifadeci" | "ai", metn }], istifadəçi ilə başlayıb istifadəçi ilə bitir
function mesajlariHazirla(list) {
  if (!Array.isArray(list) || !list.length || list.length > MAX_MESAJ) return null;
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const m = list[i] || {};
    const rol = i % 2 === 0 ? "istifadeci" : "ai";
    if (m.rol !== rol || typeof m.metn !== "string" || !m.metn.trim() || m.metn.length > MAX_METN) return null;
    out.push({ role: rol === "ai" ? "assistant" : "user", content: m.metn.trim() });
  }
  return out[out.length - 1].role === "user" ? out : null;
}

async function limitYoxla(token) {
  const r = await fetch(SUPABASE_URL + "/rest/v1/rpc/ai_sorgu_qeyd", {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: "{}"
  });
  if (r.status === 401 || r.status === 403) return "giris_yox";
  if (!r.ok) return "baza";
  return await r.json();
}

function cavab(res, kod, obj) { res.status(kod).setHeader("Cache-Control", "no-store"); res.json(obj); }

export default async function handler(req, res) {
  if (req.method !== "POST") return cavab(res, 405, { xeta: "Yalnız POST." });
  if (!process.env.ANTHROPIC_API_KEY) return cavab(res, 503, { xeta: "AI hələ qoşulmayıb: saytın sahibi Vercel-də ANTHROPIC_API_KEY əlavə etməlidir." });

  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return cavab(res, 401, { xeta: "Əvvəlcə Google ilə daxil olun." });

  const body = typeof req.body === "string" ? (() => { try { return JSON.parse(req.body); } catch { return null; } })() : req.body;
  const mesajlar = mesajlariHazirla(body && body.mesajlar);
  if (!mesajlar) return cavab(res, 400, { xeta: "Sorğu düzgün deyil. Səhifəni yeniləyib yenidən yoxlayın." });

  const limit = await limitYoxla(token);
  if (limit === "giris_yox") return cavab(res, 401, { xeta: "Giriş vaxtı bitib. Yenidən daxil olun." });
  if (limit === "limit") return cavab(res, 429, { xeta: "Bu gün üçün AI sorğu limiti bitdi. Sabah yenidən yoxlayın və ya simulyatoru əl ilə hazırlayın." });
  if (limit !== "ok") return cavab(res, 503, { xeta: "Baza hazır deyil: Supabase-də supabase/ai-simulyator.sql faylını işə salın." });

  // İstifadəçinin seçdiyi fənn və səviyyə (istəyə bağlı) sistem mətninə əlavə olunur
  let elave = "";
  if (body.fenn && FENNLER.includes(body.fenn)) elave += `\nİstifadəçi fənni seçib: ${body.fenn}.`;
  if (body.seviyye && SEVIYYELER.includes(body.seviyye)) elave += `\nİstifadəçi səviyyəni seçib: ${body.seviyye}.`;
  if (body.rol === "sagird" || body.rol === "muellim") elave += `\nYazan: ${body.rol === "sagird" ? "şagird (çox sadə dildə cavab ver)" : "müəllim"}.`;

  const client = new Anthropic();
  let netice;
  try {
    const r = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SISTEM + elave,
      output_config: { effort: "medium", format: { type: "json_schema", schema: CAVAB_SXEMI } },
      messages: mesajlar
    });
    if (r.stop_reason === "refusal") {
      return cavab(res, 200, { veziyyet: "imtina", mesaj: "Bu mövzuda simulyator hazırlaya bilmərəm. Başqa elmi mövzu yazın.", suallar: [] });
    }
    if (r.stop_reason === "max_tokens") return cavab(res, 502, { xeta: "Cavab çox uzun oldu. Bir az qısa simulyator istəyin." });
    const metn = r.content.filter(b => b.type === "text").map(b => b.text).join("");
    netice = JSON.parse(metn);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return cavab(res, 429, { xeta: "AI hazırda çox yüklüdür. Bir dəqiqə sonra yenidən yoxlayın." });
    if (e instanceof Anthropic.AuthenticationError) return cavab(res, 503, { xeta: "AI açarı düzgün deyil: saytın sahibi ANTHROPIC_API_KEY-i yoxlamalıdır." });
    console.error("sim-yarat:", e && e.message);
    return cavab(res, 502, { xeta: "AI ilə əlaqə alınmadı. Bir az sonra yenidən yoxlayın." });
  }

  const suallar = (Array.isArray(netice.suallar) ? netice.suallar : []).slice(0, 3).map(s => ({
    sual: kes(s && s.sual, 200),
    variantlar: (Array.isArray(s && s.variantlar) ? s.variantlar : []).slice(0, 4).map(v => kes(v, 80)).filter(Boolean)
  })).filter(s => s.sual);
  const mesaj = kes(netice.mesaj, 600);

  if (netice.veziyyet === "hazir") {
    const sim = simiTemizle(netice.sim);
    if (!sim) return cavab(res, 502, { xeta: "AI simulyatoru tam hazırlaya bilmədi. Bir az daha ətraflı yazıb yenidən göndərin." });
    return cavab(res, 200, { veziyyet: "hazir", mesaj, suallar: [], sim });
  }
  if (netice.veziyyet === "sual" && suallar.length) return cavab(res, 200, { veziyyet: "sual", mesaj, suallar });
  return cavab(res, 200, { veziyyet: "imtina", mesaj: mesaj || "Bu sorğu ilə simulyator hazırlaya bilmədim. Başqa cür yazın.", suallar: [] });
}
