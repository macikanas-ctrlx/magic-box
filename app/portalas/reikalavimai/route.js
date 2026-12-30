// Magic Box
export const dynamic = 'force-dynamic';

export async function GET() {
  return new Response(HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

// Corner fold in a full-screen ad is at 720 px on the real screen; safe band 648–792 px.
const HTML = `<!doctype html>
<html lang="lt"><head><meta charset="utf-8"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/icon.png" type="image/png"><link rel="apple-touch-icon" href="/apple-icon.png"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Reikalavimai reklamos failams LED ekranui | Magic Box</title>
<meta name="description" content="2160×720 px, MP4, JPG arba PNG, iki 100 MB. Kur yra ekrano kampas ir kaip paruošti failą, kad 3D efektas suveiktų.">
<link rel="canonical" href="https://3dalytus.lt/portalas/reikalavimai">
<style>
:root{--bg:#0e0d0c;--card:#151310;--field:#1c1915;--line:#332f29;--txt:#f5f2eb;--mut:#bcb6ab;--acc:#e8592b;--sel:#271914;--ok:#52a878;--bad:#cf5a4c;--warn:#e0974a;--r:16px;--r-sm:10px;--pill:999px}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--txt);font:15px/1.6 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
*{scrollbar-width:thin;scrollbar-color:#3a332b transparent}::-webkit-scrollbar{width:9px}::-webkit-scrollbar-thumb{background:#2e2923;border-radius:999px;border:2px solid var(--bg)}
a{color:var(--acc)}
.top{border-bottom:1px solid var(--line);padding:16px 20px;display:flex;align-items:center;gap:10px}
.brand{font-weight:700;display:flex;align-items:center;gap:9px}.brand i{width:12px;height:12px;border-radius:3px;background:var(--acc);display:inline-block}
.top .sp{flex:1}.top a{text-decoration:none;color:var(--mut);font-size:14px}.top a:hover{color:var(--txt)}
.wrap{max-width:860px;margin:0 auto;padding:36px 20px 64px}
h1{font-size:28px;margin:0 0 6px}
.lead{color:var(--mut);margin:0 0 30px;max-width:620px}
h2{font-size:13px;letter-spacing:.4px;color:var(--mut);margin:34px 0 14px;font-weight:600}
.types{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.type{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px}
.type.full{grid-column:1 / -1}
.type h3{margin:0 0 2px;font-size:17px}
.type .dim{color:var(--acc);font-weight:600;font-size:14px}
.type .desc{color:var(--mut);font-size:13px;margin:6px 0 14px}
.diagram{position:relative;background:#E8592B;border-radius:8px;overflow:hidden;border:1px solid var(--line)}
.d31{aspect-ratio:3/1}.d21{aspect-ratio:2/1}.d11{aspect-ratio:1/1;max-width:220px}
.frame{position:absolute;inset:0;border:7px solid rgba(255,255,255,.35);display:grid;place-items:center;color:#fff;font-size:12px;font-weight:600}
.corner{position:absolute;top:0;bottom:0;left:calc(33.33% - 1px);width:2px;background:rgba(20,20,24,.45)}
.tag{position:absolute;font-size:10px;color:#fff;background:rgba(14,13,12,.6);padding:1px 5px;border-radius:4px}
.zlist{display:grid;gap:7px;margin-top:14px;font-size:13px}
.z{display:grid;grid-template-columns:14px 1fr;gap:8px;align-items:start}
.z b{display:inline-block;width:11px;height:11px;border-radius:3px;margin-top:4px}
.specs{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.specs .r{display:grid;grid-template-columns:200px 1fr;gap:14px;padding:13px 18px;border-top:1px solid var(--line);font-size:14px}
.specs .r:first-child{border-top:0}.specs .r .k{color:var(--mut)}.specs .r .v b{color:var(--txt)}
.note{margin-top:14px;font-size:13px;color:var(--mut)}
.cta{display:inline-block;margin-top:26px;background:var(--acc);color:#fff;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:10px}
@media (max-width:720px){.types{grid-template-columns:1fr}.specs .r{grid-template-columns:1fr;gap:2px}}
</style></head>
<body>
<div class="top"><a class="brand" href="/" style="color:inherit;text-decoration:none" title="3dalytus.lt"><i></i>Magic Box</a><div class="sp"></div><a href="/portalas">← Atgal į pateikimą</a></div>
<div class="wrap">
<h1>Reikalavimai reklamos failams</h1>
<p class="lead">Čia viskas, ko reikia jūsų dizaineriui: ekrano matmenys, formatai ir kampo zona. Magic Box – L formos LED ekranas sporto centro kampe, atsuktas į Naujosios ir Žuvinto g. sankryžą. Žemiau – ką paruošti kiekvienam ekrano tipui, kad reklama atrodytų tvarkingai ir būtų patvirtinta iš pirmo karto.</p>

<h2>Ekrano tipai ir matmenys</h2>
<div class="types">

  <div class="type full">
    <h3>Visas ekranas <span style="color:var(--mut);font-weight:400">· L forma</span></h3>
    <div class="dim">2160 × 720 px</div>
    <div class="desc">Viena ištisa reklama per abi puses. Kairė dalis (0–720 px) rodoma šoninėje sienoje, dešinė (720–2160 px) – priekinėje, atsuktoje į sankryžą. Per vidurį ekranas lūžta kampu.</div>
    <div class="diagram d31">
      <div class="corner"></div>
      <div class="frame">saugus plotas</div>
      <div class="tag" style="left:12px;top:12px">Šoninė 0–720</div>
      <div class="tag" style="right:12px;top:12px">Priekinė 720–2160</div>
      <div class="tag" style="left:calc(33.33% + 6px);bottom:12px">Kampas · 720 px</div>
    </div>
    <div class="zlist">
      <div class="z"><b style="background:#F09375"></b><span><b style="width:auto;background:none;color:var(--txt)">Rėmelis</b> – 24 px nuo kraštų apsauginė zona, be teksto ir logotipų (kraštinės LED moduliai).</span></div>
      <div class="z"><b style="background:linear-gradient(90deg,transparent 4px,#8a3a22 4px,#8a3a22 7px,transparent 7px),#E8592B"></b><span><b style="width:auto;background:none;color:var(--txt)">Kampas</b> – ties 720 px ekranas lūžta. Svarbaus teksto ir logotipų nedėkite arčiau nei 72 px nuo kampo (648–792 px).</span></div>
    </div>
  </div>

  <div class="type">
    <h3>Priekinis ekranas</h3>
    <div class="dim">1440 × 720 px</div>
    <div class="desc">Didžioji pusė, atsukta tiesiai į sankryžą – geriausiai matoma vairuotojams ir praeiviams.</div>
    <div class="diagram d21">
      <div class="frame">saugus plotas</div>
    </div>
    <div class="zlist">
      <div class="z"><b style="background:#F09375"></b><span><b style="width:auto;background:none;color:var(--txt)">Rėmelis</b> – 24 px nuo kraštų apsauginė zona, be teksto.</span></div>
    </div>
  </div>

  <div class="type">
    <h3>Šoninis ekranas</h3>
    <div class="dim">720 × 720 px</div>
    <div class="desc">Kvadratas šoninėje sienoje – matomas iš Žuvinto g. pusės.</div>
    <div class="diagram d11">
      <div class="frame">saugus plotas</div>
    </div>
    <div class="zlist">
      <div class="z"><b style="background:#F09375"></b><span><b style="width:auto;background:none;color:var(--txt)">Rėmelis</b> – 24 px nuo kraštų apsauginė zona, be teksto.</span></div>
    </div>
  </div>

</div>

<h2>Patarimai, kad reklama būtų pastebėta</h2>
<ul class="tips" style="margin:0 0 26px;padding-left:20px;color:var(--mut);line-height:1.7">
<li><b style="color:var(--txt)">Iki 7 žodžių.</b> Vairuotojas į ekraną žiūri kelias sekundes – viena mintis, ne pastraipa.</li>
<li><b style="color:var(--txt)">Didelis šriftas ir kontrastas.</b> Šviesus tekstas ant tamsaus fono (arba atvirkščiai) skaitomas iš toli.</li>
<li><b style="color:var(--txt)">Aiškus logotipas ir vienas kvietimas veikti.</b> Daugiau patarimų rasite <a href="/tinklarastis">tinklaraštyje</a>.</li>
</ul>

<h2>Techniniai reikalavimai</h2>
<div class="specs">
  <div class="r"><div class="k">Formatai</div><div class="v"><b>MP4</b> (H.264) vaizdui · <b>JPG</b> arba <b>PNG</b> statiniam</div></div>
  <div class="r"><div class="k">Vaizdo trukmė</div><div class="v"><b>10 s</b> (galima 20 s). Statinis – rodomas 10 s.</div></div>
  <div class="r"><div class="k">Bitų srautas</div><div class="v">rekomenduojama <b>≤ 5 Mbps</b>, maksimaliai <b>8 Mbps</b>. Sunkesni failai (per didelis bitų srautas) ekrane trūkčioja ir nepriimami.</div></div>
  <div class="r"><div class="k">Garsas</div><div class="v"><b>Be garso</b> – ekranas be garsiakalbių</div></div>
  <div class="r"><div class="k">Maks. dydis</div><div class="v"><b>100 MB</b></div></div>
  <div class="r"><div class="k">Tekstas</div><div class="v">≥ <b>36 px</b> aukščio, iki <b>7 žodžių</b> – kad spėtų perskaityti pravažiuodami</div></div>
  <div class="r"><div class="k">Linijos ir detalės</div><div class="v">venkite plonesnių nei <b>3 px</b> linijų – LED jų neparodo</div></div>
  <div class="r"><div class="k">Spalvos</div><div class="v">ryškios, kontrastingos; venkite labai tamsių ir labai šviesių plotų kraštuose</div></div>
</div>

<p class="note">Pateikdami reklamą matysite ją ant tikro 3D ekrano ir gausite automatinį failo patikrinimą (raiška, trukmė, dydis). Saugias zonas galite įjungti mygtuku „Saugios zonos“.</p>

<a class="cta" href="/portalas">Pateikti reklamą →</a>
</div>
</body></html>`;
