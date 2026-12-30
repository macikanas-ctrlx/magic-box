export const BODY = String.raw`<body>
<header>
<a class="logo" href="/">Magic Box</a>
<a class="account" href="/portalas/paskyra">Mano paskyra</a>
</header>

<div id="portal" class="wrap">
<div class="flex heading">
<div>
<div class="cap">Magic Box · Naujoji g. 52</div>
<h1>Reklamos užsakymas</h1>
</div>
<a href="/#kainos" id="backLink">← Grįžti į kainas</a>
</div>

<div class="modes" aria-label="Reklamos rūšis">
<a id="regular" aria-current="page">Komercinė reklama</a>
<a id="special" href="/portalas/politine">Politinė reklama</a>
</div>

<div class="grid">
<div class="left">

<section class="box" id="plan">
<h3>Kampanija</h3>
<p>Transliacijos per savaitę</p>
<div id="pp" class="options"></div>
<div class="flex choose">
<b>Trukmė</b>
<div id="dur"></div>
</div>
<div id="cal">
<div class="flex">
<button id="prev" aria-label="Ankstesnis mėnuo">‹</button>
<b id="month"></b>
<button id="after" aria-label="Kitas mėnuo">›</button>
</div>
<div id="days"></div>
</div>
<div class="flex result">
<span id="range">Pasirinkite pradžios dieną</span>
<button id="calClear">Išvalyti</button>
</div>
<div class="avail" id="avail" aria-live="polite"></div>
</section>

<section class="box" id="upload">
<h3>Failas<button type="button" class="lk" id="previewBtn">Peržiūra ekrane</button></h3>
<p class="hint">MP4 iki 10 s, JPG arba PNG · rekomenduojama 2160 × 720 px · iki 100 MB</p>
<input type="file" id="file" hidden accept="image/png,image/jpeg,video/mp4">
<div class="drop" id="pick" tabindex="0" role="button"><svg class="dz-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M12 4l-4 4M12 4l4 4"/><path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"/></svg><div class="dz-t">Nutempkite failą čia</div><div class="dz-s">MP4, JPG ar PNG · arba spauskite pasirinkti</div></div>
<div class="prog" id="prog"><i id="progBar"></i></div>
<div class="progSt" id="progSt"></div>
<div class="checks" id="checks"></div>
<div class="err" id="eFile"></div>
<details>
<summary>Kaip paruošti maketą?</summary>
<p>Visas ekranas – 2160 × 720 px. Šoninė dalis užima 720 px, priekinė – 1440 px. Tekstą ir logotipus laikykite bent 24 px nuo kraštų ir bent 72 px nuo kampo.</p>
<p>Vaizdo įrašui rinkitės 10 s MP4 (H.264) be garso, iki 8 Mbps. Peržiūra ant pastato apytikslė. Tikslią kaip elgtis su failu pasakys patvirtinimo laiškas.</p>
</details>
</section>

</div>

<aside>
<section class="box shot">
<div class="flex">
<h3>Reklamos peržiūra</h3>
<div class="switch" role="group" aria-label="Peržiūros rūšis">
<button id="facade" type="button" aria-pressed="true">Ant pastato</button>
<button id="safe" type="button" aria-pressed="false">Saugios zonos</button>
</div>
</div>
<div class="art" id="photo" role="button" tabindex="0" aria-label="Padidinti ekrano vaizdą">
<img id="facadeImg" src="/hero-loop.jpg" alt="Reklama ant pastato Alytuje">
<button type="button" class="ex" id="zoomBtn" aria-label="Padidinti"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 4h6v6M4 14v6h6M20 4l-6 6M4 20l6-6"/></svg></button>
<div class="sk off" id="facadeSk"><span>Ruošiama peržiūra…</span></div>
</div>
<div id="flat" hidden>
<div id="stripe"><div>Šoninė</div><div>Priekinė</div><canvas width="1680" height="560"></canvas></div>
<p>Oranžinė juosta žymi 648–792 px kampo zoną. Brūkšninė linija – 24 px paraštę. Tekstą laikykite jose.</p>
</div>
<div class="legend">
<small id="legend">Pavyzdys · 69 m²</small>
<a href="#upload" id="uploadLink">Įkelti reklamą ↓</a>
</div>
</section>

<section class="box quote sum" id="sum">
<div class="hd"><h3>Jūsų užsakymas</h3></div>
<div class="priceline"><b id="sPlays">—</b><span>transliacijų</span></div>
<div class="eq" id="sEq">Pasirinkite paketą</div>
<div class="rows">
<div class="row"><span>Paketas</span><b id="sPack">—</b></div>
<div class="row"><span>Laikotarpis</span><b id="sDates">—</b></div>
<div class="row"><span>Kaina be PVM</span><b id="sNet">—</b></div>
<div class="row"><span>PVM 21 %</span><b id="sVat">—</b></div>
</div>
<div class="tot"><span>Mokėti</span><b id="sGross">—</b></div>
<button class="btn fill" id="continue" type="button">Pasirinkti pradžią →</button>
<small>Kainą apskaičiuojame iš karto. Datos rezervuojamos tik apmokėjus.</small>
</section>
</aside>

<dialog id="zoom"><div class="dh"><span>Ekrano vizualizacija · 69 m²</span><button class="x" type="button" aria-label="Uždaryti" onclick="document.getElementById('zoom').close()">×</button></div><img id="zoomImg" alt="Reklama ant pastato Alytuje"></dialog>

<section class="box billing" id="billing">
<h3>Užsakovo duomenys</h3>
<div class="who" role="group" aria-label="Pirkėjo tipas">
<button id="business" type="button" aria-pressed="true">Įmonė</button>
<button id="person" type="button" aria-pressed="false">Fizinis asmuo</button>
</div>
<div class="inputs">
<label class="wide"><span id="clientLbl">Įmonės pavadinimas</span><input id="buyer" autocomplete="organization"></label>
<label id="codeRow">Įmonės kodas<input id="code" inputmode="numeric"></label>
<label id="vatRow">PVM kodas, jei yra<input id="vat"></label>
<label class="wide" id="aCityRow">Miestas<input id="aCity" autocomplete="address-level2" placeholder="Pvz. Vilnius"></label>
<label class="wide" id="addrRow">Gatvė<input id="aStreet" autocomplete="address-line1" placeholder="Pvz. Žygimantų g."></label>
<label id="aNoRow">Namo nr.<input id="aNo" autocomplete="address-line2" placeholder="12"></label>
<label id="aZipRow">Pašto kodas<input id="aZip" inputmode="numeric" autocomplete="postal-code" placeholder="LT-00000"></label>
<label>El. paštas<input id="email" type="email" autocomplete="email"></label>
<label>Telefonas<input id="phone" type="tel" autocomplete="tel" placeholder="+370 600 00000"></label>
</div>
<details><summary>Pridėti pastabą</summary><textarea id="note" rows="3" aria-label="Pastabos"></textarea></details>
<button class="btn fill" id="review" type="button">Peržiūrėti ir apmokėti ↓</button>
<div class="msg" id="msg"></div>
<div id="final" hidden>
<h3>Užsakymo peržiūra</h3>
<p class="who" id="who"></p>
<div id="finalBill"></div>
<div class="promo" id="promoBox" hidden>
<label>Nuolaidos kodas<input id="promo" autocapitalize="characters"></label>
<button id="promoApply" type="button">Taikyti</button>
</div>
<div class="msg" id="promoMsg"></div>
<button class="btn fill" id="pay" type="button">Apmokėti kortele →</button>
<div class="msg" id="payMsg"></div>
<p class="fine" style="font-size:13px;color:var(--m);margin-top:12px">Saugus mokėjimas per Stripe. Po apmokėjimo el. paštu gausite patvirtinimą ir PVM sąskaitą faktūrą. Failą peržiūrime per 1 darbo dieną.</p>
<a href="#plan" id="editPlan">Keisti kampaniją ↑</a>
</div>
</section>

</div>

<section class="box" id="done">
<div class="flex" style="align-items:flex-start">
<div>
<h3 id="doneTitle">Užsakymas gautas</h3>
<p class="who" id="doneSub" style="margin-top:8px"></p>
</div>
<span class="badge" id="doneBadge">Laukia patvirtinimo</span>
</div>
<div class="art" style="aspect-ratio:1.97;margin:18px 0 12px;border-radius:12px;overflow:hidden;background:#000;position:relative">
<img id="doneImg" alt="Jūsų reklama ant pastato" style="width:100%;height:100%;object-fit:cover;display:block">
<div class="sk" id="doneSk" style="position:absolute;inset:0;display:grid;place-items:center;color:var(--m);font-size:13px;background:#14110e"><span>Ruošiama peržiūra…</span></div>
</div>
<div id="doneBill"></div>
<div class="done-acts" id="doneActs"></div>
</section>

<footer class="foot">
<a href="/">← Pagrindinis puslapis</a>
<a href="/portalas/politine">Politinė reklama 2027</a>
<a href="/portalas/reikalavimai" id="specLink">Failo reikalavimai</a>
</footer>

</div>`;
