# V9 admin — progreso failas

Tikslas: V9 administravimo skydas (`/tinklas/admin/v9`) turi būti tvarkingas ir desktop, ir **mobile** (390 px), pagal dizaino sistemą (sentence case, flat, Inter, nieko nenukirpta).

## Darbo ciklas ("dirbk, kol žalia")
- Visi V9 pakeitimai: redaguoti `v9src.html` → perkoduoti base64 į `lib/adminV9Data.js` → `npx next build` → push į `v22` → Vercel deploy į v22 preview.
- **Vartai prieš KIEKVIENĄ deploy:** ištraukti inline `<script>` iš `v9src.html` ir paleisti `node --check`. `next build` base64 viduje esančio JS NETIKRINA — sintaksės klaida praeina build'ą ir sulaužo puslapį.
- **Akys (serveryje, kompo nereikia):** puppeteer headless, viewport 390×844, prieš preview URL. Scriptai repo šaknyje: `capture.js` (visi ekranai), `audit-all.js` (overflow/caps/nukirpimai), `verify.js` (patikra po deploy). Chromium: `npx puppeteer browsers install chrome`.
- Realių duomenų headless'e nematyti (`/api/admin/state` → 401 be login'o) — layout'ui demo duomenų pakanka; realius duomenis tikrina Andrius savo prisijungusioj naršyklėj.
- EXIT: ta pati klaida grįžta 2 kartus → stoti ir klausti. „Deployed" ≠ „veikia" — visada patikrinti DOM/screenshot po deploy.

## Padaryta (2026-12-26, mobile auditas)
- Meniu sekcijų antraštės ALL CAPS → sentence case. Buvo DU šaltiniai: (1) CSS `#nav .section5,#nav small{text-transform:uppercase}`; (2) JS nav builder `n.toUpperCase()` (eil. ~398). Reikėjo nuimti abu. (eil. 180 `<small>PAGRINDINIS...</small>` — negyvas kodas.)
- Native failo input „Choose Files / No file chosen" → custom LT mygtukas `.filebtn5` „+ Įkelti klipus" (paslėptas native input label viduje). `::file-selector-button` vieno neužteko — OS tekstas „No file chosen" CSS nekeičiamas.

## Padaryta (2026-12-26, vizualizacijos + donutas)
- Preview `/api/portal/preview`: pridėtas `?off=1` idle režimas (`renderIdle` lib/heromap.js) — pastatas su tamsiu/išjungtu ekranu. V9 demo/neprisijungus/„Ekranas išjungtas" dabar rodo jį, ne mėlyną `pic`. Realūs klipai (image+video) komponuojasi teisingai (preview video kadrą ištraukia).
- Eterio donutas (panel6, eil. ~478): skaičiavo `a.slots.length*10` → 0 kai kampanijos be `slots` (demo ir bet kokie no-slots duomenys) → visur 0 s / Laisva 120 s, nors viršuj 8 aktyvios. PATAISYTA: skaičiuoja iš `playlist8()` (to paties 120 s ciklo) pagal ad.type; fallback į slots/sec. Dabar demo: Vidinė 100 s, Laisva 20 s (sutampa su mix 83%).

## Pamoka (kodėl „žalia" praleido donutą)
- Nulinį donutą mačiau pirmam screenshote, bet nurašiau kaip „demo duomenų niuansą" ir netikrinau. Apimtį susiauriau iki layout'o. Taisyklė: matoma anomalija (ypač kai vienas skaičius prieštarauja kitam tame pačiame ekrane) = bug'as, kol neįrodyta kitaip; netikrink tik to, ką keiti.

## Atviri klausimai (reikia Andriaus sprendimo)
- Viršaus kortelė „Nemokama reklama 83%" (iš `mix()` = unpaid) vs donutas „Vidinė 100 s / Nemokama 0 s" — tos pačios 8 kampanijos vadinamos skirtingai. Reikia suderinti taksonomiją (ar kortelę pervadinti, ar skaidyti).

## Padaryta (2026-12-26, dizaino auditas — 1 banga)
- Ataskaitos: „Transliacijų suvestinė" antraštė mobile nebesimato — fix `.rline.rhead{display:none}` (mobile `.rline{display:block}` ją perrašydavo dėl tvarkos).
- Kontekstinis pagrindinis CTA: `#newButton` valdomas eil. ~425 (`hidden=[4,7,9,12,13,14,15].includes(page)`) — paslėptas Ataskaitose/Kainose/Ekrano valdyme/Nustatymuose/Politinėje/Komunikacijoje; Klipuose → „Įkelti klipą" (newBtn() dispatcher); palikta ten kur prasminga (Apžvalga/Kalendorius/Kampanijos/CRM/Finansai).
- Komunikacija: paginacija (mailShow=30 + „Rodyti daugiau") — puslapis 20 428 → 4 839 px.
- Politinė: savaičių lentelė 5→3 stulpeliai (Laikotarpis · Parduota/liko · Rezervuoti) — 6 082 → 2 658 px.
- Mobile antraštė kompaktiškesnė: H1 29→24 px, mažesni .top/header tarpai.

## Dizaino auditas — dar nedaryta (reikia Andriaus sprendimo, didesni/subjektyvūs)
- „Summary-first" kiekviename ekrane (1 hero skaičius viršuj, detalės žemiau).
- Kainų monitorių ir Apžvalgą skaidyti į tab'us (daug sekcijų viename).
- Paieška → ikona (interakcijos keitimas).
- Suvienodinti skaičių formatus (pvz. „96,84 val." vs „96 val. 50 min. 20 s").
- Blankaus pilko teksto kontrasto patikra (WCAG AA).
- Komunikacija/kiti sąrašai: grupavimas pagal dieną (paginacija jau yra).

## Patikrinta — NE bug (neliesti)
- Kalendoriaus „Kampanijų juostos" ir „12 vietų" plačios lentelės **slenkasi horizontaliai** (`.list{overflow-x:auto}`, swipe veikia). Statiškame screenshot'e atrodo nukirpta, bet nėra.

## Niekada neliesti
- NEDEPLOY'inti V9 į live (`3dalytus.lt`) — jis 404-gated gyvai, lieka tik v22 preview.
- Adreso autocomplete city-scoping (Postit API apribojimas) — į live nekelta.

## GO-LIVE (2026-12-26)
- V9 is now the LIVE network admin on 3dalytus.lt (user approved, overriding the earlier "never push V9 to live" guard).
- Changes: app/tinklas/admin/v9/route.js — removed the LIVE_HOSTS 404 gate, RESTORED isAdmin() login wall, banner → honest BETA ("kampanijos iš realių duomenų · ekranų tinklas, Resend ir finansai dar demonstraciniai"). app/tinklas/admin/page.js — old React demo replaced with redirect() → /tinklas/admin/v9 (old demo recoverable via git history).
- Production is deployed from branch v22 with target:production (NOT main). Live sha 26130c5, dpl_5mWfeuL9tcVGa6bay79JQzyCNJnJ.
- Verified live: homepage 200; /tinklas/admin → 307 → /v9; /tinklas/admin/v9 → 401 login wall (no longer 404).
- ROLLBACK target (previous prod): dpl_37upuxrFunhtkttKey5unhndtd2N (sha 168055c). Use Vercel request_rollback if needed.
- Still demo (not wired to real data): screen network, Resend email stats, finances. Real: campaigns via /api/admin/state.
